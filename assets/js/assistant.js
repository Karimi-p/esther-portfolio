/*!
 * Website assistant: a small chat bubble that talks to the shared n8n endpoint.
 * Usage: <script src="/assistant.js" defer data-site="karlion" data-accent="#e8b422" data-ink="#15173a"
 *          data-title="Ask Karlion" data-greeting="..." data-chips="How much is a website?|What do you build?"></script>
 * No keys, no cookies, no third-party scripts. The conversation is kept in this tab only (sessionStorage).
 */
(function () {
  'use strict';
  var me = document.currentScript;
  if (!me || window.__siteAssistant) return;
  window.__siteAssistant = true;

  var cfg = {
    site: me.dataset.site || 'karlion',
    endpoint: me.dataset.endpoint || 'https://karimi-w.app.n8n.cloud/webhook/site-assistant',
    accent: me.dataset.accent || '#e8b422',
    ink: me.dataset.ink || '#15173a',
    onAccent: me.dataset.onAccent || '#15173a',
    title: me.dataset.title || 'Ask us',
    greeting: me.dataset.greeting || 'Hi. Ask me about our services, prices or how to get started.',
    chips: (me.dataset.chips || '').split('|').filter(Boolean),
    whatsapp: me.dataset.whatsapp || '',
    font: me.dataset.font || 'inherit',
    fabBg: me.dataset.fabBg || '',
    fabFg: me.dataset.fabFg || '',
    offset: parseInt(me.dataset.offset || '0', 10) || 0,
  };
  var KEY = 'assistant:' + cfg.site;
  var store = { get: function () { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { return []; } },
                set: function (v) { try { sessionStorage.setItem(KEY, JSON.stringify(v.slice(-20))); } catch (e) {} } };
  var msgs = store.get();
  var busy = false;

  var host = document.createElement('div');
  host.setAttribute('data-site-assistant', '');
  var root = host.attachShadow({ mode: 'open' });
  var css =
    ':host{all:initial}' +
    '*{box-sizing:border-box;margin:0;font-family:' + cfg.font + ',system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.fab{position:fixed;right:20px;bottom:' + (20 + cfg.offset) + 'px;z-index:2147483000;height:56px;min-width:56px;padding:0 20px 0 16px;border:1px solid rgba(255,255,255,.35);border-radius:28px;' +
      'display:flex;align-items:center;gap:10px;cursor:pointer;color:' + (cfg.fabFg || cfg.onAccent) + ';background:' + (cfg.fabBg || cfg.accent) + ';font-size:15px;font-weight:600;' +
      'box-shadow:0 10px 30px -8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.4);transition:transform .2s ease}' +
    '.fab:hover{transform:translateY(-2px)}.fab:focus-visible,button:focus-visible,textarea:focus-visible,a:focus-visible{outline:2px solid ' + cfg.accent + ';outline-offset:2px}' +
    '.fab svg{width:22px;height:22px;flex:none}' +
    '.panel{position:fixed;right:20px;bottom:' + (88 + cfg.offset) + 'px;z-index:2147483001;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;' +
      'border-radius:22px;overflow:hidden;color:#fff;border:1px solid rgba(255,255,255,.22);' +
      'background:linear-gradient(160deg,color-mix(in srgb,' + cfg.ink + ' 78%,transparent),color-mix(in srgb,' + cfg.ink + ' 90%,transparent));' +
      '-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%);' +
      'box-shadow:0 30px 80px -20px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.18);transform-origin:bottom right;transition:opacity .22s ease,transform .22s ease}' +
    '.panel[hidden]{display:flex;opacity:0;transform:translateY(12px) scale(.97);pointer-events:none;visibility:hidden}' +
    '@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.panel{background:' + cfg.ink + '}}' +
    'header{display:flex;align-items:center;gap:12px;padding:16px 16px 14px 18px;border-bottom:1px solid rgba(255,255,255,.12)}' +
    '.dot{width:10px;height:10px;border-radius:50%;background:' + cfg.accent + ';box-shadow:0 0 0 4px color-mix(in srgb,' + cfg.accent + ' 25%,transparent)}' +
    'header h2{font-size:16px;font-weight:650;letter-spacing:-.01em;flex:1}header p{font-size:12px;opacity:.7;font-weight:400;margin-top:2px}' +
    '.x{background:rgba(255,255,255,.1);border:0;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:18px;line-height:1}' +
    '.log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}' +
    '.m{max-width:86%;padding:10px 14px;border-radius:16px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;word-wrap:break-word}' +
    '.a{align-self:flex-start;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.1);border-bottom-left-radius:6px}' +
    '.u{align-self:flex-end;background:' + cfg.accent + ';color:' + cfg.onAccent + ';border-bottom-right-radius:6px}' +
    '.typing{display:inline-flex;gap:4px}.typing i{width:6px;height:6px;border-radius:50%;background:#fff;opacity:.5;animation:b 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}' +
    '@keyframes b{50%{opacity:1;transform:translateY(-3px)}}' +
    '.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 16px 12px}' +
    '.chips button{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.chips button:hover{background:rgba(255,255,255,.1)}' +
    '.wa{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 16px 10px;padding:10px;border-radius:12px;background:#25d366;color:#06301a;font-weight:600;font-size:14px;text-decoration:none}' +
    'form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(255,255,255,.12)}' +
    'textarea{flex:1;resize:none;height:44px;max-height:110px;padding:11px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.2);color:#fff;font-size:15px;line-height:1.4}' +
    'textarea::placeholder{color:rgba(255,255,255,.55)}' +
    '.send{width:44px;height:44px;flex:none;border-radius:14px;border:0;background:' + cfg.accent + ';color:' + cfg.onAccent + ';cursor:pointer;display:grid;place-items:center}' +
    '.send:disabled{opacity:.5;cursor:default}.send svg{width:20px;height:20px}' +
    '.fine{font-size:11px;opacity:.55;text-align:center;padding:0 12px 10px}' +
    '@media (max-width:520px){.panel{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0}.fab{right:14px;bottom:' + (14 + cfg.offset) + 'px}.fab span{display:none}.fab{padding:0;width:56px;justify-content:center}}' +
    '@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}' +
    '[hidden]{display:none!important}.panel[hidden]{display:flex!important}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.grow{flex:1}';
  // Constructable stylesheet: works under a strict Content-Security-Policy (no inline <style>)
  try { var sheet = new CSSStyleSheet(); sheet.replaceSync(css); root.adoptedStyleSheets = [sheet]; }
  catch (e) { var st = document.createElement('style'); st.textContent = css; root.appendChild(st); }
  root.innerHTML +=
    '<button class="fab" type="button" aria-haspopup="dialog" aria-expanded="false">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>' +
      '<span></span></button>' +
    '<section class="panel" role="dialog" aria-modal="false" hidden>' +
      '<header><i class="dot" aria-hidden="true"></i><div class="grow"><h2></h2><p>Usually answers in a few seconds</p></div><button class="x" type="button" aria-label="Close chat">&times;</button></header>' +
      '<div class="log" aria-live="polite"></div>' +
      '<div class="chips"></div>' +
      '<a class="wa" target="_blank" rel="noopener" hidden>Continue on WhatsApp</a>' +
      '<form><label class="sr" for="q">Your message</label><textarea id="q" rows="1" maxlength="800" placeholder="Type your question"></textarea>' +
        '<button class="send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
      '<p class="fine">AI assistant. A person confirms every quote.</p>' +
    '</section>';

  var $ = function (s) { return root.querySelector(s); };
  var fab = $('.fab'), panel = $('.panel'), log = $('.log'), chips = $('.chips'), form = $('form'), ta = $('textarea'), send = $('.send'), wa = $('.wa');
  $('.fab span').textContent = cfg.title;
  fab.setAttribute('aria-label', cfg.title);
  wa.href = cfg.whatsapp ? 'https://wa.me/' + cfg.whatsapp : 'https://wa.me/';
  $('h2').textContent = cfg.title;
  panel.setAttribute('aria-label', cfg.title);

  function bubble(role, text) {
    var d = document.createElement('div');
    d.className = 'm ' + (role === 'user' ? 'u' : 'a');
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  function render() {
    log.textContent = '';
    bubble('assistant', cfg.greeting);
    msgs.forEach(function (m) { bubble(m.role, m.text); });
    chips.hidden = msgs.length > 0;
  }
  function setWa(url) {
    var u = url || (cfg.whatsapp ? 'https://wa.me/' + cfg.whatsapp : '');
    if (u) { wa.href = u; wa.hidden = false; }
  }
  cfg.chips.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = c;
    b.addEventListener('click', function () { ask(c); });
    chips.appendChild(b);
  });

  function open(v) {
    panel.hidden = !v;
    fab.setAttribute('aria-expanded', String(v));
    if (v) { render(); setTimeout(function () { ta.focus(); }, 50); }
  }
  fab.addEventListener('click', function () { open(panel.hidden); });
  $('.x').addEventListener('click', function () { open(false); fab.focus(); });
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); fab.focus(); } });

  ta.addEventListener('input', function () { ta.style.height = '44px'; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px'; });
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(ta.value); });

  function ask(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true; send.disabled = true; chips.hidden = true;
    ta.value = ''; ta.style.height = '44px';
    msgs.push({ role: 'user', text: text.slice(0, 800) });
    store.set(msgs);
    bubble('user', text);
    var t = bubble('assistant', '');
    t.innerHTML = '<span class="typing" aria-label="Typing"><i></i><i></i><i></i></span>';
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    fetch(cfg.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify({ site: cfg.site, page: location.pathname, messages: msgs.slice(-10) }),
    }).then(function (r) { return r.json(); }).then(function (d) {
      var reply = (d && d.reply) || 'Sorry, I could not answer that. Please continue on WhatsApp.';
      t.textContent = reply;
      msgs.push({ role: 'assistant', text: reply });
      store.set(msgs);
      if (d && (d.handoff || d.whatsapp)) setWa(d.whatsapp);
    }).catch(function () {
      t.textContent = 'The assistant is not reachable right now. Please continue on WhatsApp.';
      setWa();
    }).then(function () {
      clearTimeout(timer); busy = false; send.disabled = false; log.scrollTop = log.scrollHeight; ta.focus();
    });
  }

  (document.body || document.documentElement).appendChild(host);
})();
