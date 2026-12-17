/* Flowstate13 site helper: privacy-friendly visit counter + live chat bubble.
   No cookies and no IP addresses. Chat asks for a first name (and an email only if the visitor chooses to leave one);
   chats and anything in them are deleted 30 days after the last message. */
(function () {
  if (window.__f13w) return; window.__f13w = 1;
  var script = document.currentScript; if (!script) return;
  var API = new URL(script.src).origin, NOCHAT = /[?&]nochat/.test(script.src);
  function store(t) { try { var s = window[t], k = "__f13"; s.setItem(k, k); s.removeItem(k); return s; } catch (e) { return { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} }; } }
  var LS = store("localStorage"), SS = store("sessionStorage");
  function rid() { var a = new Uint8Array(18); crypto.getRandomValues(a); var s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function post(path, body) {
    return fetch(API + path, { method: "POST", body: JSON.stringify(body), keepalive: path === "/hq/v", credentials: "omit" })
      .then(function (r) { return r.status === 204 ? {} : r.json().catch(function () { return {}; }); });
  }

  var hashMsg = "";
  if (location.hash === "#f13-ignore") { LS.setItem("f13_ignore", "1"); hashMsg = "Got it. Visits from this device won't be counted in Studio HQ."; }
  if (location.hash === "#f13-count") { LS.removeItem("f13_ignore"); hashMsg = "Visits from this device will be counted again."; }
  if (hashMsg) try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}

  var quiet = LS.getItem("f13_ignore") === "1" || navigator.globalPrivacyControl === true;
  var sid = SS.getItem("f13_s"); if (!sid) { sid = rid(); SS.setItem("f13_s", sid); }
  var path = location.pathname;
  if (!quiet) {
    var ref = ""; try { if (document.referrer && new URL(document.referrer).host !== location.host) ref = document.referrer; } catch (e) {}
    post("/hq/v", { s: sid, p: path, r: ref, n: LS.getItem("f13_seen") ? 0 : 1 }).catch(function () {});
    LS.setItem("f13_seen", "1");
  }

  // ---------- chat bubble ----------
  var root = document.createElement("div"); root.id = "f13-chat";
  root.style.cssText = "position:fixed;right:0;bottom:0;z-index:2147483000;width:0;height:0";
  var sh = root.attachShadow({ mode: "open" });
  var IC = {
    chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z"/><path d="M8.5 8.5h7M8.5 11.5h4.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    send: '<path d="M4.5 12 20 4.5 14.5 20l-2.7-6.8z"/><path d="m11.8 13.2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    rocket: '<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2-.1-2.9a2.1 2.1 0 0 0-2.9-.1z"/><path d="M12 15 9 12a15 15 0 0 1 9-9c1 3-1 7-6 12z"/><path d="M9 12H5l2-4h5M12 15v4l4-2v-5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };
  function ic(n, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + "</svg>"; }
  var onSite = /(^|\.)flowstate13\.com$/.test(location.hostname);
  var startHref = onSite ? "/#start" : "https://flowstate13.com/#start";
  var MARK = '<svg width="22" height="22" viewBox="0 0 34 34" aria-hidden="true"><path d="M7 24 C13 24 13 10 19 10 S25 18 28 12" fill="none" stroke="#ffb347" stroke-width="2.8" stroke-linecap="round"/></svg>';

  sh.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box}' +
    '.w{--ink:#eaf0ff;--soft:#c3cdf0;--mute:#9aa6cf;--gold:#ffb347;--gold2:#ffd08a;--ok:#5fd4a0;--line:rgba(160,175,255,.2);--line2:rgba(160,175,255,.34);font:15px/1.5 Manrope,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}' +
    '.fab{position:fixed;right:22px;bottom:22px;width:62px;height:62px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;color:#1a1204;background:radial-gradient(120% 120% at 30% 20%,#ffd9a1,#ffb347 55%,#f29a2e);box-shadow:0 16px 36px -10px rgba(255,179,71,.65),0 0 0 1px rgba(255,255,255,.12) inset;transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s}' +
    '.fab:hover{transform:translateY(-3px) scale(1.04);box-shadow:0 22px 44px -12px rgba(255,179,71,.8)}.fab:focus-visible{outline:3px solid rgba(255,179,71,.45);outline-offset:4px}' +
    '.fab svg{position:absolute;transition:transform .3s,opacity .25s}.fab .i2{opacity:0;transform:rotate(-90deg) scale(.6)}.open .fab .i1{opacity:0;transform:rotate(90deg) scale(.6)}.open .fab .i2{opacity:1;transform:none}' +
    '.dot{position:absolute;top:4px;right:4px;width:14px;height:14px;border-radius:50%;background:var(--ok);border:2.5px solid #0b1124;display:none}.dot.on{display:block}' +
    '.badge{position:absolute;top:-4px;left:-4px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#ff6b6b;color:#fff;font:700 12px/22px Manrope,system-ui,sans-serif;text-align:center;box-shadow:0 4px 12px rgba(255,90,90,.5);animation:pop .4s cubic-bezier(.2,1.6,.4,1)}' +
    '@keyframes pop{from{transform:scale(0)}to{transform:scale(1)}}' +
    '.tease{position:fixed;right:22px;bottom:98px;max-width:270px;padding:14px 38px 14px 16px;border-radius:18px 18px 6px 18px;background:linear-gradient(180deg,#18224a,#0c1126);border:1px solid var(--line2);box-shadow:0 24px 50px -18px rgba(0,0,0,.7);font-size:14px;color:var(--soft);cursor:pointer;animation:rise .45s cubic-bezier(.2,.8,.2,1) both}' +
    '.tease b{display:block;color:var(--ink);font:700 15px "Bricolage Grotesque",Manrope,system-ui,sans-serif;margin-bottom:2px}.tease .tx{position:absolute;top:8px;right:8px;background:none;border:0;color:var(--mute);cursor:pointer;padding:4px;border-radius:8px}.tease .tx:hover{color:var(--ink);background:rgba(160,175,255,.1)}' +
    '.panel{position:fixed;right:22px;bottom:98px;width:372px;height:min(580px,calc(100vh - 130px));display:flex;flex-direction:column;border-radius:24px;overflow:hidden;background:linear-gradient(180deg,#141d40,#080c1e);border:1px solid var(--line2);box-shadow:0 40px 90px -24px rgba(0,0,0,.8),0 0 0 1px rgba(61,107,255,.12);transform-origin:calc(100% - 30px) calc(100% + 40px);transform:translateY(12px) scale(.94);opacity:0;visibility:hidden;transition:transform .32s cubic-bezier(.2,.8,.2,1),opacity .22s,visibility 0s .32s}' +
    '.open .panel{transform:none;opacity:1;visibility:visible;transition:transform .32s cubic-bezier(.2,.8,.2,1),opacity .22s}' +
    'header{position:relative;display:flex;gap:12px;align-items:center;padding:16px 16px 15px;border-bottom:1px solid var(--line);background:radial-gradient(120% 140% at 0% 0%,rgba(61,107,255,.28),transparent 60%)}' +
    '.mk{flex:none;width:42px;height:42px;border-radius:13px;background:#10173a;border:1px solid rgba(61,107,255,.45);display:grid;place-items:center}' +
    'header b{display:block;font:700 17px/1.2 "Bricolage Grotesque",Manrope,system-ui,sans-serif;letter-spacing:-.01em}' +
    '.st{display:flex;gap:7px;align-items:center;font-size:12.5px;color:var(--mute);margin-top:3px}.st i{width:8px;height:8px;border-radius:50%;background:#7d89b8}.st.on i{background:var(--ok);box-shadow:0 0 0 0 rgba(95,212,160,.6);animation:ping 2s infinite}.st.off i{background:var(--gold)}' +
    '@keyframes ping{70%{box-shadow:0 0 0 7px rgba(95,212,160,0)}100%{box-shadow:0 0 0 0 rgba(95,212,160,0)}}' +
    '.x{margin-left:auto;background:none;border:1px solid transparent;color:var(--mute);cursor:pointer;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;transition:.2s}.x:hover{color:var(--ink);border-color:var(--line2);background:rgba(120,150,255,.08)}' +
    '.body{flex:1;overflow-y:auto;padding:18px 16px 8px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(160,175,255,.25) transparent}' +
    '.m{max-width:84%;padding:10px 14px;border-radius:18px;font-size:14.5px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word;animation:rise .35s cubic-bezier(.2,.8,.2,1) both}' +
    '.m.o{align-self:flex-start;background:rgba(160,175,255,.1);border:1px solid var(--line);border-bottom-left-radius:6px}' +
    '.m.v{align-self:flex-end;background:linear-gradient(180deg,#ffc56e,#ffb347);color:#1a1204;border-bottom-right-radius:6px;font-weight:500}' +
    '.t{font-size:11px;color:var(--mute);margin:-2px 6px 6px}.t.v{align-self:flex-end}' +
    '.hi{align-self:flex-start}.hi .m{animation:none}' +
    '@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '.away{margin-top:6px;padding:16px;border-radius:18px;border:1px solid rgba(255,179,71,.38);background:linear-gradient(180deg,rgba(255,179,71,.1),rgba(255,179,71,.03));display:flex;flex-direction:column;gap:10px;animation:rise .35s both}' +
    '.away h4{margin:0;display:flex;gap:9px;align-items:center;font:700 16px "Bricolage Grotesque",Manrope,system-ui,sans-serif}.away h4 svg{color:var(--gold)}.away p{margin:0;font-size:14px;color:var(--soft)}' +
    '.acts{display:flex;flex-direction:column;gap:8px;margin-top:2px}.acts a{display:flex;gap:10px;align-items:center;justify-content:center;padding:11px 14px;border-radius:13px;font-weight:700;font-size:14px;text-decoration:none;transition:transform .2s,box-shadow .2s,background .2s}' +
    '.acts .p{background:var(--gold);color:#1a1204}.acts .p:hover{transform:translateY(-1px);box-shadow:0 10px 24px -10px rgba(255,179,71,.8);background:var(--gold2)}.acts .g{color:var(--ink);border:1px solid var(--line2)}.acts .g:hover{background:rgba(120,150,255,.08)}' +
    'form{display:flex;gap:8px;align-items:flex-end;margin:0;padding:10px 12px 8px;border-top:1px solid var(--line)}' +
    'textarea{flex:1;resize:none;max-height:120px;min-height:46px;padding:12px 14px;border-radius:15px;border:1px solid rgba(160,175,255,.3);background:#080c20;color:var(--ink);font:inherit;font-size:14.5px;line-height:1.4;transition:border-color .2s,box-shadow .2s}' +
    'textarea:focus{outline:0;border-color:var(--gold);box-shadow:0 0 0 4px rgba(255,179,71,.15)}textarea::placeholder{color:#7d89b8}' +
    '.sd{flex:none;width:46px;height:46px;border-radius:14px;border:0;cursor:pointer;display:grid;place-items:center;background:var(--gold);color:#1a1204;transition:transform .2s,background .2s,opacity .2s}.sd:hover{transform:translateY(-1px);background:var(--gold2)}.sd:disabled{opacity:.45;cursor:default;transform:none}' +
    '.fine{display:flex;gap:6px;align-items:center;justify-content:center;margin:0;padding:0 14px 12px;font-size:11.5px;color:#7d89b8;text-align:center}.fine svg{flex:none}' +
    '.err{align-self:center;font-size:12.5px;color:#ffc2c2;background:rgba(255,125,125,.1);border:1px solid rgba(255,125,125,.35);padding:6px 12px;border-radius:10px}' +
    '.nmw{padding:10px 12px 0;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:6px}.nmw label{font-size:12px;font-weight:700;color:var(--mute);letter-spacing:.02em}' +
    '.nmw+form{border-top:0;padding-top:8px}' +
    'input.in{width:100%;height:44px;padding:0 14px;border-radius:13px;border:1px solid rgba(160,175,255,.3);background:#080c20;color:var(--ink);font:inherit;font-size:14.5px;transition:border-color .2s,box-shadow .2s}input.in:focus{outline:0;border-color:var(--gold);box-shadow:0 0 0 4px rgba(255,179,71,.15)}input.in::placeholder{color:#7d89b8}input.in.bad{border-color:#ff7d7d;box-shadow:0 0 0 4px rgba(255,125,125,.15)}' +
    '.fb{margin-top:4px;padding:16px;border-radius:18px;border:1px solid rgba(255,179,71,.38);background:linear-gradient(180deg,rgba(255,179,71,.11),rgba(255,179,71,.03));display:flex;flex-direction:column;gap:10px;animation:rise .35s both}' +
    '.fb h4{margin:0;display:flex;gap:9px;align-items:center;font:700 16px "Bricolage Grotesque",Manrope,system-ui,sans-serif}.fb h4 svg{color:var(--gold)}.fb p{margin:0;font-size:14px;color:var(--soft)}' +
    '.fbf{display:flex;gap:8px}.fbf button{flex:none;height:44px;padding:0 16px;border-radius:13px;border:0;cursor:pointer;background:var(--gold);color:#1a1204;font:700 14px Manrope,system-ui,sans-serif;transition:transform .2s,background .2s,opacity .2s}.fbf button:hover{transform:translateY(-1px);background:var(--gold2)}.fbf button:disabled{opacity:.5;cursor:default;transform:none}' +
    '.fb .acts{flex-direction:row}.fb .acts a{flex:1;padding:9px 10px;font-size:13px}.fbok{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--ink)}.fbok svg{flex:none;color:var(--ok);margin-top:2px}' +
    '[hidden]{display:none!important}' +
    '.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:12px 18px;border-radius:14px;background:#0c1126;color:var(--ink);border:1px solid var(--line2);font-size:14px;box-shadow:0 20px 40px -14px #000;animation:rise .4s both}' +
    '@media(max-width:520px){.fab{right:16px;bottom:16px;width:58px;height:58px}.panel{left:10px;right:10px;width:auto;bottom:86px;height:min(70vh,560px);border-radius:22px}.tease{right:16px;bottom:88px}}' +
    '@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}' +
    '</style>' +
    '<div class="w">' +
    '<div class="tease" hidden role="status"><button class="tx" aria-label="Dismiss">' + ic("x", 15) + '</button><b>Questions about a website?</b>I\'m online right now. Ask me anything.</div>' +
    '<section class="panel" role="dialog" aria-modal="false" aria-label="Chat with Flowstate13">' +
    '<header><div class="mk">' + MARK + '</div><div><b>Flowstate13</b><div class="st"><i></i><span>Checking…</span></div></div><button class="x" aria-label="Close chat">' + ic("x", 18) + '</button></header>' +
    '<div class="body" aria-live="polite"><div class="hi"><div class="m o">Hi! Have a question about a website, pricing or your project? Send a message and I\'ll reply right here.</div></div><div class="list"></div>' +
    '<div class="fb" hidden><h4>' + ic("clock", 19) + '<span class="fbh">Sorry for the wait</span></h4><div class="fbin"><p>I\'m tied up for a moment. Leave your email and I\'ll get back to you soon, usually the same day.</p>' +
    '<form class="fbf" novalidate><input class="in fe" type="email" maxlength="120" placeholder="you@email.com" aria-label="Your email" autocomplete="email"><button type="submit">Send</button></form></div>' +
    '<div class="fbok" hidden>' + ic("check", 20) + '<span class="fbt"></span></div>' +
    '<div class="acts"><a class="p" href="' + startHref + '">' + ic("rocket", 16) + 'Start a project</a><a class="g" href="mailto:support@flowstate13.com">' + ic("mail", 16) + 'Email me</a></div></div>' +
    '<div class="away" hidden><h4>' + ic("clock", 19) + 'I\'m away right now</h4><p class="aw"></p><div class="acts"><a class="p" href="' + startHref + '">' + ic("rocket", 17) + 'Start a project</a><a class="g" href="mailto:support@flowstate13.com">' + ic("mail", 17) + 'support@flowstate13.com</a></div></div></div>' +
    '<div class="nmw" hidden><label for="f13nm">Your first name</label><input id="f13nm" class="in nm" maxlength="40" autocomplete="given-name" placeholder="So I know who I\'m talking to"></div>' +
    '<form class="mf"><textarea rows="1" maxlength="1000" placeholder="Type your message…" aria-label="Your message"></textarea><button class="sd" type="submit" aria-label="Send message" disabled>' + ic("send", 20) + '</button></form>' +
    '<p class="fine">' + ic("lock", 12) + 'Please don\'t share passwords or card numbers. Chats are deleted after 30 days.</p>' +
    '</section>' +
    '<button class="fab" aria-label="Open chat" aria-expanded="false"><span class="i1">' + ic("chat", 27) + '</span><span class="i2">' + ic("x", 24) + '</span><span class="dot"></span></button>' +
    '</div>';

  function q(s) { return sh.querySelector(s); }
  var W = q(".w"), fab = q(".fab"), panel = q(".panel"), list = q(".list"), body = q(".body"), away = q(".away"), aw = q(".aw"), form = q("form.mf"), ta = q("textarea"), sd = q(".sd"), st = q(".st"), stt = q(".st span"), dot = q(".dot"), tease = q(".tease"), fine = q(".fine");
  // put icons inside fab spans as svg roots for animation targeting
  var i1 = q(".i1"), i2 = q(".i2"); i1.firstChild.setAttribute("class", "i1"); i2.firstChild.setAttribute("class", "i2");
  fab.insertBefore(i1.firstChild, i1); fab.insertBefore(i2.firstChild, i2); i1.remove(); i2.remove();

  var nmw = q(".nmw"), nm = q(".nm"), fb = q(".fb"), fbin = q(".fbin"), fbok = q(".fbok"), fbt = q(".fbt"), fbh = q(".fbh"), fbf = q(".fbf"), fe = q(".fe");
  nm.value = LS.getItem("f13_n") || "";
  var waitSince = 0, emailed = "", FALLBACK_MS = 120000;
  var cid = LS.getItem("f13_c") || "", last = 0, seen = {}, online = null, awayText = "", isOpen = false, unread = 0, timer = 0, sending = false, badge = null;

  function fmt(iso) { try { return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function add(ms) {
    var newOwner = 0;
    (ms || []).forEach(function (m) {
      if (seen[m.id]) return; seen[m.id] = 1; last = Math.max(last, m.id);
      var b = document.createElement("div"); b.className = "m " + (m.who === "v" ? "v" : "o"); b.textContent = m.body;
      var t = document.createElement("div"); t.className = "t " + (m.who === "v" ? "v" : "o"); t.textContent = (m.who === "v" ? "You" : "Flowstate13") + " · " + fmt(m.at);
      list.appendChild(b); list.appendChild(t);
      if (m.who === "o") { newOwner++; waitSince = 0; }
      else if (!waitSince) { var ts = Date.parse(m.at); waitSince = isNaN(ts) ? Date.now() : Math.min(ts, Date.now()); }
      var em = m.who === "v" && /^You can reach me at (\S+@\S+)$/.exec(m.body); if (em) emailed = em[1];
    });
    checkWait();
    if (ms && ms.length) body.scrollTop = body.scrollHeight;
    return newOwner;
  }
  function setBadge(n) {
    unread = n;
    if (n > 0 && !badge) { badge = document.createElement("span"); badge.className = "badge"; fab.appendChild(badge); }
    if (badge) { if (n > 0) badge.textContent = n > 9 ? "9+" : String(n); else { badge.remove(); badge = null; } }
    fab.setAttribute("aria-label", n > 0 ? "Open chat, " + n + " new message" + (n > 1 ? "s" : "") : "Open chat");
  }
  function checkWait() {
    var show = !!cid && waitSince > 0 && (!!emailed || Date.now() - waitSince >= FALLBACK_MS);
    if (show && fb.hidden) { fb.hidden = false; body.scrollTop = body.scrollHeight; }
    if (!show) fb.hidden = true;
    fbin.hidden = !!emailed; fbok.hidden = !emailed;
    if (emailed) { fbh.textContent = "Got it, thanks" + (nm.value ? ", " + nm.value : "") + "!"; fbt.textContent = "I'll get back to you at " + emailed + ". You can close this window."; }
  }
  setInterval(function () { if (cid && waitSince) checkWait(); }, 5000);
  fbf.addEventListener("submit", function (e) {
    e.preventDefault(); var v = fe.value.trim(); var btn = fbf.querySelector("button");
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) { fe.classList.add("bad"); fe.focus(); return; }
    fe.classList.remove("bad"); btn.disabled = true;
    post("/hq/email", { s: sid, p: path, c: cid, a: last, e: v, x: quiet ? 1 : 0 }).then(function (r) {
      if (r.ok) { add(r.m); emailed = v.toLowerCase(); checkWait(); }
      else { fe.classList.add("bad"); }
    }).catch(function () { fe.classList.add("bad"); }).then(function () { btn.disabled = false; });
  });
  fe.addEventListener("input", function () { fe.classList.remove("bad"); });
  function render() {
    var known = online !== null;
    st.className = "st" + (!known ? "" : online ? " on" : " off");
    stt.textContent = !known ? "Checking…" : online ? "Online now · usually replies in minutes" : "Away right now";
    dot.className = "dot" + (online ? " on" : "");
    away.hidden = !known || online; aw.textContent = awayText;
    form.hidden = known && !online; fine.hidden = known && !online;
    nmw.hidden = !!cid || (known && !online);
    sd.disabled = sending || !ta.value.trim() || !online || (!cid && !nm.value.trim());
    if (known && !online) body.scrollTop = body.scrollHeight;
  }
  function handle(r) {
    if (!r) return;
    if (r.gone) { cid = ""; LS.removeItem("f13_c"); waitSince = 0; emailed = ""; }
    if (typeof r.on === "boolean") { online = r.on; awayText = r.away || awayText; }
    var n = add(r.m);
    if (n && !isOpen) setBadge(unread + n);
    render();
  }
  function ping() {
    clearTimeout(timer);
    if (document.hidden) return;
    post("/hq/ping", { s: sid, p: path, c: cid, a: last, x: quiet ? 1 : 0 }).then(handle).catch(function () {}).then(schedule);
  }
  function schedule() { clearTimeout(timer); if (!document.hidden) timer = setTimeout(ping, isOpen ? 4000 : 30000); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ping(); else clearTimeout(timer); });

  function open(v) {
    isOpen = v; W.classList.toggle("open", v); fab.setAttribute("aria-expanded", String(v)); tease.hidden = true;
    if (v) { SS.setItem("f13_t", "1"); setBadge(0); ping(); setTimeout(function () { body.scrollTop = body.scrollHeight; if (online && window.innerWidth > 520) (!cid && !nm.value ? nm : ta).focus(); }, 200); }
    else schedule();
  }
  fab.addEventListener("click", function () { open(!isOpen); });
  q(".x").addEventListener("click", function () { open(false); fab.focus(); });
  sh.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) { open(false); fab.focus(); } });
  tease.addEventListener("click", function (e) { if (e.target.closest(".tx")) { tease.hidden = true; SS.setItem("f13_t", "1"); e.stopPropagation(); return; } open(true); });

  function grow() { ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight + 2) + "px"; render(); }
  ta.addEventListener("input", grow);
  nm.addEventListener("input", function () { nm.classList.remove("bad"); render(); });
  nm.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); ta.focus(); } });
  ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit")); } });
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var text = ta.value.trim(); if (!text || sending) return;
    var name = nm.value.replace(/\s+/g, " ").trim();
    if (!cid && !name) { nm.classList.add("bad"); nm.focus(); return; }
    sending = true; render();
    post("/hq/send", { s: sid, p: path, c: cid, a: last, b: text, nm: cid ? "" : name, x: quiet ? 1 : 0 }).then(function (r) {
      if (r.c) { if (!cid) LS.setItem("f13_n", name); cid = r.c; LS.setItem("f13_c", cid); ta.value = ""; grow(); add(r.m); }
      else if (r.error === "away") { online = false; awayText = r.away || awayText; }
      else if (r.error === "name") { cid = ""; LS.removeItem("f13_c"); nm.classList.add("bad"); nm.focus(); }
      else { var er = document.createElement("div"); er.className = "err"; er.textContent = r.error === "slow" ? "Slow down a little and try again in a minute." : "That didn't send. Please try again."; list.appendChild(er); setTimeout(function () { er.remove(); }, 5000); }
    }).catch(function () {
      var er = document.createElement("div"); er.className = "err"; er.textContent = "No connection. Please try again."; list.appendChild(er); setTimeout(function () { er.remove(); }, 5000);
    }).then(function () { sending = false; render(); body.scrollTop = body.scrollHeight; schedule(); });
  });

  function mount() {
    if (NOCHAT) { if (hashMsg) toast(hashMsg); ping(); return; }
    document.body.appendChild(root); render(); ping();
    if (hashMsg) toast(hashMsg);
    if (!SS.getItem("f13_t") && !cid) setTimeout(function () { if (!isOpen && online && !SS.getItem("f13_t")) { tease.hidden = false; SS.setItem("f13_t", "1"); setTimeout(function () { tease.hidden = true; }, 12000); } }, 25000);
  }
  function toast(t) {
    if (!root.isConnected) document.body.appendChild(root);
    var d = document.createElement("div"); d.className = "toast"; d.textContent = t; W.appendChild(d); setTimeout(function () { d.remove(); }, 6000);
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
