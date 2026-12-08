const COUNTABLE = ["IN_STOCK", "ON_HOLD", "PAWNED"];
const TAGS_KEY = "cde_rfid_tags";
const REPORTS_KEY = "cde_rfid_reports";

const state = {
  tab: "count",
  mode: "wedge",
  location: "WINDOW BOX 5",
  scans: [],
  live: false,
  simulating: false,
  simToken: 0,
  focused: false,
  notice: "",
  error: "",
  leaveOut: true,
  includeWrong: true,
  includeUnknown: true,
  progress: "",
  savedId: "",
  search: "",
  selected: "",
  assignEpc: "",
  assignMsg: "",
  lookupEpc: "",
  lookup: null,
  openReport: null,
};

function loadTags() {
  try { return JSON.parse(localStorage.getItem(TAGS_KEY) || "{}"); }
  catch { return {}; }
}
function saveTags(tags) { localStorage.setItem(TAGS_KEY, JSON.stringify(tags)); }
function loadReports() {
  try { return JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]"); }
  catch { return []; }
}
function saveReports(rows) { localStorage.setItem(REPORTS_KEY, JSON.stringify(rows)); }

function products() {
  const tags = loadTags();
  return window.INVENTORY.map((item) => ({
    ...item,
    epc: Object.prototype.hasOwnProperty.call(tags, item.itemNumber) ? tags[item.itemNumber] : item.demoEpc,
  }));
}

function normalizeEpc(raw) {
  const compact = String(raw || "").toUpperCase().replace(/[^0-9A-F]/g, "");
  if (compact.length < 8 || compact.length > 64) return null;
  return compact;
}
function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur.trim()); cur = ""; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
function parseEpcList(text) {
  const trimmed = String(text || "").replace(/^\uFEFF/, "").trim();
  if (!trimmed) return [];
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.some((l) => l.includes(","))) return lines.map(normalizeEpc).filter(Boolean);
  const rows = lines.map(parseCsvLine);
  let start = 0;
  let col = 0;
  const header = rows[0] || [];
  if (!header.some((cell) => normalizeEpc(cell))) {
    start = 1;
    const idx = header.findIndex((cell) => /epc|rfid|tag/i.test(cell));
    col = idx >= 0 ? idx : 0;
  }
  const out = [];
  for (let i = start; i < rows.length; i++) {
    const epc = normalizeEpc((rows[i] || [])[col] || "");
    if (epc) out.push(epc);
  }
  return out;
}
function pushWedge(prev, raw, now, windowMs) {
  const epc = normalizeEpc(raw);
  if (!epc) return { scans: prev, accepted: false, duplicate: false, error: "That read is not an EPC. Tags look like 24 hex characters." };
  const prior = [...prev].reverse().find((scan) => scan.epc === epc);
  if (prior && now - prior.at < windowMs) return { scans: prev, accepted: false, duplicate: true };
  return { scans: prev.concat([{ epc, at: now }]), accepted: true, duplicate: prev.some((scan) => scan.epc === epc) };
}
function reconcile(location, scans, items) {
  const byEpc = new Map();
  items.forEach((item) => { if (item.epc) byEpc.set(item.epc.toUpperCase(), item); });
  const expected = items.filter((item) => item.location === location && COUNTABLE.includes(item.status));
  const foundIds = new Set();
  const seen = new Set();
  const lines = [];
  scans.forEach((raw) => {
    const epc = normalizeEpc(raw);
    if (!epc) return;
    const product = byEpc.get(epc) || null;
    if (seen.has(epc)) {
      lines.push({ epc, result: "duplicate", product, note: "Read more than once. Counted once." });
      return;
    }
    seen.add(epc);
    if (!product) { lines.push({ epc, result: "unknown", product: null, note: "No item is linked to this tag" }); return; }
    if (product.location !== location) {
      lines.push({ epc, result: "wrong_location", product, note: "This piece belongs in " + product.location });
      return;
    }
    if (!COUNTABLE.includes(product.status)) {
      lines.push({ epc, result: "wrong_location", product, note: "Marked " + product.status.toLowerCase().replace("_", " ") + " and not expected in this count" });
      return;
    }
    foundIds.add(product.itemNumber);
    lines.push({ epc, result: "found", product, note: "In this case" });
  });
  expected.forEach((product) => {
    if (foundIds.has(product.itemNumber)) return;
    lines.push({ epc: product.epc || "", result: "missing", product, note: product.epc ? "Expected here and not read" : "No RFID tag assigned" });
  });
  const count = (kind) => lines.filter((line) => line.result === kind).length;
  const expectedCount = expected.length;
  const foundCount = count("found");
  return {
    lines,
    expectedCount,
    foundCount,
    missingCount: count("missing"),
    wrongCount: count("wrong_location"),
    unknownCount: count("unknown"),
    duplicateCount: count("duplicate"),
    accuracy: expectedCount === 0 ? 1 : foundCount / expectedCount,
  };
}
function simulatePlan(location) {
  const items = products();
  const pool = items.filter((item) => item.location === location && COUNTABLE.includes(item.status) && item.epc).map((item) => item.epc);
  const foreign = items.filter((item) => item.location !== location && item.epc).map((item) => item.epc);
  let missN = 0;
  if (state.leaveOut && pool.length) {
    missN = pool.length >= 4 ? (Math.random() < 0.5 ? 1 : 2) : 1;
    if (pool.length > 1) missN = Math.min(missN, pool.length - 1);
  }
  const order = pool.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = order[i]; order[i] = order[j]; order[j] = swap;
  }
  const missed = new Set(order.slice(0, missN).map((i) => pool[i]));
  const epcs = pool.filter((epc) => !missed.has(epc));
  for (let i = epcs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = epcs[i]; epcs[i] = epcs[j]; epcs[j] = swap;
  }
  if (state.includeWrong) {
    const wrong = foreign.find((epc) => !pool.includes(epc));
    if (wrong) epcs.push(wrong);
  }
  if (state.includeUnknown) epcs.push("E2801170DEADBEEF0000UNK1");
  return epcs;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function photo(src) { return src || "assets/placeholder.svg"; }
function label(result) {
  return { found: "Found", missing: "Missing", wrong_location: "Wrong location", unknown: "Unknown", duplicate: "Duplicate" }[result] || result;
}
function pct(value) { return Math.round(value * 1000) / 10 + "%"; }

function addRaw(raw, debounced) {
  const list = (raw.includes("\n") || raw.includes(",")) ? parseEpcList(raw) : [raw];
  if (!list.length) { state.notice = "No EPCs found in that list."; render(); return; }
  const base = Date.now();
  let next = state.scans.slice();
  let ignored = 0;
  list.forEach((epc, index) => {
    const pushed = pushWedge(next, epc, base + index * (debounced ? 0 : 1000), debounced ? 700 : 0);
    if (!pushed.accepted && pushed.duplicate) ignored += 1;
    else if (pushed.error) state.notice = pushed.error;
    next = pushed.scans;
  });
  state.scans = next;
  state.live = true;
  state.savedId = "";
  state.openReport = null;
  state.error = "";
  state.notice = ignored ? (ignored === 1 ? "Duplicate read ignored." : ignored + " duplicate reads ignored.") : "";
  render();
}

function currentResult() {
  return reconcile(state.location, state.scans.map((scan) => scan.epc), products());
}

function saveReport() {
  const result = currentResult();
  const report = {
    id: "R" + Date.now().toString(36),
    location: state.location,
    createdAt: new Date().toISOString(),
    source: state.mode,
    ...result,
    lines: result.lines.map((line) => ({
      epc: line.epc,
      result: line.result,
      itemNumber: line.product ? line.product.itemNumber : "",
      name: line.product ? line.product.name : "",
      photo: line.product ? line.product.photo : "",
      location: line.product ? line.product.location : "",
      note: line.note,
    })),
  };
  const rows = loadReports();
  rows.unshift(report);
  saveReports(rows.slice(0, 30));
  state.savedId = report.id;
  state.openReport = report;
  render();
}

function lineCard(line) {
  const item = line.product;
  return `<article class="line ${line.result}" data-testid="line-${line.result}">
    <img src="${esc(photo(item && item.photo))}" alt="">
    <div>
      <div><span class="badge">${esc(label(line.result))}</span> <span class="sku">${esc(item ? item.itemNumber : "—")}</span></div>
      <div>${esc(item ? item.name : "Unknown tag")}</div>
      <div class="muted">${esc(item ? item.location : "Not in inventory")} · ${esc(line.note)}</div>
      ${line.epc ? `<div class="epc-small">${esc(line.epc)}</div>` : ""}
    </div>
  </article>`;
}

function reportTable(report) {
  const rows = report.lines.map((line) => `<tr>
    <td>${esc(label(line.result))}</td>
    <td class="sku">${esc(line.itemNumber || "—")}</td>
    <td>${esc(line.name || "Unknown tag")}<div class="muted">${esc(line.note)}</div><div class="epc-small">${esc(line.epc)}</div></td>
    <td>${esc(line.location || "—")}</td>
  </tr>`).join("");
  return `<section class="card" id="saved-report" data-testid="saved-report">
    <p class="k">Saved report · ${esc(report.id)}</p>
    <h2 style="margin:6px 0">${esc(report.location)}</h2>
    <p class="muted">${esc(new Date(report.createdAt).toLocaleString())} · ${esc(pct(report.accuracy))} accurate · stored in this browser</p>
    <div class="chips">
      <div class="chip"><span>Expected</span><b>${report.expectedCount}</b></div>
      <div class="chip found"><span>Found</span><b>${report.foundCount}</b></div>
      <div class="chip missing"><span>Missing</span><b>${report.missingCount}</b></div>
      <div class="chip wrong"><span>Wrong</span><b>${report.wrongCount}</b></div>
      <div class="chip unknown"><span>Unknown</span><b>${report.unknownCount}</b></div>
    </div>
    <div class="row-actions">
      <button class="danger" id="export-xls" type="button">Excel</button>
      <button class="quiet" id="export-pdf" type="button">PDF</button>
    </div>
    <div style="overflow:auto;margin-top:12px"><table>
      <thead><tr><th>Result</th><th>Item</th><th>Description</th><th>Location</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </section>`;
}

function countView() {
  const items = products();
  const expected = items.filter((item) => item.location === state.location && COUNTABLE.includes(item.status));
  const result = state.live ? currentResult() : null;
  const reads = result ? result.lines.filter((line) => line.result !== "missing") : [];
  const missing = result ? result.lines.filter((line) => line.result === "missing") : [];
  const locations = window.LOCATIONS.map((name) => `<option ${name === state.location ? "selected" : ""}>${esc(name)}</option>`).join("");
  const mode = (id, text) => `<button class="mode ${state.mode === id ? "on" : ""}" data-mode="${id}" data-testid="mode-${id}" type="button">${text}</button>`;
  let tool = "";
  if (state.mode === "wedge") {
    tool = `<div class="card ${state.focused ? "ready" : "wait"}">
      <p style="margin:0;font-weight:700">${state.focused ? "Reader ready. Scan a tag." : "Tap the field, then scan. A keyboard-wedge reader types the EPC and presses Enter."}</p>
      <input id="wedge-input" data-testid="wedge-input" class="epc" placeholder="EPC appears here" autocomplete="off" autocapitalize="characters">
    </div>`;
  } else if (state.mode === "paste") {
    tool = `<div class="card">
      <p class="muted">Paste one EPC per line, or a CSV with an EPC column. RSSI and other columns are ignored.</p>
      <textarea id="paste-input" data-testid="paste-input" rows="6" placeholder="EPC,RSSI"></textarea>
      <div class="row-actions">
        <button class="primary" id="paste-add" data-testid="paste-add" type="button" style="width:auto;padding:0 16px">Add these tags</button>
        <label class="quiet" style="display:inline-flex;align-items:center;padding:0 16px">Upload .csv / .txt
          <input id="paste-file" data-testid="paste-file" type="file" accept=".csv,.txt,text/csv,text/plain" hidden>
        </label>
      </div>
    </div>`;
  } else {
    tool = `<div class="card sim">
      <p class="flag">Simulation — not a live reader</p>
      <p class="muted">Plays the tags already assigned in ${esc(state.location)} over about 3 seconds.</p>
      <label class="check"><input id="sim-miss" data-testid="simulate-leaveout" type="checkbox" ${state.leaveOut ? "checked" : ""}> Randomly leave out 1–2 items (missing)</label>
      <label class="check"><input id="sim-wrong" data-testid="simulate-wrong" type="checkbox" ${state.includeWrong ? "checked" : ""}> Inject one item from another case (wrong location)</label>
      <label class="check"><input id="sim-unknown" data-testid="simulate-unknown" type="checkbox" ${state.includeUnknown ? "checked" : ""}> Inject an unknown tag</label>
      <button class="primary" id="simulate-go" data-testid="simulate-go" type="button" ${state.simulating ? "disabled" : ""}>${state.simulating ? esc(state.progress || "Reading tags…") : "Simulate scan"}</button>
    </div>`;
  }
  const chips = result ? `
    <div class="chip"><span>Expected</span><b data-testid="chip-expected">${result.expectedCount}</b></div>
    <div class="chip found"><span>Found</span><b data-testid="chip-found">${result.foundCount}</b></div>
    <div class="chip missing"><span>Missing</span><b data-testid="chip-missing">${result.missingCount}</b></div>
    <div class="chip wrong"><span>Wrong location</span><b data-testid="chip-wrong">${result.wrongCount}</b></div>
    <div class="chip unknown"><span>Unknown</span><b data-testid="chip-unknown">${result.unknownCount}</b></div>` : `
    <div class="chip"><span>Expected</span><b data-testid="chip-expected">${expected.length}</b></div>
    <div class="chip found"><span>Found</span><b data-testid="chip-found">0</b></div>
    <div class="chip missing"><span>Missing</span><b data-testid="chip-missing">0</b></div>
    <div class="chip wrong"><span>Wrong location</span><b data-testid="chip-wrong">0</b></div>
    <div class="chip unknown"><span>Unknown</span><b data-testid="chip-unknown">0</b></div>`;
  const reports = loadReports().map((report) => `<button class="quiet open-report" data-id="${esc(report.id)}" type="button">${esc(report.location)} · ${esc(pct(report.accuracy))}</button>`).join(" ");
  return `<div class="card">
      <label class="k">Case / tray / box</label>
      <select id="location-select" data-testid="location-select" class="big">${locations}</select>
      <p class="muted">${expected.length} pieces expected in ${esc(state.location)}. Sold items are left out.</p>
    </div>
    <div class="modes">${mode("wedge", "Keyboard reader")}${mode("paste", "Paste / CSV")}${mode("simulate", "Simulate scan")}</div>
    ${tool}
    ${state.notice ? `<p class="notice">${esc(state.notice)}</p>` : ""}
    <div class="chips">${chips}</div>
    <p class="muted">${result ? `Accuracy ${pct(result.accuracy)}. Missing rows turn green as the tag is read.` : "Start a read to see found, missing, wrong-location, and unknown tags."}</p>
    ${result ? `<div class="split">
      <section><h3>Reads</h3>${reads.length ? reads.slice().reverse().map(lineCard).join("") : `<p class="muted">No tags yet.</p>`}</section>
      <section><h3 class="miss">Still missing</h3>${missing.length ? missing.map(lineCard).join("") : `<p class="ok">Every expected piece in this case has been read.</p>`}</section>
    </div>` : ""}
    <div class="row-actions">
      <button class="danger" id="save-count" data-testid="save-count" type="button" ${!state.live || state.simulating ? "disabled" : ""}>Finish & save report</button>
      <button class="quiet" id="clear-reads" type="button">Clear reads</button>
    </div>
    ${state.savedId ? `<div class="ok"><p style="margin:0;font-weight:800">Count saved in this browser. Accuracy ${pct(currentResult().accuracy)}.</p>
      <button class="quiet" id="view-report" data-testid="view-report" type="button" style="margin-top:8px">View report</button></div>` : ""}
    ${state.openReport ? reportTable(state.openReport) : ""}
    <h3 style="margin-top:22px">Saved reports</h3>
    <div class="row-actions">${reports || `<span class="muted">None yet.</span>`}</div>`;
}

function assignView() {
  const q = state.search.trim().toLowerCase();
  const items = products().filter((item) => `${item.itemNumber} ${item.name} ${item.location}`.toLowerCase().includes(q)).slice(0, 40);
  const selected = products().find((item) => item.itemNumber === state.selected);
  return `<div class="split assign">
    <div class="card">
      <input id="assign-search" data-testid="assign-search" placeholder="Search item number or description" value="${esc(state.search)}">
      <div class="list">${items.map((item) => `<button class="pick ${item.itemNumber === state.selected ? "on" : ""}" data-sku="${esc(item.itemNumber)}" type="button">
        <img src="${esc(photo(item.photo))}" alt="">
        <span><span class="sku">${esc(item.itemNumber)}</span><br>${esc(item.name)}<br><span class="muted">${esc(item.location)}${item.epc ? " · tag on file" : " · no tag"}</span></span>
      </button>`).join("")}</div>
    </div>
    <div class="card">${selected ? `
      <img class="hero-photo" src="${esc(photo(selected.photo))}" alt="">
      <p class="sku">${esc(selected.itemNumber)}</p>
      <h2 style="margin:4px 0">${esc(selected.name)}</h2>
      <p class="muted">${esc(selected.location)}</p>
      <label class="k">Scan or type the new tag</label>
      <input id="assign-input" data-testid="assign-input" class="epc" value="${esc(state.assignEpc)}" placeholder="EPC">
      <button class="danger" id="assign-save" data-testid="assign-save" type="button" style="width:100%;margin-top:10px">Link tag to this item</button>
      ${state.assignMsg ? `<p data-testid="assign-success" style="color:#047857;font-weight:700">${esc(state.assignMsg)}</p>` : ""}
    ` : `<p class="muted">Choose an item, then scan the sticker you are putting on it.</p>`}</div>
  </div>`;
}

function lookupView() {
  const hit = state.lookup;
  let body = "";
  if (hit) {
    body = hit.product ? `<div class="ok" data-testid="lookup-result" style="display:flex;gap:12px;align-items:center">
      <img src="${esc(photo(hit.product.photo))}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:16px">
      <div><div class="sku">${esc(hit.product.itemNumber)}</div><strong>${esc(hit.product.name)}</strong>
      <div class="muted">${esc(hit.product.location)} · ${esc(hit.product.status.toLowerCase().replace("_", " "))}</div>
      <div class="epc-small">${esc(hit.epc)}</div></div></div>` :
      `<p class="card" data-testid="lookup-result">No item is linked to ${esc(hit.epc)}. Assign it from the Assign tab.</p>`;
  }
  return `<div class="card">
    <p class="muted">Scan one tag to see the piece it belongs to.</p>
    <input id="lookup-input" data-testid="lookup-input" class="epc" value="${esc(state.lookupEpc)}" placeholder="Scan a tag">
    <button class="primary" id="lookup-go" data-testid="lookup-go" type="button" style="width:auto;padding:0 18px">Look up</button>
    <div style="margin-top:12px">${body}</div>
  </div>`;
}

function render() {
  const root = document.getElementById("app");
  const tab = (id, text) => `<button class="tab ${state.tab === id ? "on" : ""}" data-tab="${id}" data-testid="tab-${id}" type="button">${text}</button>`;
  root.innerHTML = `
    ${state.error ? `<p class="error">${esc(state.error)}</p>` : ""}
    <div class="tabs">${tab("count", "Count a case")}${tab("assign", "Assign a tag")}${tab("lookup", "Look up a tag")}</div>
    ${state.tab === "count" ? countView() : state.tab === "assign" ? assignView() : lookupView()}
    <p><button id="reset-demo" data-testid="reset-demo" type="button" style="background:none;border:0;color:#64748b;text-decoration:underline;cursor:pointer">Reset demo tags</button></p>`;
  bind();
}

function bind() {
  document.querySelectorAll("[data-tab]").forEach((button) => button.addEventListener("click", () => { state.tab = button.dataset.tab; state.error = ""; render(); }));
  document.querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => { state.mode = button.dataset.mode; render(); }));
  const location = document.getElementById("location-select");
  if (location) location.addEventListener("change", () => {
    state.location = location.value;
    state.scans = [];
    state.live = false;
    state.savedId = "";
    state.openReport = null;
    render();
  });
  const wedge = document.getElementById("wedge-input");
  if (wedge) {
    wedge.addEventListener("focus", () => { state.focused = true; wedge.parentElement.className = "card ready"; });
    wedge.addEventListener("blur", () => { state.focused = false; });
    wedge.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== "Tab") return;
      event.preventDefault();
      const raw = wedge.value;
      wedge.value = "";
      if (raw.trim()) addRaw(raw, true);
    });
    if (state.tab === "count" && state.mode === "wedge") wedge.focus();
  }
  const pasteAdd = document.getElementById("paste-add");
  if (pasteAdd) pasteAdd.addEventListener("click", () => {
    const text = document.getElementById("paste-input").value;
    addRaw(text, false);
  });
  const file = document.getElementById("paste-file");
  if (file) file.addEventListener("change", async () => {
    const chosen = file.files && file.files[0];
    if (!chosen) return;
    addRaw(await chosen.text(), false);
  });
  ["sim-miss", "sim-wrong", "sim-unknown"].forEach((id) => {
    const box = document.getElementById(id);
    if (!box) return;
    box.addEventListener("change", () => {
      if (id === "sim-miss") state.leaveOut = box.checked;
      if (id === "sim-wrong") state.includeWrong = box.checked;
      if (id === "sim-unknown") state.includeUnknown = box.checked;
    });
  });
  const go = document.getElementById("simulate-go");
  if (go) go.addEventListener("click", runSimulation);
  const save = document.getElementById("save-count");
  if (save) save.addEventListener("click", saveReport);
  const clear = document.getElementById("clear-reads");
  if (clear) clear.addEventListener("click", () => {
    state.simToken += 1;
    state.scans = [];
    state.live = false;
    state.simulating = false;
    state.savedId = "";
    state.openReport = null;
    state.notice = "";
    render();
  });
  const view = document.getElementById("view-report");
  if (view) view.addEventListener("click", () => {
    const report = loadReports().find((row) => row.id === state.savedId);
    state.openReport = report || state.openReport;
    render();
    const node = document.getElementById("saved-report");
    if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  document.querySelectorAll(".open-report").forEach((button) => button.addEventListener("click", () => {
    state.openReport = loadReports().find((row) => row.id === button.dataset.id) || null;
    state.tab = "count";
    render();
  }));
  const xls = document.getElementById("export-xls");
  if (xls) xls.addEventListener("click", () => downloadExcel(state.openReport));
  const pdf = document.getElementById("export-pdf");
  if (pdf) pdf.addEventListener("click", () => downloadPdf(state.openReport));
  const search = document.getElementById("assign-search");
  if (search) search.addEventListener("input", () => { state.search = search.value; render(); document.getElementById("assign-search").focus(); });
  document.querySelectorAll("[data-sku]").forEach((button) => button.addEventListener("click", () => {
    state.selected = button.dataset.sku;
    state.assignMsg = "";
    render();
  }));
  const assignInput = document.getElementById("assign-input");
  if (assignInput) {
    assignInput.addEventListener("input", () => { state.assignEpc = assignInput.value; });
    assignInput.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); assignTag(); } });
  }
  const assignSave = document.getElementById("assign-save");
  if (assignSave) assignSave.addEventListener("click", assignTag);
  const lookupInput = document.getElementById("lookup-input");
  if (lookupInput) lookupInput.addEventListener("input", () => { state.lookupEpc = lookupInput.value; });
  const lookupGo = document.getElementById("lookup-go");
  if (lookupGo) lookupGo.addEventListener("click", doLookup);
  if (lookupInput) lookupInput.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); doLookup(); } });
  const reset = document.getElementById("reset-demo");
  if (reset) reset.addEventListener("click", () => {
    localStorage.removeItem(TAGS_KEY);
    state.assignMsg = "";
    state.lookup = null;
    state.notice = "Demo tags restored.";
    state.error = "";
    render();
  });
}

function assignTag() {
  const epc = normalizeEpc(state.assignEpc);
  if (!state.selected) { state.error = "Pick an item first."; render(); return; }
  if (!epc) { state.error = "Enter a valid EPC (8–64 hex characters)."; render(); return; }
  const clash = products().find((item) => item.epc === epc && item.itemNumber !== state.selected);
  if (clash) { state.error = `That tag is already on ${clash.itemNumber} (${clash.name}).`; render(); return; }
  const tags = loadTags();
  tags[state.selected] = epc;
  saveTags(tags);
  state.assignEpc = "";
  state.assignMsg = `Tag linked to ${state.selected}. Scan it in Look up to confirm.`;
  state.error = "";
  render();
}
function doLookup() {
  const epc = normalizeEpc(state.lookupEpc);
  if (!epc) { state.error = "That is not a valid EPC."; render(); return; }
  const product = products().find((item) => (item.epc || "").toUpperCase() === epc) || null;
  state.lookup = { epc, product };
  state.lookupEpc = "";
  state.error = "";
  render();
}

async function runSimulation() {
  const token = ++state.simToken;
  state.error = "";
  state.notice = "";
  state.savedId = "";
  state.openReport = null;
  state.simulating = true;
  state.live = true;
  state.scans = [];
  const epcs = simulatePlan(state.location);
  const step = Math.max(220, Math.round(3000 / Math.max(epcs.length, 1)));
  render();
  for (let i = 0; i < epcs.length; i++) {
    await new Promise((resolve) => setTimeout(resolve, step));
    if (state.simToken !== token) return;
    state.progress = `Reading tag ${i + 1} of ${epcs.length}`;
    state.scans = state.scans.concat([{ epc: epcs[i], at: Date.now() }]);
    render();
  }
  if (state.simToken !== token) return;
  state.simulating = false;
  state.progress = "";
  state.notice = "Simulation finished. This was not a live reader.";
  render();
}

function xml(value) {
  return String(value ?? "").replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch]));
}
function downloadExcel(report) {
  const header = ["Result", "Item number", "Description", "EPC", "Location", "Note"];
  const rows = [header].concat(report.lines.map((line) => [label(line.result), line.itemNumber, line.name, line.epc, line.location, line.note]));
  const body = rows.map((row) => `<Row>${row.map((cell) => `<Cell><Data ss:Type="String">${xml(cell)}</Data></Cell>`).join("")}</Row>`).join("");
  const workbook = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="RFID count"><Table>
<Row><Cell><Data ss:Type="String">Casa de Empeño RFID count</Data></Cell></Row>
<Row><Cell><Data ss:Type="String">${xml(report.location)}</Data></Cell></Row>
<Row><Cell><Data ss:Type="String">Accuracy ${xml(pct(report.accuracy))}</Data></Cell></Row>
${body}
</Table></Worksheet></Workbook>`;
  download(`rfid-${report.location.replace(/\s+/g, "-").toLowerCase()}.xls`, new Blob([workbook], { type: "application/vnd.ms-excel" }));
}

function pdfEscape(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}
function downloadPdf(report) {
  const ascii = (value) => String(value || "").replace(/[^\x20-\x7E]/g, " ");
  const lines = [
    "Casa de Empeno  RFID count",
    ascii(report.location + "   " + pct(report.accuracy) + " accurate"),
    `Expected ${report.expectedCount}  Found ${report.foundCount}  Missing ${report.missingCount}  Wrong ${report.wrongCount}  Unknown ${report.unknownCount}`,
    "",
  ];
  report.lines.forEach((line) => {
    lines.push(ascii(`${label(line.result)}  ${line.itemNumber || "-"}  ${(line.name || line.note || "Unknown tag").slice(0, 70)}`));
    if (line.epc) lines.push(ascii("    " + line.epc));
  });
  const pages = [];
  for (let i = 0; i < lines.length; i += 42) pages.push(lines.slice(i, i + 42));
  const objects = [];
  const add = (body) => { objects.push(body); return objects.length; };
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageIds = [];
  pages.forEach((pageLines) => {
    const commands = ["BT", "/F1 10 Tf", "40 760 Td", "14 TL"];
    pageLines.forEach((line, index) => {
      const text = pdfEscape(line).slice(0, 110);
      commands.push(index === 0 ? `(${text}) Tj` : `T* (${text}) Tj`);
    });
    commands.push("ET");
    const stream = commands.join("\n");
    const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    pageIds.push(add(`<< /Type /Page /Parent PAGES /MediaBox [0 0 612 792] /Contents ${content} 0 R /Resources << /Font << /F1 ${font} 0 R >> >> >>`));
  });
  const kids = pageIds.map((id) => `${id} 0 R`).join(" ");
  const pagesId = add(`<< /Type /Pages /Count ${pageIds.length} /Kids [${kids}] >>`);
  objects[pagesId - 1] = objects[pagesId - 1];
  objects.forEach((body, index) => {
    if (body.includes("/Parent PAGES")) objects[index] = body.replace("PAGES", pagesId + " 0 R");
  });
  const catalog = add("<< /Type /Catalog /Pages " + pagesId + " 0 R >>");
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  pdf += `trailer << /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  download(`rfid-${report.location.replace(/\s+/g, "-").toLowerCase()}.pdf`, new Blob([pdf], { type: "application/pdf" }));
}
function download(name, blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

render();
