/* TOP Consulting - private field notes (device-local).
   Shared by /schools/ and every /schools/demos/<slug>/ page.
   Nothing is added to the page unless the owner has unlocked it on this device. */
(function () {
  'use strict';
  var KEY = 'top_rep_state_v1';
  var DEFAULT_PIN = '2468';
  var STATUSES = [
    ['not_visited', 'Not Visited', 'Not Visited', '#8e8e93'],
    ['visited', 'Visited', 'Visited', '#0071e3'],
    ['follow_up', 'Follow-Up', 'Follow-Up', '#ff9f0a'],
    ['converted', 'Converted', 'Converted', '#30b650'],
    ['do_not_revisit', 'Skip', 'Do Not Revisit', '#ff453a']
  ];
  var ST = {};
  STATUSES.forEach(function (s) { ST[s[0]] = { key: s[0], short: s[1], label: s[2], color: s[3] }; });
  var VISIT_STATUSES = ['visited', 'follow_up', 'converted'];

  /* ---------- where am I ---------- */
  var scriptEl = document.currentScript;
  if (!scriptEl) {
    var all = document.getElementsByTagName('script');
    for (var i = 0; i < all.length; i++) { if (/rep-notes\.js/.test(all[i].src || '')) { scriptEl = all[i]; break; } }
  }
  var SCRIPT_URL = scriptEl && scriptEl.src ? scriptEl.src : location.origin + '/app-trailers/schools/assets/rep-notes.js';
  var DATA_URL = new URL('../schools.json', SCRIPT_URL).href;
  var DIR_URL = new URL('../', SCRIPT_URL).href;
  var path = location.pathname;
  var demoMatch = path.match(/\/schools\/demos\/([^\/]+)\/?/);
  var DEMO_SLUG = demoMatch ? decodeURIComponent(demoMatch[1]) : null;
  var IS_LANDING = !DEMO_SLUG && /\/schools\/(index\.html)?$/.test(path);

  /* ---------- storage ---------- */
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === 'object') { if (!s.schools || typeof s.schools !== 'object') s.schools = {}; return s; }
    } catch (e) {}
    return { v: 1, unlocked: false, pin: null, schools: {} };
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function blank() { return { status: 'not_visited', hasPtaSite: null, hideFromList: false, contactName: '', lastVisited: '', notes: [] }; }
  function rec(st, slug) {
    var r = st.schools[slug] || {}, b = blank();
    for (var k in b) { if (r[k] === undefined || r[k] === null && k !== 'hasPtaSite') r[k] = b[k]; }
    if (!ST[r.status]) r.status = 'not_visited';
    if (!Array.isArray(r.notes)) r.notes = [];
    return r;
  }
  function getRec(slug) { return rec(load(), slug); }
  function update(slug, fn) {
    var st = load(); var r = rec(st, slug); fn(r); st.schools[slug] = r; save(st); dirty = true;
  }
  function hashPin(p) {
    var s = 'top-rep|' + p, h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
  }
  function pinOk(p) { var st = load(); return hashPin(p) === (st.pin || hashPin(DEFAULT_PIN)); }
  function isUnlocked() { return !!load().unlocked; }
  function today() { var d = new Date(), m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd; }
  function fmtTs(ts) { try { return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ts; } }

  /* ---------- data ---------- */
  var DATA = null, dataP = null;
  function loadData() {
    if (dataP) return dataP;
    dataP = fetch(DATA_URL, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { DATA = d; return d; })
      .catch(function () { DATA = { schools: [] }; return DATA; });
    return dataP;
  }
  function schoolList() { return DATA && DATA.schools ? DATA.schools : []; }
  function infoFor(slug) {
    var l = schoolList();
    for (var i = 0; i < l.length; i++) if (l[i].slug === slug) return l[i];
    return { slug: slug, name: (document.title || slug).split(/[|\u00b7\u2013-]/)[0].trim() || slug, school: '', city: '', address: '' };
  }
  function effPta(s, r) {
    if (r.hasPtaSite === 'yes') return true;
    if (r.hasPtaSite === 'no') return false;
    return s.has_pta_website !== false;
  }

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c == null || c === false) return; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  /* ---------- shadow host (modals, drawer, pill) ---------- */
  var HOST = null, ROOT = null, LAYER = null, PILL = null, TOAST = null, dirty = false, mounted = false;
  var SHADOW_CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-tap-highlight-color:transparent}',
    'button{font:inherit;cursor:pointer}',
    '.pill{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:2147483000;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px 0 14px;border-radius:999px;border:1px solid rgba(0,0,0,.08);background:rgba(255,255,255,.86);-webkit-backdrop-filter:saturate(180%) blur(16px);backdrop-filter:saturate(180%) blur(16px);box-shadow:0 6px 24px rgba(0,0,0,.14);color:#1d1d1f;font-size:15px;font-weight:600;letter-spacing:-.01em}',
    '.pill:active{transform:scale(.97)}',
    '.dot{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none}',
    '.ov{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.28);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);display:flex;animation:fade .18s both}',
    '.ov.right{justify-content:flex-end}.ov.center{align-items:center;justify-content:center;padding:16px}',
    '@keyframes fade{from{opacity:0}}@keyframes slide{from{transform:translateX(30px);opacity:0}}@keyframes pop{from{transform:scale(.97);opacity:0}}',
    '.drawer{width:min(430px,100%);height:100%;background:#fbfbfd;color:#1d1d1f;display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,.18);animation:slide .22s both}',
    '.sheet{width:min(720px,100%);max-height:min(88vh,100%);background:#fbfbfd;color:#1d1d1f;border-radius:22px;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.28);animation:pop .2s both;overflow:hidden}',
    '.sheet.sm{width:min(380px,100%)}',
    '.hd{display:flex;align-items:flex-start;gap:12px;padding:18px 20px 12px;border-bottom:1px solid #e5e5ea;background:#fff}',
    '.hd h2{margin:0;font-size:19px;line-height:1.2;letter-spacing:-.02em}.hd .sub{font-size:13px;color:#6e6e73;margin-top:3px}',
    '.hd .x{margin-left:auto;flex:none;width:32px;height:32px;border-radius:50%;border:0;background:#f0f0f3;color:#6e6e73;font-size:18px;line-height:1}',
    '.bd{padding:16px 20px;overflow:auto;flex:1;-webkit-overflow-scrolling:touch}',
    '.ft{display:flex;gap:8px;flex-wrap:wrap;padding:12px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #e5e5ea;background:#fff}',
    '.lbl{font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6e6e73;margin:16px 0 8px}.lbl:first-child{margin-top:0}',
    '.pills{display:flex;flex-wrap:wrap;gap:8px}',
    '.p{border:1px solid #e0e0e6;background:#fff;color:#1d1d1f;border-radius:999px;padding:8px 14px;font-size:14px;font-weight:600;display:inline-flex;align-items:center;gap:7px}',
    '.p.on{color:#fff;border-color:transparent}',
    '.p.blue.on{background:#0071e3}.p.amber.on{background:#ff9f0a}',
    '.btn{border:0;border-radius:999px;padding:11px 18px;font-size:15px;font-weight:600;background:#0071e3;color:#fff}',
    '.btn.ghost{background:#f0f0f3;color:#1d1d1f}.btn.danger{background:#fff0ef;color:#d70015}.btn[disabled]{opacity:.5}',
    'a.btn{text-decoration:none;display:inline-flex;align-items:center}',
    'input[type=text],input[type=password],input[type=date],textarea{width:100%;border:1px solid #d9d9df;border-radius:12px;background:#fff;padding:11px 13px;font-size:16px;color:#1d1d1f;outline:none}',
    'input:focus,textarea:focus{border-color:#0071e3;box-shadow:0 0 0 3px rgba(0,113,227,.15)}',
    'textarea{min-height:92px;resize:vertical;line-height:1.4}',
    '.chk{display:flex;align-items:center;gap:10px;font-size:15px;margin-top:16px}.chk input{width:20px;height:20px;accent-color:#0071e3}',
    '.hint{font-size:12.5px;color:#6e6e73;margin-top:6px}',
    '.link{border:0;background:none;color:#0071e3;font-size:13px;padding:6px 2px;font-weight:600}',
    '.note{background:#fff;border:1px solid #e5e5ea;border-radius:14px;padding:11px 13px;margin-top:8px;font-size:14.5px;line-height:1.4;white-space:pre-wrap;word-break:break-word}',
    '.note .when{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#6e6e73;margin-bottom:4px;white-space:normal}',
    '.note .when button{border:0;background:none;color:#d70015;font-size:12px;padding:0}',
    '.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px;margin-bottom:6px}',
    '.kpi{background:#fff;border:1px solid #e5e5ea;border-radius:16px;padding:12px 14px}.kpi b{display:block;font-size:26px;letter-spacing:-.03em;line-height:1.1}.kpi span{font-size:12px;color:#6e6e73}',
    '.grp{margin-top:20px}.grp h3{margin:0 0 4px;font-size:16px;display:flex;align-items:center;gap:8px;letter-spacing:-.01em}.city{font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6e6e73;margin:12px 0 6px}',
    '.it{background:#fff;border:1px solid #e5e5ea;border-radius:14px;padding:11px 13px;margin-bottom:8px}.it .nm{font-weight:600;font-size:15px;border:0;background:none;padding:0;text-align:left;color:#1d1d1f}.it .nm:hover{color:#0071e3}.it .mt{font-size:12.5px;color:#6e6e73;margin-top:2px}',
    '.it .n{font-size:13.5px;margin-top:6px;padding-left:10px;border-left:3px solid #e5e5ea;white-space:pre-wrap;word-break:break-word}.it .n i{display:block;font-style:normal;font-size:11.5px;color:#6e6e73}',
    '.tag{display:inline-block;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:#fff4e0;color:#b25e00;margin-left:6px;vertical-align:1px}',
    '.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
    '.err{color:#d70015;font-size:13px;min-height:18px;margin-top:8px}',
    '.pin{text-align:center;letter-spacing:.5em;font-size:24px!important}',
    '.toast{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483002;background:rgba(29,29,31,.92);color:#fff;border-radius:999px;padding:10px 18px;font-size:14px;font-weight:600;animation:fade .15s both;max-width:90vw}',
    '@media(prefers-reduced-motion:reduce){*{animation:none!important}}'
  ].join('\n');

  function root() {
    if (HOST && HOST.isConnected) return ROOT;
    HOST = document.createElement('div');
    HOST.id = 'top-rep-host';
    HOST.style.cssText = 'all:initial;position:static';
    ROOT = HOST.attachShadow({ mode: 'open' });
    ROOT.appendChild(h('style', { text: SHADOW_CSS }));
    (document.body || document.documentElement).appendChild(HOST);
    return ROOT;
  }
  function dropHostIfIdle() {
    if (!LAYER && !PILL && HOST) { HOST.remove(); HOST = null; ROOT = null; }
  }
  function closeLayer() {
    if (LAYER) { LAYER.remove(); LAYER = null; }
    if (!mounted) dropHostIfIdle();
  }
  function toast(msg) {
    var r = root();
    if (TOAST) TOAST.remove();
    TOAST = h('div', { class: 'toast', text: msg });
    r.appendChild(TOAST);
    var t = TOAST;
    setTimeout(function () { if (t.isConnected) t.remove(); if (!mounted && !LAYER) dropHostIfIdle(); }, 2200);
  }
  function layer(kind, panel, onClose) {
    closeLayer();
    var ov = h('div', { class: 'ov ' + kind, onclick: function (e) { if (e.target === ov) close(); } }, [panel]);
    ov.__onClose = onClose;
    function close() { var cb = ov.__onClose; closeLayer(); if (cb) cb(); }
    ov.__close = close;
    root().appendChild(ov);
    LAYER = ov;
    return close;
  }
  function header(title, sub, close) {
    return h('div', { class: 'hd' }, [
      h('div', null, [h('h2', { text: title }), sub ? h('div', { class: 'sub', text: sub }) : null]),
      h('button', { class: 'x', 'aria-label': 'Close', text: '\u00d7', onclick: close })
    ]);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && LAYER && LAYER.__close) LAYER.__close();
  });

  /* ---------- PIN ---------- */
  var fails = 0, lockUntil = 0;
  function openPin() {
    if (isUnlocked()) return;
    var inp = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', maxlength: '12', class: 'pin', 'aria-label': 'PIN' });
    var err = h('div', { class: 'err' });
    var close;
    function go() {
      if (Date.now() < lockUntil) { err.textContent = 'Too many tries. Wait a moment.'; return; }
      if (pinOk(inp.value)) {
        fails = 0;
        var st = load(); st.unlocked = true; save(st);
        closeLayer(); mount(); toast('Unlocked');
      } else {
        fails++; inp.value = ''; err.textContent = 'Incorrect PIN';
        if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; err.textContent = 'Too many tries. Wait 30 seconds.'; }
        inp.focus();
      }
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    var panel = h('div', { class: 'sheet sm' }, [
      header('Enter PIN', null, function () { close(); }),
      h('div', { class: 'bd' }, [inp, err]),
      h('div', { class: 'ft' }, [h('button', { class: 'btn', text: 'Unlock', onclick: go }), h('button', { class: 'btn ghost', text: 'Cancel', onclick: function () { close(); } })])
    ]);
    close = layer('center', panel);
    setTimeout(function () { inp.focus(); }, 30);
  }
  function openChangePin() {
    var cur = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', placeholder: 'Current PIN', 'aria-label': 'Current PIN' });
    var n1 = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', placeholder: 'New PIN (4-8 digits)', 'aria-label': 'New PIN' });
    var n2 = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', placeholder: 'Repeat new PIN', 'aria-label': 'Repeat new PIN' });
    var err = h('div', { class: 'err' });
    var close;
    function go() {
      if (!pinOk(cur.value)) { err.textContent = 'Current PIN is incorrect'; return; }
      if (!/^[0-9]{4,8}$/.test(n1.value)) { err.textContent = 'Use 4 to 8 digits'; return; }
      if (n1.value !== n2.value) { err.textContent = 'New PINs do not match'; return; }
      var st = load(); st.pin = hashPin(n1.value); save(st); close(); toast('PIN changed');
    }
    var panel = h('div', { class: 'sheet sm' }, [
      header('Change PIN', null, function () { close(); }),
      h('div', { class: 'bd' }, [cur, h('div', { style: 'height:10px' }), n1, h('div', { style: 'height:10px' }), n2, err]),
      h('div', { class: 'ft' }, [h('button', { class: 'btn', text: 'Save PIN', onclick: go }), h('button', { class: 'btn ghost', text: 'Cancel', onclick: function () { close(); } })])
    ]);
    close = layer('center', panel);
    setTimeout(function () { cur.focus(); }, 30);
  }

  /* ---------- lock / mount ---------- */
  function doLock() {
    var st = load(); st.unlocked = false; save(st);
    unmount();
  }
  function mount() {
    if (mounted) return;
    mounted = true;
    loadData().then(function () {
      if (!mounted) return;
      if (DEMO_SLUG) mountPill();
      if (IS_LANDING) mountLanding();
    });
    if (IS_LANDING) { window.__repHook = { filter: filterList }; }
  }
  function unmount() {
    mounted = false;
    closeLayer();
    if (PILL) { PILL.remove(); PILL = null; }
    if (TOAST) { TOAST.remove(); TOAST = null; }
    if (IS_LANDING) {
      window.__repHook = null;
      var xs = document.querySelectorAll('.rep-x'); for (var i = 0; i < xs.length; i++) xs[i].remove();
      var dm = document.querySelectorAll('.rep-dim'); for (var j = 0; j < dm.length; j++) dm[j].classList.remove('rep-dim');
      if (window.__schoolsRedraw) window.__schoolsRedraw();
    }
    if (HOST) { HOST.remove(); HOST = null; ROOT = null; }
  }

  /* ---------- floating pill on demo pages ---------- */
  function mountPill() {
    if (PILL) return;
    var dot = h('span', { class: 'dot' });
    PILL = h('button', { class: 'pill', type: 'button', 'aria-label': 'Meeting notes', onclick: function () { openDrawer(DEMO_SLUG, null); } }, [dot, h('span', { text: 'Notes' })]);
    PILL.__dot = dot;
    root().appendChild(PILL);
    paintPill();
  }
  function paintPill() {
    if (!PILL) return;
    PILL.__dot.style.background = ST[getRec(DEMO_SLUG).status].color;
  }

  /* ---------- notes drawer ---------- */
  var DRAFTS = {};
  function openDrawer(slug, ctx) {
    var s = infoFor(slug);
    var close;
    var statusBox = h('div', { class: 'pills' });
    var ptaBox = h('div', { class: 'pills' });
    var ptaHint = h('div', { class: 'hint' });
    var contact = h('input', { type: 'text', placeholder: 'Who you met, e.g. Ms. Lee, PTA president', autocomplete: 'off', 'aria-label': 'Contact / Role' });
    var last = h('input', { type: 'date', 'aria-label': 'Last visited' });
    var hideChk = h('input', { type: 'checkbox', id: 'hidechk' });
    var ta = h('textarea', { placeholder: 'What happened in the meeting?', 'aria-label': 'Meeting note' });
    var hist = h('div');
    var histLbl = h('div', { class: 'lbl' });
    var sub = h('div', { class: 'sub' });

    ta.value = DRAFTS[slug] || '';
    ta.addEventListener('input', function () { DRAFTS[slug] = ta.value; });
    contact.addEventListener('input', function () { update(slug, function (r) { r.contactName = contact.value; }); changed(); });
    last.addEventListener('change', function () { update(slug, function (r) { r.lastVisited = last.value || ''; }); changed(); });
    hideChk.addEventListener('change', function () { update(slug, function (r) { r.hideFromList = hideChk.checked; }); changed(); });

    function changed() { paintPill(); if (ctx && ctx.onChange) ctx.onChange(); }

    function refresh() {
      var r = getRec(slug);
      sub.textContent = [s.city, s.school || ''].filter(Boolean).join(' \u00b7 ');
      statusBox.textContent = '';
      STATUSES.forEach(function (x) {
        var on = r.status === x[0];
        var b = h('button', { type: 'button', class: 'p' + (on ? ' on' : ''), style: on ? 'background:' + x[3] : '', onclick: function () {
          update(slug, function (rr) {
            if (rr.status !== x[0] && VISIT_STATUSES.indexOf(x[0]) > -1) rr.lastVisited = today();
            rr.status = x[0];
          });
          changed(); refresh();
        } }, [on ? null : h('span', { class: 'dot', style: 'background:' + x[3] }), x[1]]);
        statusBox.appendChild(b);
      });
      var inherited = s.has_pta_website !== false;
      ptaBox.textContent = '';
      [['yes', 'Yes', 'blue'], ['no', 'No \u2014 pitch to start one', 'amber']].forEach(function (o) {
        var eff = r.hasPtaSite ? r.hasPtaSite : (inherited ? 'yes' : 'no');
        ptaBox.appendChild(h('button', { type: 'button', class: 'p ' + o[2] + (eff === o[0] ? ' on' : ''), onclick: function () {
          update(slug, function (rr) { rr.hasPtaSite = (rr.hasPtaSite === o[0]) ? null : o[0]; });
          changed(); refresh();
        } }, [o[1]]));
      });
      ptaHint.textContent = r.hasPtaSite ? 'Set by you. Tap the selected one again to use the directory default (' + (inherited ? 'has a site' : 'no site yet') + ').' : 'Using directory default (' + (inherited ? 'has a site' : 'no site yet') + ').';
      if (contact.value !== r.contactName && document.activeElement !== contact) contact.value = r.contactName;
      if (!ROOT || ROOT.activeElement !== contact) contact.value = r.contactName;
      last.value = r.lastVisited || '';
      hideChk.checked = !!r.hideFromList;
      histLbl.textContent = 'Meeting notes (' + r.notes.length + ')';
      hist.textContent = '';
      if (!r.notes.length) hist.appendChild(h('div', { class: 'hint', text: 'No notes yet.' }));
      r.notes.slice().map(function (n, i) { return { n: n, i: i }; }).reverse().forEach(function (o) {
        hist.appendChild(h('div', { class: 'note' }, [
          h('div', { class: 'when' }, [h('span', { text: fmtTs(o.n.ts) }), h('button', { type: 'button', text: 'Delete', onclick: function () {
            if (!confirm('Delete this note?')) return;
            update(slug, function (rr) { rr.notes.splice(o.i, 1); }); changed(); refresh();
          } })]),
          o.n.text
        ]));
      });
    }

    function saveNote() {
      var t = ta.value.trim();
      if (!t) { ta.focus(); return; }
      update(slug, function (r) { r.notes.push({ ts: new Date().toISOString(), text: t }); });
      ta.value = ''; DRAFTS[slug] = '';
      changed(); refresh(); toast('Note saved');
    }

    var footer = [
      h('button', { class: 'btn ghost', type: 'button', text: 'View All Summary', onclick: function () { closeThen(function () { openSummary(); }); } })
    ];
    if (!ctx) footer.push(h('a', { class: 'btn ghost', href: DIR_URL, text: 'Back to Directory' }));
    footer.push(h('button', { class: 'btn danger', type: 'button', text: 'Lock', onclick: function () { doLock(); } }));
    function closeThen(fn) { var cb = LAYER && LAYER.__onClose; LAYER && LAYER.remove(); LAYER = null; if (cb) cb(); fn(); }

    var panel = h('aside', { class: 'drawer', role: 'dialog', 'aria-label': 'Meeting notes' }, [
      header(s.name || slug, '', function () { close(); }),
      h('div', { class: 'bd' }, [
        h('div', { class: 'lbl', text: 'Status' }), statusBox,
        h('div', { class: 'lbl', text: 'Has PTA / Booster site' }), ptaBox, ptaHint,
        h('div', { class: 'lbl', text: 'Contact / Role' }), contact,
        h('div', { class: 'lbl', text: 'Last visited' }), last,
        h('label', { class: 'chk', for: 'hidechk' }, [hideChk, 'Hide / dim in my list']),
        h('div', { class: 'lbl', text: 'Add meeting note' }), ta,
        h('div', { class: 'row' }, [h('button', { class: 'btn', type: 'button', text: 'Save Note', onclick: saveNote })]),
        histLbl, hist
      ]),
      h('div', { class: 'ft' }, footer)
    ]);
    panel.querySelector('.hd .sub') || panel.querySelector('.hd > div').appendChild(sub);
    close = layer('right', panel, function () { if (ctx && ctx.onClose) ctx.onClose(); });
    refresh();
  }

  /* ---------- summary ---------- */
  function compute() {
    var st = load(), rows = [];
    schoolList().forEach(function (s) {
      var r = rec(st, s.slug);
      rows.push({ s: s, r: r, pta: effPta(s, r) });
    });
    var k = { total: rows.length, noPta: 0 };
    STATUSES.forEach(function (x) { k[x[0]] = 0; });
    rows.forEach(function (o) { k[o.r.status]++; if (!o.pta) k.noPta++; });
    var order = ['converted', 'follow_up', 'visited', 'do_not_revisit', 'not_visited'];
    var groups = [];
    order.forEach(function (key) {
      var items = rows.filter(function (o) { return o.r.status === key && (key !== 'not_visited' || o.r.notes.length); });
      if (!items.length) return;
      var byCity = {};
      items.forEach(function (o) { var c = o.s.city || 'Other'; (byCity[c] = byCity[c] || []).push(o); });
      var cities = Object.keys(byCity).sort().map(function (c) {
        return { city: c, items: byCity[c].sort(function (a, b) { return (a.s.name || '').localeCompare(b.s.name || ''); }) };
      });
      groups.push({ key: key, count: items.length, cities: cities });
    });
    var pitch = rows.filter(function (o) { return !o.pta; }).sort(function (a, b) { return ((a.s.city || '') + a.s.name).localeCompare((b.s.city || '') + b.s.name); });
    return { rows: rows, k: k, groups: groups, pitch: pitch };
  }
  function summaryText() {
    var c = compute(), k = c.k, L = [];
    L.push('# TOP Consulting \u2014 Meeting & Outreach Summary');
    L.push('Generated ' + new Date().toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }));
    L.push('');
    L.push('Totals: ' + k.total + ' schools | Visited ' + k.visited + ' | Follow-Up ' + k.follow_up + ' | Converted ' + k.converted + ' | Not Visited ' + k.not_visited + ' | Do Not Revisit ' + k.do_not_revisit + ' | No PTA site yet ' + k.noPta);
    c.groups.forEach(function (g) {
      L.push(''); L.push('## ' + ST[g.key].label + ' (' + g.count + (g.key === 'not_visited' ? ', with notes' : '') + ')');
      g.cities.forEach(function (cg) {
        L.push('### ' + cg.city);
        cg.items.forEach(function (o) {
          var meta = [];
          if (o.r.contactName) meta.push('Contact: ' + o.r.contactName);
          if (o.r.lastVisited) meta.push('Last visited ' + o.r.lastVisited);
          if (!o.pta) meta.push('No PTA site yet');
          if (o.r.hideFromList) meta.push('hidden');
          L.push('- **' + o.s.name + '**' + (meta.length ? ' \u2014 ' + meta.join(' \u00b7 ') : ''));
          o.r.notes.forEach(function (n) { L.push('  - ' + fmtTs(n.ts) + ': ' + n.text.replace(/\n+/g, ' / ')); });
        });
      });
    });
    L.push(''); L.push('## No PTA/booster site yet \u2014 pitch list (' + c.pitch.length + ')');
    if (!c.pitch.length) L.push('- None flagged');
    c.pitch.forEach(function (o) { L.push('- ' + o.s.name + ' (' + (o.s.city || '') + ') \u2014 ' + ST[o.r.status].label); });
    return L.join('\n');
  }
  function openSummary(ctx) {
    var c = compute(), k = c.k, close;
    function kpi(n, t) { return h('div', { class: 'kpi' }, [h('b', { text: String(n) }), h('span', { text: t })]); }
    var body = h('div', { class: 'bd' }, [
      h('div', { class: 'kpis' }, [kpi(k.total, 'Total Schools'), kpi(k.visited, 'Visited'), kpi(k.follow_up, 'Follow-Up'), kpi(k.converted, 'Converted'), kpi(k.not_visited, 'Not Visited'), kpi(k.noPta, 'No PTA Site Yet'), kpi(k.do_not_revisit, 'Do Not Revisit')])
    ]);
    if (!c.groups.length) body.appendChild(h('div', { class: 'hint', style: 'margin-top:18px', text: 'No visits or notes logged yet.' }));
    c.groups.forEach(function (g) {
      var box = h('div', { class: 'grp' }, [h('h3', null, [h('span', { class: 'dot', style: 'background:' + ST[g.key].color }), ST[g.key].label + ' \u00b7 ' + g.count + (g.key === 'not_visited' ? ' (with notes)' : '')])]);
      g.cities.forEach(function (cg) {
        box.appendChild(h('div', { class: 'city', text: cg.city }));
        cg.items.forEach(function (o) {
          var meta = [];
          if (o.r.contactName) meta.push('Contact: ' + o.r.contactName);
          if (o.r.lastVisited) meta.push('Last visited ' + o.r.lastVisited);
          var it = h('div', { class: 'it' }, [
            h('button', { class: 'nm', type: 'button', text: o.s.name, onclick: function () { openDrawer(o.s.slug, ctx || null); } }),
            o.pta ? null : h('span', { class: 'tag', text: 'No PTA Site' }),
            meta.length ? h('div', { class: 'mt', text: meta.join(' \u00b7 ') }) : null
          ]);
          o.r.notes.forEach(function (n) { it.appendChild(h('div', { class: 'n' }, [h('i', { text: fmtTs(n.ts) }), n.text])); });
          box.appendChild(it);
        });
      });
      body.appendChild(box);
    });
    var pg = h('div', { class: 'grp' }, [h('h3', { text: 'No PTA / booster site yet \u00b7 ' + c.pitch.length })]);
    if (!c.pitch.length) pg.appendChild(h('div', { class: 'hint', text: 'None flagged.' }));
    c.pitch.forEach(function (o) { pg.appendChild(h('div', { class: 'it' }, [h('button', { class: 'nm', type: 'button', text: o.s.name, onclick: function () { openDrawer(o.s.slug, ctx || null); } }), h('div', { class: 'mt', text: (o.s.city || '') + ' \u00b7 ' + ST[o.r.status].label })])); });
    body.appendChild(pg);
    var foot = h('div', { class: 'ft' }, [
      h('button', { class: 'btn', type: 'button', text: 'Copy Summary', onclick: function () { copyText(summaryText(), 'Summary copied'); } }),
      h('button', { class: 'btn ghost', type: 'button', text: 'Export JSON', onclick: exportJson }),
      h('button', { class: 'btn ghost', type: 'button', text: 'Import JSON', onclick: pickImport }),
      h('button', { class: 'btn ghost', type: 'button', text: 'Close', onclick: function () { close(); } })
    ]);
    close = layer('center', h('div', { class: 'sheet' }, [header('Meeting & Outreach Summary', 'Private to this device', function () { close(); }), body, foot]), function () { if (ctx && ctx.onClose) ctx.onClose(); });
  }

  /* ---------- backup ---------- */
  function exportObj() {
    var st = load();
    return { app: KEY, version: 1, exported_at: new Date().toISOString(), schools: st.schools };
  }
  function exportJson() {
    var txt = JSON.stringify(exportObj(), null, 2);
    var a = h('a', { href: URL.createObjectURL(new Blob([txt], { type: 'application/json' })), download: 'top-school-notes-' + today() + '.json' });
    root().appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Backup downloaded');
  }
  function copyText(t, msg) {
    function fallback() {
      var ta = h('textarea', { style: 'position:fixed;left:-9999px;top:0' }); ta.value = t; root().appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(msg); } catch (e) { toast('Copy failed'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast(msg); }, fallback);
    else fallback();
  }
  function importText(txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { toast('That is not valid JSON'); return false; }
    var src = o && o.schools && typeof o.schools === 'object' ? o.schools : null;
    if (!src) { toast('No school data found in that file'); return false; }
    var st = load(), n = 0;
    Object.keys(src).forEach(function (slug) {
      var inc = src[slug]; if (!inc || typeof inc !== 'object') return;
      var cur = rec(st, slug), seen = {};
      cur.notes.forEach(function (x) { seen[x.ts + '|' + x.text] = 1; });
      (Array.isArray(inc.notes) ? inc.notes : []).forEach(function (x) {
        if (x && typeof x.text === 'string' && x.ts && !seen[x.ts + '|' + x.text]) { cur.notes.push({ ts: String(x.ts), text: x.text }); seen[x.ts + '|' + x.text] = 1; }
      });
      cur.notes.sort(function (a, b) { return a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0; });
      if (ST[inc.status]) cur.status = inc.status;
      if (inc.hasPtaSite === 'yes' || inc.hasPtaSite === 'no' || inc.hasPtaSite === null) cur.hasPtaSite = inc.hasPtaSite;
      if (typeof inc.hideFromList === 'boolean') cur.hideFromList = inc.hideFromList;
      if (typeof inc.contactName === 'string') cur.contactName = inc.contactName;
      if (typeof inc.lastVisited === 'string') cur.lastVisited = inc.lastVisited;
      st.schools[slug] = cur; n++;
    });
    save(st); dirty = true;
    toast('Imported ' + n + ' school' + (n === 1 ? '' : 's'));
    if (IS_LANDING) { decorate(); if (window.__schoolsRedraw) window.__schoolsRedraw(); }
    paintPill();
    return true;
  }
  function pickImport() {
    var inp = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none' });
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { if (importText(String(rd.result))) { if (LAYER && LAYER.__close) LAYER.__close(); } inp.remove(); }; rd.readAsText(f);
    });
    root().appendChild(inp); inp.click();
  }
  function openBackup() {
    var close, paste = h('textarea', { placeholder: 'Or paste backup JSON here', 'aria-label': 'Paste backup JSON' });
    var panel = h('div', { class: 'sheet sm' }, [
      header('Export / Import', 'Backup of your notes, saved on this device only', function () { close(); }),
      h('div', { class: 'bd' }, [
        h('div', { class: 'row', style: 'margin-top:0' }, [
          h('button', { class: 'btn', type: 'button', text: 'Download JSON', onclick: exportJson }),
          h('button', { class: 'btn ghost', type: 'button', text: 'Copy JSON', onclick: function () { copyText(JSON.stringify(exportObj(), null, 2), 'JSON copied'); } }),
          h('button', { class: 'btn ghost', type: 'button', text: 'Import file', onclick: pickImport })
        ]),
        h('div', { class: 'lbl', text: 'Paste to import' }), paste,
        h('div', { class: 'row' }, [h('button', { class: 'btn ghost', type: 'button', text: 'Import pasted JSON', onclick: function () { if (importText(paste.value)) close(); } })]),
        h('div', { class: 'hint', text: 'Importing merges with what is already here: notes are combined, other fields take the imported values.' })
      ])
    ]);
    close = layer('center', panel);
  }

  /* ---------- landing page: admin bar, filters, card chips ---------- */
  var F = { city: 'All', status: 'all', pta: 'all', q: '', hideFlag: false };
  var LIGHT_CSS = [
    '.rep-bar{background:#fff;border-bottom:1px solid #e5e5ea;padding:14px 0 12px}',
    '.rep-bar .rr{display:flex;align-items:center;gap:8px;margin-top:10px}.rep-bar .rr:first-child{margin-top:0}',
    '.rep-bar .rl{flex:none;width:58px;font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6e6e73}',
    '.rep-bar .rp{display:flex;gap:6px;overflow-x:auto;flex:1;padding:2px 0;scrollbar-width:none;-webkit-overflow-scrolling:touch}.rep-bar .rp::-webkit-scrollbar{display:none}',
    '.rep-p{flex:none;border:1px solid #e0e0e6;background:#f5f5f7;color:#1d1d1f;border-radius:999px;padding:6px 13px;font:600 13px/1.2 inherit;font-family:inherit;cursor:pointer;white-space:nowrap}',
    '.rep-p.on{background:#0071e3;border-color:#0071e3;color:#fff}',
    '.rep-bar input[type=search]{flex:1;min-width:0;height:38px;border-radius:999px;border:1px solid #e0e0e6;background:#fff;padding:0 16px;font:inherit;font-size:16px;outline:none}',
    '.rep-bar input[type=search]:focus{border-color:#0071e3;box-shadow:0 0 0 3px rgba(0,113,227,.14)}',
    '.rep-bar .ra{display:flex;flex-wrap:wrap;gap:8px}',
    '.rep-b{border:0;border-radius:999px;padding:9px 16px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer;background:#f0f0f3;color:#1d1d1f}.rep-b.pri{background:#0071e3;color:#fff}.rep-b.dng{background:#fff0ef;color:#d70015}',
    '.rep-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 2px}',
    '.rep-st{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;color:#fff}',
    '.rep-nopta{display:inline-block;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;background:#fff4e0;color:#b25e00}',
    '.rep-nb{margin-left:auto;border:1px solid #d9d9df;background:#fff;border-radius:999px;padding:4px 12px;font:600 12.5px/1.2 inherit;font-family:inherit;cursor:pointer;color:#1d1d1f}',
    '.card.rep-dim{opacity:.42}',
    '@media(max-width:600px){.rep-bar .rl{width:auto;display:none}}'
  ].join('\n');

  function filterList(list) {
    var st = load(), q = F.q.trim().toLowerCase();
    return list.filter(function (s) {
      var r = rec(st, s.slug);
      if (F.city !== 'All' && s.city !== F.city) return false;
      if (F.status !== 'all' && r.status !== F.status) return false;
      var pta = effPta(s, r);
      if (F.pta === 'has' && !pta) return false;
      if (F.pta === 'no' && pta) return false;
      if (F.hideFlag && r.hideFromList) return false;
      if (q) {
        var hay = [s.name, s.school, s.city, s.address, r.contactName].concat(r.notes.map(function (n) { return n.text; })).join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }
  var BAR = null;
  function pillRow(opts, get, set) {
    var box = h('div', { class: 'rp' });
    function paint() {
      box.textContent = '';
      opts.forEach(function (o) {
        box.appendChild(h('button', { type: 'button', class: 'rep-p' + (get() === o[0] ? ' on' : ''), text: o[1], onclick: function () { set(o[0]); paint(); } }));
      });
    }
    paint();
    return box;
  }
  function landingCtx() { return { onChange: function () { decorate(); }, onClose: function () { if (dirty) { dirty = false; if (window.__schoolsRedraw) window.__schoolsRedraw(); } } }; }
  function mountLanding() {
    if (BAR && BAR.isConnected) return;
    if (!document.getElementById('rep-light')) { var stl = h('style', { id: 'rep-light', class: 'rep-x', text: LIGHT_CSS }); document.head.appendChild(stl); }
    var cities = {}; schoolList().forEach(function (s) { if (s.city) cities[s.city] = 1; });
    var cityOpts = [['All', 'All']].concat(Object.keys(cities).sort().map(function (c) { return [c, c]; }));
    var statusOpts = [['all', 'All'], ['not_visited', 'Not Visited'], ['visited', 'Visited'], ['follow_up', 'Follow-Up'], ['converted', 'Converted'], ['do_not_revisit', 'Do Not Revisit']];
    var ptaOpts = [['all', 'All'], ['has', 'Has PTA Site'], ['no', 'No PTA Site Yet']];
    function redraw() { if (window.__schoolsRedraw) window.__schoolsRedraw(); }
    var search = h('input', { type: 'search', placeholder: 'Search school, address, contact or notes', 'aria-label': 'Search my notes and schools', autocomplete: 'off' });
    search.addEventListener('input', function () { F.q = search.value; redraw(); });
    var flag = h('button', { type: 'button', class: 'rep-p' + (F.hideFlag ? ' on' : ''), text: 'Hide flagged', onclick: function () { F.hideFlag = !F.hideFlag; flag.classList.toggle('on', F.hideFlag); redraw(); } });
    var ctx = landingCtx();
    BAR = h('section', { class: 'rep-x rep-bar', 'aria-label': 'Field tracking' }, [h('div', { class: 'wrap' }, [
      h('div', { class: 'rr' }, [h('span', { class: 'rl', text: 'City' }), pillRow(cityOpts, function () { return F.city; }, function (v) { F.city = v; redraw(); })]),
      h('div', { class: 'rr' }, [h('span', { class: 'rl', text: 'Status' }), pillRow(statusOpts, function () { return F.status; }, function (v) { F.status = v; redraw(); })]),
      h('div', { class: 'rr' }, [h('span', { class: 'rl', text: 'PTA site' }), pillRow(ptaOpts, function () { return F.pta; }, function (v) { F.pta = v; redraw(); }), flag]),
      h('div', { class: 'rr' }, [search]),
      h('div', { class: 'rr' }, [h('div', { class: 'ra' }, [
        h('button', { type: 'button', class: 'rep-b pri', text: 'Summary', onclick: function () { openSummary(landingCtx()); } }),
        h('button', { type: 'button', class: 'rep-b', text: 'Export / Import', onclick: openBackup }),
        h('button', { type: 'button', class: 'rep-b', text: 'Change PIN', onclick: openChangePin }),
        h('button', { type: 'button', class: 'rep-b dng', text: 'Lock', onclick: doLock })
      ])])
    ])]);
    var hd = document.querySelector('header');
    if (hd && hd.parentNode) hd.parentNode.insertBefore(BAR, hd.nextSibling); else document.body.insertBefore(BAR, document.body.firstChild);
    if (window.__schoolsRedraw) window.__schoolsRedraw();
    decorate();
  }
  function decorate() {
    if (!mounted || !IS_LANDING) return;
    var st = load(), cards = document.querySelectorAll('#grid .card[data-slug]');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], slug = c.getAttribute('data-slug'), old = c.querySelector('.rep-x');
      if (old) old.remove();
      var s = infoFor(slug), r = rec(st, slug), pta = effPta(s, r);
      c.classList.toggle('rep-dim', !!r.hideFromList);
      var chips = h('div', { class: 'rep-x rep-chips' }, [
        h('span', { class: 'rep-st', style: 'background:' + ST[r.status].color, text: ST[r.status].short }),
        pta ? null : h('span', { class: 'rep-nopta', text: 'No PTA Site' }),
        h('button', { type: 'button', class: 'rep-nb', text: 'Notes (' + r.notes.length + ')', onclick: (function (sl) { return function () { openDrawer(sl, landingCtx()); }; })(slug) })
      ]);
      var row = c.querySelector('.row'), body = c.querySelector('.body');
      if (row && row.parentNode) row.parentNode.insertBefore(chips, row); else if (body) body.appendChild(chips);
    }
  }
  document.addEventListener('schools:drawn', function () { if (mounted) decorate(); });

  /* ---------- unlock triggers (landing only, invisible) ---------- */
  function trigger() {
    if (isUnlocked()) { if (!mounted) mount(); if (BAR && BAR.scrollIntoView) BAR.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    openPin();
  }
  if (IS_LANDING) {
    var taps = [];
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (!t.closest('header .brand')) return;
      var now = Date.now(); taps.push(now);
      taps = taps.filter(function (x) { return now - x <= 3000; });
      if (taps.length >= 5) { taps = []; trigger(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.shiftKey && e.altKey && e.code === 'KeyA') { e.preventDefault(); trigger(); }
    });
    var checkAdmin = function () {
      var u = new URL(location.href), had = false;
      if (u.searchParams.has('admin')) { u.searchParams.delete('admin'); had = true; }
      if (/^#admin$/i.test(u.hash)) { u.hash = ''; had = true; }
      if (had) {
        try { history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch (e) {}
        trigger();
      }
    };
    window.addEventListener('hashchange', checkAdmin);
    checkAdmin();
  }

  /* ---------- keep tabs in sync ---------- */
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY && e.key !== null) return;
    var u = isUnlocked();
    if (u && !mounted) mount();
    else if (!u && mounted) unmount();
    else if (mounted) { paintPill(); if (IS_LANDING) { decorate(); } }
  });

  if (isUnlocked()) mount();
})();
