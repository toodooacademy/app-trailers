/* TOP Consulting footer credit: clicking the TOP Consulting logo or "Website by TOP Consulting"
   opens a light Apple-style inquiry popup (Website development / App development, Name, Phone number, Email). */
(function () {
  'use strict';
  var RELAY = 'https://monarch-astoria-mail.toodoo-stories-app.workers.dev/send';
  var LEAD_TO = 'kimngon895@gmail.com';
  var STORE = 'dns_top_inquiries_v1';
  var SEL = '.tc-credit, .acredit';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var CSS = '' +
    '.tc-credit,.acredit{display:inline-flex;align-items:center;gap:8px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .2s,opacity .2s;touch-action:manipulation;border:0;background:transparent;padding:6px 10px;border-radius:10px;font:inherit;color:inherit}' +
    '.tc-credit:hover,.acredit:hover{opacity:1;color:#1d1d1f;background:rgba(29,29,31,.04)}' +
    '.tc-credit:focus-visible,.acredit:focus-visible{outline:2px solid #b98068;outline-offset:3px;border-radius:10px}' +
    '.tc-mark{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:7px;background:linear-gradient(145deg,#f6efe9,#e8d9ce);border:1px solid rgba(185,128,104,.35);color:#7c5340;font-weight:800;font-size:10px;letter-spacing:.03em;flex:none}' +
    '.tci-modal{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Helvetica,Arial,sans-serif;color:#1d1d1f;text-align:left;line-height:1.4}' +
    '.tci-bg{position:absolute;inset:0;background:rgba(248,246,243,.78);backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px) saturate(140%)}' +
    '.tci-sheet{position:relative;z-index:1;width:min(420px,100%);max-height:90dvh;overflow-y:auto;background:#fff;border:1px solid rgba(29,29,31,.08);border-radius:26px;padding:26px 24px 22px;box-shadow:0 30px 80px rgba(29,29,31,.12),0 2px 8px rgba(29,29,31,.04);animation:tciUp .24s cubic-bezier(.2,.8,.2,1);box-sizing:border-box}' +
    '@keyframes tciUp{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}' +
    '.tci-x{position:absolute;top:14px;right:14px;width:34px;height:34px;border-radius:50%;border:0;background:#f4f2ef;color:#515154;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center;touch-action:manipulation}' +
    '.tci-brand{display:flex;align-items:center;gap:12px;padding-right:36px;margin-bottom:16px}' +
    '.tci-logo{flex:none;width:44px;height:44px;border-radius:13px;background:linear-gradient(145deg,#f8f2ec,#ead9cc);border:1px solid rgba(185,128,104,.35);display:grid;place-items:center;color:#6e4635;font-weight:800;font-size:15px;letter-spacing:.03em}' +
    '.tci-brand small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#86868b;font-weight:700}' +
    '.tci-brand h2{margin:2px 0 0;font-size:20px;line-height:1.2;font-weight:700;letter-spacing:-.01em;color:#1d1d1f;font-family:inherit}' +
    '.tci-sub{margin:-6px 0 16px;color:#6e6e73;font-size:14px}' +
    '.tci-opts{display:grid;gap:10px;margin:0 0 16px;border:0;padding:0}' +
    '.tci-opt{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid #e5e5ea;border-radius:15px;cursor:pointer;background:#fbfbfd;transition:border-color .2s,background .2s,box-shadow .2s;font-size:15px;font-weight:600;color:#1d1d1f;touch-action:manipulation}' +
    '.tci-opt input{position:absolute;opacity:0;width:1px;height:1px}' +
    '.tci-box{flex:none;width:22px;height:22px;border-radius:7px;border:1.5px solid #c7c7cc;background:#fff;display:grid;place-items:center;transition:background .2s,border-color .2s}' +
    '.tci-box svg{width:13px;height:13px;opacity:0;transform:scale(.6);transition:opacity .15s,transform .15s;color:#fff}' +
    '.tci-opt.on{border-color:#9b654e;background:#fffaf7;box-shadow:0 0 0 3px rgba(185,128,104,.12)}' +
    '.tci-opt.on .tci-box{background:#9b654e;border-color:#9b654e}' +
    '.tci-opt.on .tci-box svg{opacity:1;transform:none}' +
    '.tci-f{display:grid;gap:6px;margin-bottom:12px}' +
    '.tci-f label{font-size:13px;font-weight:600;color:#515154}' +
    '.tci-f input{width:100%;box-sizing:border-box;border:1px solid #e5e5ea;border-radius:13px;padding:12px 14px;font:inherit;font-size:16px;background:#fbfbfd;color:#1d1d1f;outline:none;transition:border-color .2s,box-shadow .2s;-webkit-appearance:none;appearance:none}' +
    '.tci-f input:focus{border-color:#9b654e;box-shadow:0 0 0 4px rgba(185,128,104,.14);background:#fff}' +
    '.tci-err{display:none;margin:2px 0 10px;color:#c0392b;font-size:13px;font-weight:600}' +
    '.tci-err.show{display:block}' +
    '.tci-send{width:100%;border:0;border-radius:14px;padding:14px 18px;font:inherit;font-size:16px;font-weight:600;background:#9b654e;color:#fff;cursor:pointer;margin-top:4px;touch-action:manipulation;transition:background .2s,transform .15s}' +
    '.tci-send:hover{background:#85543f}' +
    '.tci-send:disabled{opacity:.6;cursor:wait}' +
    '.tci-done{text-align:center;padding:12px 4px 4px}' +
    '.tci-ck{width:54px;height:54px;border-radius:50%;margin:0 auto 14px;background:#edf7f1;color:#237a4b;display:grid;place-items:center}' +
    '.tci-ck svg{width:28px;height:28px}' +
    '.tci-done h3{margin:0 0 8px;font-size:21px;color:#1d1d1f}' +
    '.tci-done p{margin:0 0 18px;color:#6e6e73;font-size:15px}';

  var modal = null;
  var opener = null;

  function injectCss() {
    if (document.getElementById('tci-style')) return;
    var s = document.createElement('style');
    s.id = 'tci-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function close() {
    if (!modal) return;
    modal.remove();
    modal = null;
    document.removeEventListener('keydown', onKey);
    if (opener && opener.focus) try { opener.focus(); } catch (e) {}
  }

  function onKey(e) {
    if (e.key === 'Escape') close();
  }

  function saveLocal(lead) {
    try {
      var arr = JSON.parse(localStorage.getItem(STORE) || '[]');
      arr.unshift(lead);
      localStorage.setItem(STORE, JSON.stringify(arr.slice(0, 50)));
    } catch (e) {}
  }

  function deliver(lead) {
    var lines = [
      'New TOP Consulting inquiry from ' + location.href,
      '',
      'Interested in: ' + lead.interests.join(', '),
      'Name: ' + lead.name,
      'Phone: ' + lead.phone,
      'Email: ' + lead.email
    ];
    return fetch(RELAY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: LEAD_TO,
        subject: 'TOP Consulting Inquiry: ' + lead.interests.join(' + ') + ' — ' + lead.name,
        text: lines.join('\n'),
        replyTo: lead.email
      })
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  function open(triggerEl) {
    if (modal) return;
    opener = triggerEl || document.activeElement;
    injectCss();
    modal = document.createElement('div');
    modal.className = 'tci-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'tci-title');
    modal.innerHTML =
      '<div class="tci-bg" data-tci-close></div>' +
      '<div class="tci-sheet">' +
        '<button type="button" class="tci-x" data-tci-close aria-label="Close">×</button>' +
        '<div class="tci-brand">' +
          '<div class="tci-logo" aria-hidden="true">TOP</div>' +
          '<div><small>TOP Consulting</small><h2 id="tci-title">Start a Project</h2></div>' +
        '</div>' +
        '<p class="tci-sub">Tell us what you are looking to build and we will reach out.</p>' +
        '<form class="tci-form" novalidate>' +
          '<fieldset class="tci-opts">' +
            '<label class="tci-opt on"><input type="checkbox" name="interest" value="Website development" checked>' +
              '<span class="tci-box" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
              '<span>Website development</span></label>' +
            '<label class="tci-opt"><input type="checkbox" name="interest" value="App development">' +
              '<span class="tci-box" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
              '<span>App development</span></label>' +
          '</fieldset>' +
          '<div class="tci-f"><label for="tci-name">Name</label><input id="tci-name" name="name" type="text" autocomplete="name" placeholder="Your full name" required></div>' +
          '<div class="tci-f"><label for="tci-phone">Phone number</label><input id="tci-phone" name="phone" type="tel" autocomplete="tel" placeholder="(310) 555-0199" required></div>' +
          '<div class="tci-f"><label for="tci-email">Email</label><input id="tci-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required></div>' +
          '<div class="tci-err" role="alert"></div>' +
          '<button type="submit" class="tci-send">Send Inquiry</button>' +
        '</form>' +
      '</div>';

    modal.addEventListener('click', function (e) {
      if (e.target && e.target.closest('[data-tci-close]')) close();
    });

    modal.querySelectorAll('.tci-opt input').forEach(function (inp) {
      inp.addEventListener('change', function () {
        inp.closest('.tci-opt').classList.toggle('on', inp.checked);
      });
    });

    var form = modal.querySelector('.tci-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var interests = [];
      form.querySelectorAll('input[name="interest"]:checked').forEach(function (i) { interests.push(i.value); });
      var name = form.querySelector('#tci-name').value.trim();
      var phone = form.querySelector('#tci-phone').value.trim();
      var email = form.querySelector('#tci-email').value.trim();
      var err = form.querySelector('.tci-err');
      var problem = '';
      if (!interests.length) problem = 'Please select Website development, App development, or both.';
      else if (!name) problem = 'Please enter your name.';
      else if (!phone) problem = 'Please enter your phone number.';
      else if (!email || email.indexOf('@') < 1) problem = 'Please enter a valid email address.';

      if (problem) {
        err.textContent = problem;
        err.classList.add('show');
        return;
      }
      err.classList.remove('show');
      var btn = form.querySelector('.tci-send');
      btn.disabled = true;
      btn.textContent = 'Sending…';
      var lead = { interests: interests, name: name, phone: phone, email: email, page: location.pathname, t: Date.now(), delivered: false };
      saveLocal(lead);
      deliver(lead).then(function (ok) {
        lead.delivered = ok;
        try {
          var a = JSON.parse(localStorage.getItem(STORE) || '[]');
          if (a[0] && a[0].t === lead.t) { a[0].delivered = ok; localStorage.setItem(STORE, JSON.stringify(a)); }
        } catch (x) {}
        if (!modal) return;
        var sheet = modal.querySelector('.tci-sheet');
        sheet.innerHTML =
          '<button type="button" class="tci-x" data-tci-close aria-label="Close">×</button>' +
          '<div class="tci-done" role="status" aria-live="polite">' +
            '<div class="tci-ck" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
            '<h3>Thank you, ' + esc(name.split(' ')[0]) + '!</h3>' +
            '<p>Your inquiry about ' + esc(interests.join(' and ').toLowerCase()) + ' was sent to TOP Consulting. We will be in touch soon.</p>' +
            '<button type="button" class="tci-send" data-tci-close>Done</button>' +
          '</div>';
      });
    });

    document.body.appendChild(modal);
    document.addEventListener('keydown', onKey);
  }

  function wire() {
    injectCss();
    document.querySelectorAll(SEL).forEach(function (el) {
      if (el.dataset.tciWired) return;
      el.dataset.tciWired = '1';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-haspopup', 'dialog');
      el.setAttribute('aria-label', 'Website by TOP Consulting — send an inquiry');
      el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(el); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); } });
    });
  }

  window.TOP_CREDIT = { open: open, wire: wire };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
