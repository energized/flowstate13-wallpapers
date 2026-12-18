/* Pecan Creek staff dashboard — concept by Flowstate13. All data lives in this browser. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let tT; const toast = m => { $('#toastMsg').textContent = m; $('#toast').classList.add('on'); clearTimeout(tT); tT = setTimeout(() => $('#toast').classList.remove('on'), 2400); };
const LARGE = ['Horse', 'Cattle', 'Goat or sheep'];
const spIcon = s => s === 'Horse' ? 'horseshoe' : LARGE.includes(s) ? 'tag' : 'paw';
const DAY = 864e5;
const dayAt = (off, h = 12) => { const d = new Date(); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() + off); return d; };
const nextBiz = n => { let d = dayAt(0), k = 0; while (k < n) { d = new Date(d.getTime() + DAY); if (d.getDay() !== 0) k++; } return d; };
const fdate = iso => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' d ago'; };

/* ---------------- sample data, merged once with whatever the website saved ---------------- */
function seed() {
  if (store.get('pc-seeded', false)) return;
  const now = Date.now();
  const A = [
    ['PC-4087', 'new', 'Dog', 'Biscuit', 1, 'New client', 'Something seems wrong', 'At the clinic', '', 'First available', 1, '8:30 am', 'Rachel Ortiz', '(830) 555-0181', 'Limping on back left since Sunday. Still eating.', 38],
    ['PC-4086', 'new', 'Horse', 'Dakota', 1, 'Returning', 'Coggins or health certificate', 'Farm call', 'Rio Seco, 410 Caliche Ln, gate 2244', 'Dr. Nia Okafor', 2, 'Morning, 8 to 11', 'Dana Hollis', '(830) 555-0116', 'Hauling to a show in Oklahoma on the 28th, needs papers.', 95],
    ['PC-4085', 'new', 'Cattle', 'North pasture heifers', 42, 'Returning', 'Pregnancy checks', 'Farm call', 'Harper Mill, CR 214', 'Dr. Ray Castillo', 3, 'Morning, 8 to 11', 'Jim Wade', '(830) 555-0130', 'Chute is ready. About 42 head, bred in June.', 180],
    ['PC-4084', 'confirmed', 'Cat', 'Pepper', 1, 'Returning', 'Wellness exam and vaccines', 'At the clinic', '', 'Dr. Lena Whitfield', 1, '10:00 am', 'Marcus Pruitt', '(830) 555-0172', 'Senior cat, due for kidney bloodwork too.', 300],
    ['PC-4083', 'confirmed', 'Goat or sheep', 'Show wethers', 3, 'New client', 'Health papers', 'Haul in to our barn', '', 'Dr. Ray Castillo', 2, '9:00 am', 'Amy Lindquist', '(830) 555-0158', '4-H county show next week.', 420],
    ['PC-4082', 'confirmed', 'Horse', 'Rooster', 1, 'Returning', 'Dental float', 'Farm call', 'Stonewall Gap', 'Dr. Nia Okafor', 4, 'Midday, 11 to 2', 'Tom Becker', '(830) 555-0104', 'Dropping feed, last float was 2 years ago.', 600],
    ['PC-4081', 'confirmed', 'Cattle', 'Bulls', 4, 'Returning', 'Bull breeding soundness', 'Farm call', 'Bluff Ridge', 'Dr. Ray Castillo', 1, 'Afternoon, 2 to 5', 'Wade Cattle Co.', '(830) 555-0190', '', 900],
    ['PC-4080', 'declined', 'Dog', 'Ranger', 1, 'Returning', 'Emergency', 'At the clinic', '', 'First available', 0, '', 'Lisa Grant', '(830) 555-0144', 'Booked online for a bleeding paw. Called her, sent straight in.', 1300],
    ['PC-4079', 'confirmed', 'Dog', 'Luna and Scout', 2, 'Returning', 'Wellness exam and vaccines', 'At the clinic', '', 'Dr. Priya Shah', 5, '3:30 pm', 'Kara Nguyen', '(830) 555-0123', 'Two labs, both due for rabies.', 1500]
  ].map(a => ({ ref: a[0], status: a[1], species: a[2], pet: a[3], count: a[4], returning: a[5], reason: a[6], where: a[7], addr: a[8], doc: a[9], when: nextBiz(a[10]).toISOString(), time: a[11], owner: a[12], phone: a[13], notes: a[14], created: now - a[15] * 6e4, demo: true }));
  const R = [
    ['RX-2214', 'new', 'Molly', 'Dog', 'Apoquel 16 mg', '30 day supply', 'Pickup', 'Sue Carver', '(830) 555-0161', 'Itching is back now that it\'s warm.', 25],
    ['RX-2213', 'new', 'Duke', 'Horse', 'Prascend 1 mg', '60 day supply', 'Ship', 'Dana Hollis', '(830) 555-0116', '', 140],
    ['RX-2212', 'new', 'Oliver', 'Cat', 'Methimazole 5 mg', 'Same as last time', 'Pickup', 'Grace Lee', '(830) 555-0118', 'Last T4 was in March.', 260],
    ['RX-2211', 'ready', 'Boone', 'Dog', 'Carprofen 75 mg', '30 day supply', 'Pickup', 'Hank Moore', '(830) 555-0139', '', 700],
    ['RX-2210', 'exam', 'Sassy', 'Dog', 'Gabapentin 100 mg', '90 day supply', 'Pickup', 'Ella Fox', '(830) 555-0109', 'Controlled, needs a call.', 1100]
  ].map(r => ({ ref: r[0], status: r[1], pet: r[2], species: r[3], med: r[4], qty: r[5], how: r[6], owner: r[7], phone: r[8], note: r[9], created: now - r[10] * 6e4, demo: true }));
  const C = [
    { id: 'demo1', started: now - 9 * 6e4, page: 'farm-calls', status: 'open', msgs: [['me', 'How much for a farm call to Medina Flats?'], ['bot', 'Trip fees are $45, $75 or $110 depending on your zone. Haul in to our barn and there\'s no trip fee.'], ['me', 'Talk to a person'], ['sys', 'Kelsey joined the chat'], ['staff', 'Hi, this is Kelsey at the front desk. What can I help you with?'], ['me', 'I have 3 horses that need spring shots and Coggins. Any day next week works.']] },
    { id: 'demo2', started: now - 50 * 6e4, page: 'index', status: 'open', msgs: [['me', 'my dog ate a bunch of grapes about 20 min ago'], ['bot', 'Flagged as possible emergency, told to call (830) 555-0199'], ['me', 'ok calling now']] },
    { id: 'demo3', started: now - 190 * 6e4, page: 'pharmacy', status: 'resolved', msgs: [['me', 'Can I get my cat\'s methimazole refilled?'], ['bot', 'Refills are ready in one to two business days. Request a refill on the pharmacy page.'], ['me', 'thanks!'], ['bot', 'Anytime. Give your animals a scratch from us.']] },
    { id: 'demo4', started: now - 26 * 36e5, page: 'new-clients', status: 'resolved', msgs: [['me', 'Do you take CareCredit?'], ['bot', 'We take cash, cards, CareCredit and Scratchpay, and we\'ll fill out pet insurance claims for you.'], ['me', 'Talk to a person'], ['sys', 'Kelsey joined the chat'], ['staff', 'Hi, this is Kelsey at the front desk. What can I help you with?'], ['me', 'Just making sure before I book a dental for my dog'], ['staff', 'Yes, CareCredit works for dentals. I can send you an estimate first if you like.']] }
  ].map(c => ({ ...c, demo: true, updated: c.started + c.msgs.length * 40e3, msgs: c.msgs.map((m, i) => ({ from: m[0], text: m[1], t: c.started + i * 40e3 })) }));
  store.set('pc-requests', [...store.get('pc-requests', []), ...A]);
  store.set('pc-refills', [...store.get('pc-refills', []), ...R]);
  store.set('pc-chats', [...store.get('pc-chats', []), ...C]);
  store.set('pc-seeded', true);
}

/* ---------------- login ---------------- */
function enter() {
  $('#login').hidden = true; $('#app').hidden = false; $('#mbar').hidden = false;
  seed(); counts(); show(location.hash.slice(1) || 'overview');
}
if (sessionStorage.getItem('pc-admin')) enter();
$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  if ($('#pw').value.trim().toLowerCase() === 'pecancreek') { try { sessionStorage.setItem('pc-admin', 1); } catch (er) {} enter(); }
  else { $('#pwErr').hidden = false; $('#pw').select(); }
});
$('#signOut').onclick = () => { sessionStorage.removeItem('pc-admin'); location.hash = ''; location.reload(); };
$('#sideOpen').onclick = () => $('#side').classList.toggle('on');

/* ---------------- views ---------------- */
const TITLES = { overview: ['Overview', ''], appts: ['Appointment requests', 'Requests from the booking page. Confirming sends the client a text.'], refills: ['Refill requests', 'From the pharmacy page. Approve, or ask for an exam first.'], chats: ['Live chat', 'Conversations from the website chat. Replies show up in the visitor\'s chat window.'], route: ['Farm route', ''], controls: ['Site controls', 'Changes show on the website right away, in this browser.'] };
function show(v) {
  if (!TITLES[v]) v = 'overview';
  $$('.view').forEach(s => s.hidden = s.dataset.v !== v);
  $$('.side [data-view]').forEach(b => b.dataset.view === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#vTitle').textContent = TITLES[v][0];
  const hr = new Date().getHours();
  $('#vSub').textContent = v === 'overview' ? `Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}, Kelsey. Here's ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.` : v === 'route' ? 'Week of ' + fdate(nextBiz(1).toISOString()) : TITLES[v][1];
  history.replaceState(null, '', '#' + v);
  $('#side').classList.remove('on');
  ({ overview, appts: () => list('ap'), refills: () => list('rx'), chats: inbox, route, controls })[v]();
  window.scrollTo(0, 0);
}
$$('.side [data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
function counts() {
  const a = store.get('pc-requests', []).filter(x => x.status === 'new').length;
  const r = store.get('pc-refills', []).filter(x => x.status === 'new').length;
  const c = store.get('pc-chats', []).filter(x => x.status === 'open').length;
  $('#cnt-appts').textContent = a || ''; $('#cnt-refills').textContent = r || ''; $('#cnt-chats').textContent = c || '';
  return { a, r, c };
}

/* ---------------- overview + stats ---------------- */
function rng(seed) { let h = seed >>> 0; return () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296; }
function series() {
  const out = [], r = rng(20261217);
  const ev = store.get('pc-events', {});
  for (let i = 59; i >= 0; i--) {
    const d = dayAt(-i), wd = d.getDay(), we = wd === 0 || wd === 6;
    const base = (we ? 92 : 148) * (1 + (59 - i) * 0.005);
    const v = Math.round(base * (0.9 + r() * 0.2));
    const key = d.toISOString().slice(0, 10), e = ev[key];
    const extraV = e ? Object.values(e.views).reduce((a, b) => a + b, 0) : 0;
    const acts = e ? e.acts : {};
    const k = v / 140;
    out.push({ d, we, visitors: v + (extraV ? 1 : 0), views: Math.round(v * (2.2 + r() * .5)) + extraV,
      call: Math.round(k * (9 + r() * 5)) + (acts.call || 0), dirs: Math.round(k * (6 + r() * 4)), book: Math.round(k * (4 + r() * 3)) + (acts.book || 0),
      refill: Math.round(k * (3 + r() * 3)) + (acts.refill || 0), chat: Math.round(k * (5 + r() * 4)) + (acts.chat || 0), er: Math.round(k * (2 + r() * 2.5)) + (acts.chat_er || 0), forms: Math.round(k * (1 + r() * 2)) + (acts.forms || 0) });
  }
  // today is only part done
  const t = out[out.length - 1], frac = Math.min(1, Math.max(.15, (new Date().getHours() * 60 + new Date().getMinutes()) / 1080));
  ['visitors', 'views', 'call', 'dirs', 'book', 'refill', 'chat', 'er', 'forms'].forEach(k => t[k] = Math.max(t[k] > 0 ? 1 : 0, Math.round(t[k] * frac)));
  return out;
}
let range = 7;
$$('[data-r]').forEach(b => b.addEventListener('click', () => { range = +b.dataset.r; $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b)); overview(); }));
function trend(cur, prev) {
  if (!prev) return '';
  const p = Math.round((cur - prev) / prev * 100), up = p >= 0;
  return `<span class="trend ${up ? 'up' : 'down'}" title="Compared with the ${range} days before"><svg class="ic" aria-hidden="true" style="transform:rotate(${up ? -90 : 90}deg)"><use href="#i-arrow"/></svg>${up ? '+' : ''}${p}% vs the ${range} days before</span>`;
}
function overview() {
  const c = counts(), reqs = store.get('pc-requests', []);
  const todayN = reqs.filter(x => x.status === 'confirmed' && new Date(x.when).toDateString() === nextBiz(1).toDateString()).length;
  $('#todayCards').innerHTML = [
    ['appts', 'cal', c.a, 'Requests to confirm', ''], ['refills', 'pill', c.r, 'Refills waiting', 'green'], ['chats', 'chat', c.c, 'Open chats', 'red'], ['route', 'truck', todayN, 'Booked for tomorrow', 'sand']
  ].map(t => `<button class="tcard" data-go="${t[0]}"><span class="ibox ${t[4]}">${ic(t[1])}</span><div><b>${t[2]}</b><span>${t[3]}</span></div></button>`).join('');
  $$('[data-go]').forEach(b => b.onclick = () => show(b.dataset.go));
  const full = series(), all = full.slice(0, -1), cur = all.slice(-range), prev = all.slice(-range * 2, -range);
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0);
  const t = full[full.length - 1];
  $('#todayLine').innerHTML = `${ic('clock')}<span><b>Today so far:</b> ${t.visitors} visitors, ${t.call} call taps, ${t.book} booking requests, ${t.chat} chats.</span>`;
  $('#kpis').innerHTML = [['users', 'Visitors', 'visitors'], ['home', 'Page views', 'views'], ['cal', 'Booking requests', 'book'], ['phone', 'Call taps', 'call']]
    .map(k => `<div class="kpi"><div class="lab">${ic(k[0])}${k[1]}</div><div class="val">${sum(cur, k[2]).toLocaleString()}</div>${trend(sum(cur, k[2]), sum(prev, k[2]))}</div>`).join('');
  const max = Math.max(...cur.map(x => x.visitors));
  $('#chart').innerHTML = cur.map((x, i) => `<div class="b${x.we ? ' we' : ''}" role="listitem" tabindex="0" data-i="${i}" style="height:${(x.visitors / max * 100).toFixed(1)}%" aria-label="${x.d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}: ${x.visitors} visitors"></div>`).join('');
  const lab = i => cur[i].d.toLocaleDateString('en-US', range === 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' });
  $('#xlab').innerHTML = range === 7 ? cur.map((_, i) => `<span>${lab(i)}</span>`).join('') : [0, 7, 14, 21, 29].map(i => `<span>${lab(i)}</span>`).join('');
  const tip = $('#tip'), ch = $('#chart');
  const tipOn = el => {
    const x = cur[+el.dataset.i]; $$('.b', ch).forEach(b => b.classList.toggle('on', b === el));
    tip.innerHTML = `<b>${x.visitors} visitors</b>${x.d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, ${x.views} page views`;
    tip.hidden = false; const r = el.getBoundingClientRect(), p = ch.parentElement.getBoundingClientRect();
    tip.style.left = Math.min(Math.max(r.left - p.left + r.width / 2, 80), p.width - 80) + 'px'; tip.style.top = (r.top - p.top - 6) + 'px';
  };
  ch.onmouseover = ch.onfocusin = e => { const b = e.target.closest('.b'); if (b) tipOn(b); };
  ch.onclick = e => { const b = e.target.closest('.b'); if (b) tipOn(b); };
  ch.onmouseleave = () => { tip.hidden = true; $$('.b', ch).forEach(b => b.classList.remove('on')); };
  const V = sum(cur, 'visitors');
  const bars = (el, rows, color) => { const m = Math.max(...rows.map(r => r[1])); $(el).innerHTML = rows.map(r => `<div class="r"><span>${r[0]}</span><b>${r[1].toLocaleString()}</b><div class="tr"><i style="width:${(r[1] / m * 100).toFixed(1)}%;${color ? 'background:' + color : ''}"></i></div></div>`).join(''); };
  bars('#sources', [['Google search', .44], ['Google Maps', .21], ['Typed in or bookmarked', .14], ['Facebook', .1], ['Nextdoor', .06], ['Feed store flyer QR', .05]].map(s => [s[0], Math.round(V * s[1])]));
  const pv = sum(cur, 'views');
  bars('#pages', [['Home', .29], ['Book a visit', .17], ['Farm calls', .13], ['Emergency', .11], ['Services', .1], ['Pharmacy', .08], ['New clients', .07], ['Our team', .05]].map(s => [s[0], Math.round(pv * s[1])]), '#1f8a55');
  const dev = [['Phone', 71, '#3053c2'], ['Computer', 23, '#10302f'], ['Tablet', 6, '#f0b23a']];
  let off = 0; const C = 2 * Math.PI * 40;
  $('#devices').innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="71% phone, 23% computer, 6% tablet"><circle cx="50" cy="50" r="40" fill="none" stroke="#eef1ea" stroke-width="16"/>${dev.map(d => { const s = `<circle cx="50" cy="50" r="40" fill="none" stroke="${d[2]}" stroke-width="16" stroke-dasharray="${(d[1] / 100 * C).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off / 100 * C).toFixed(2)}" transform="rotate(-90 50 50)"/>`; off += d[1]; return s; }).join('')}<text x="50" y="54" text-anchor="middle" font-size="15" font-weight="700" fill="#10302f" font-family="Zilla Slab">71%</text></svg><ul>${dev.map(d => `<li><i style="background:${d[2]}"></i>${d[0]}<b style="margin-left:auto;padding-left:10px">${d[1]}%</b></li>`).join('')}</ul>`;
  $('#acts').innerHTML = [['phone', 'Tapped to call', 'call', ''], ['map', 'Got directions', 'dirs', 'sand'], ['cal', 'Sent a booking request', 'book', ''], ['pill', 'Asked for a refill', 'refill', 'green'], ['chat', 'Started a chat', 'chat', ''], ['siren', 'Chats flagged as emergencies', 'er', 'red'], ['clip', 'Sent new client forms', 'forms', 'sand']]
    .map(a => `<div class="r"><span class="ibox ${a[3]}">${ic(a[0])}</span>${a[1]}<b>${sum(cur, a[2])}</b></div>`).join('');
  const B = sum(cur, 'book');
  bars('#kinds', [['Dogs', .41], ['Cats', .19], ['Horses', .21], ['Cattle', .13], ['Goats and sheep', .06]].map(s => [s[0], Math.max(1, Math.round(B * s[1]))]), '#f0b23a');
}

/* ---------------- appointments + refills ---------------- */
const CFG = {
  ap: { key: 'pc-requests', list: '#apList', det: '#apDetail', fil: '#apFilters', states: [['new', 'New'], ['confirmed', 'Confirmed'], ['moved', 'New time offered'], ['declined', 'Declined'], ['all', 'All']] },
  rx: { key: 'pc-refills', list: '#rxList', det: '#rxDetail', fil: '#rxFilters', states: [['new', 'New'], ['ready', 'Ready'], ['exam', 'Needs exam'], ['call', 'Call client'], ['all', 'All']] }
};
const LABEL = { new: 'New', confirmed: 'Confirmed', moved: 'New time offered', declined: 'Declined', ready: 'Ready for pickup', exam: 'Needs exam', call: 'Call client' };
const state = { ap: { f: 'new', sel: null, q: '' }, rx: { f: 'new', sel: null, q: '' } };
function list(kind) {
  const c = CFG[kind], s = state[kind], all = store.get(c.key, []);
  $(c.fil).innerHTML = c.states.map(f => `<button class="chipf" data-f="${f[0]}" aria-pressed="${s.f === f[0]}">${f[1]} <em>${f[0] === 'all' ? all.length : all.filter(x => x.status === f[0]).length}</em></button>`).join('') + `<input class="inp" type="search" placeholder="Search name or pet" aria-label="Search" value="${esc(s.q)}" id="${kind}Q">`;
  $$('.chipf', $(c.fil)).forEach(b => b.onclick = () => { s.f = b.dataset.f; s.sel = null; list(kind); });
  const qi = $('#' + kind + 'Q'); qi.oninput = () => { s.q = qi.value; draw(); };
  function draw() {
    const rows = all.filter(x => (s.f === 'all' || x.status === s.f) && (!s.q || (x.owner + ' ' + x.pet + ' ' + x.ref).toLowerCase().includes(s.q.toLowerCase())));
    $(c.list).innerHTML = rows.length ? rows.map(x => kind === 'ap' ? `
      <button class="rowc" data-ref="${x.ref}" aria-pressed="${s.sel === x.ref}"><span class="sp ${LARGE.includes(x.species) ? 'lg' : ''}">${ic(spIcon(x.species))}</span>
      <div><b>${esc(x.pet)}${x.count > 1 ? `, ${x.count} head` : ''}</b> <span class="small">${esc(x.species)}</span>${x.demo ? '' : ' <span class="pill you">From the website</span>'}
      <div class="meta"><span>${ic('clip')}${esc(x.reason)}</span><span>${ic('cal')}${fdate(x.when)}${x.time ? ', ' + esc(x.time) : ''}</span><span>${ic(x.where === 'Farm call' ? 'truck' : x.where.includes('barn') ? 'barn' : 'home')}${esc(x.where)}</span></div></div>
      <span class="pill ${x.status}">${LABEL[x.status]}</span></button>` : `
      <button class="rowc" data-ref="${x.ref}" aria-pressed="${s.sel === x.ref}"><span class="sp ${LARGE.includes(x.species) ? 'lg' : ''}">${ic('pill')}</span>
      <div><b>${esc(x.med)}</b>${x.demo ? '' : ' <span class="pill you">From the website</span>'}<div class="meta"><span>${ic(spIcon(x.species))}${esc(x.pet)}, ${esc(x.species)}</span><span>${ic(x.how === 'Ship' ? 'truck' : 'home')}${x.how === 'Ship' ? 'Ship home' : 'Pickup'}</span><span>${ic('clock')}${ago(x.created)}</span></div></div>
      <span class="pill ${x.status}">${LABEL[x.status]}</span></button>`).join('') : `<div class="panel" style="text-align:center;color:var(--mute)">Nothing here. Nice work.</div>`;
    $$('.rowc', $(c.list)).forEach(b => b.onclick = () => { s.sel = b.dataset.ref; $$('.rowc', $(c.list)).forEach(x => x.setAttribute('aria-pressed', x === b)); detail(kind); if (innerWidth < 1200) $(c.det).scrollIntoView({ behavior: 'smooth' }); });
    if (!s.sel && rows[0] && innerWidth >= 1200) { s.sel = rows[0].ref; $(c.list).firstElementChild.setAttribute('aria-pressed', 'true'); }
    detail(kind);
  }
  draw();
}
function detail(kind) {
  const c = CFG[kind], s = state[kind], all = store.get(c.key, []), x = all.find(r => r.ref === s.sel), el = $(c.det);
  if (!x) { el.innerHTML = `<div class="empty">${ic(kind === 'ap' ? 'cal' : 'pill')}Pick a request to see the details.</div>`; return; }
  const save = (st, msg) => { x.status = st; store.set(c.key, all); toast(msg); counts(); list(kind); };
  if (kind === 'ap') {
    el.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2>${esc(x.pet)}</h2><span class="pill ${x.status}">${LABEL[x.status]}</span></div><p class="small">${x.ref}, sent ${ago(x.created)}</p>
    <dl><dt>Patient</dt><dd>${esc(x.species)}${x.count > 1 ? `, ${x.count} head` : ''}</dd><dt>Reason</dt><dd>${esc(x.reason)}</dd><dt>When</dt><dd>${fdate(x.when)}${x.time ? ', ' + esc(x.time) : ''}</dd><dt>Doctor</dt><dd>${esc(x.doc)}</dd><dt>Where</dt><dd>${esc(x.where)}${x.addr ? `<br><span class="small">${esc(x.addr)}</span>` : ''}</dd><dt>Client</dt><dd>${esc(x.owner)}<br><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a>${x.email ? '<br>' + esc(x.email) : ''}</dd><dt>Status</dt><dd>${esc(x.returning)}</dd>${x.notes ? `<dt>Notes</dt><dd>${esc(x.notes)}</dd>` : ''}</dl>
    <div class="btns"><button class="btn" data-a="confirmed">${ic('check')}Confirm and text client</button>
    <div style="display:flex;gap:8px"><select class="inp" id="newTime" aria-label="Offer a new time" style="flex:1">${[1, 2, 3, 4].map(n => `<option>${fdate(nextBiz(n).toISOString())}, ${['9:00 am', '1:30 pm', '10:30 am', '3:00 pm'][n - 1]}</option>`).join('')}</select><button class="btn ghost" data-a="moved">Offer</button></div>
    <button class="btn ghost" data-a="declined" style="color:var(--red-d)">${ic('x')}Decline</button></div>`;
    $$('[data-a]', el).forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'moved') { x.time = $('#newTime').value.split(', ').pop(); }
      save(a, a === 'confirmed' ? `Confirmed. Text sent to ${x.owner.split(' ')[0]}.` : a === 'moved' ? `New time offered to ${x.owner.split(' ')[0]} by text.` : 'Declined. The client gets a call from us.');
    });
  } else {
    el.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2>${esc(x.med)}</h2><span class="pill ${x.status}">${LABEL[x.status]}</span></div><p class="small">${x.ref}, sent ${ago(x.created)}</p>
    <dl><dt>Patient</dt><dd>${esc(x.pet)}, ${esc(x.species)}</dd><dt>Quantity</dt><dd>${esc(x.qty)}</dd><dt>Delivery</dt><dd>${x.how === 'Ship' ? 'Ship through online pharmacy' : 'Pickup at the front desk'}</dd><dt>Client</dt><dd>${esc(x.owner)}<br><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a></dd>${x.note ? `<dt>Notes</dt><dd>${esc(x.note)}</dd>` : ''}<dt>Last exam</dt><dd>${x.demo && x.status === 'exam' ? 'Over 12 months ago' : 'Within 12 months'}</dd></dl>
    <div class="btns"><button class="btn" data-a="ready">${ic('check')}Approve, ${x.how === 'Ship' ? 'send to pharmacy' : 'ready for pickup'}</button><button class="btn ghost" data-a="exam">${ic('steth')}Needs an exam first</button><button class="btn ghost" data-a="call">${ic('phone')}Call the client</button></div>`;
    $$('[data-a]', el).forEach(b => b.onclick = () => save(b.dataset.a, { ready: 'Approved. Client gets a text.', exam: 'Marked. Front desk will call to book an exam.', call: 'Added to the call list.' }[b.dataset.a]));
  }
}

/* ---------------- chat inbox ---------------- */
let chSel = null;
const PAGES = { index: 'Home', services: 'Services', 'farm-calls': 'Farm calls', book: 'Book a visit', pharmacy: 'Pharmacy', 'new-clients': 'New clients', team: 'Our team', emergency: 'Emergency' };
function inbox() {
  const all = store.get('pc-chats', []).sort((a, b) => (b.status === 'open') - (a.status === 'open') || (b.updated || b.started) - (a.updated || a.started));
  if (!chSel && all[0]) chSel = all[0].id;
  $('#chList').innerHTML = all.length ? all.map(c => { const last = [...c.msgs].reverse().find(m => m.from !== 'sys') || {}; const er = c.msgs.some(m => /emergency/i.test(m.text) && m.from === 'bot'); return `<button class="it" data-id="${c.id}" aria-pressed="${c.id === chSel}"><div class="top"><span>${ago(c.updated || c.started)}</span><span class="pill ${er ? 'declined' : c.status}">${er ? 'Emergency flag' : c.status === 'open' ? 'Open' : 'Resolved'}</span></div><b>Visitor on ${PAGES[c.page] || c.page}${c.demo ? '' : ' (you)'}</b><p>${esc(last.text || '')}</p></button>`; }).join('') : '<p class="small" style="padding:18px">No chats yet. Open the chat on the website and say hi.</p>';
  $$('.it', $('#chList')).forEach(b => b.onclick = () => { chSel = b.dataset.id; inbox(); });
  const c = all.find(x => x.id === chSel);
  if (!c) { $('#chConv').innerHTML = `<div class="detail"><div class="empty">${ic('chat')}Pick a conversation.</div></div>`; return; }
  $('#chConv').innerHTML = `<header><b>Visitor on ${PAGES[c.page] || c.page}</b><span class="small">started ${ago(c.started)}</span><span style="margin-left:auto;display:flex;gap:8px"><button class="btn ghost sm" id="chRes">${c.status === 'open' ? ic('check') + 'Mark resolved' : 'Reopen'}</button></span></header>
    <div class="thread" id="thread">${c.msgs.map(m => m.from === 'sys' ? `<div class="sysmsg">${esc(m.text)}</div>` : `<div class="msg ${m.from === 'me' ? 'me' : m.from}"><span class="by">${m.from === 'me' ? 'Visitor' : m.from === 'staff' ? 'Kelsey' : 'Assistant'}, ${new Date(m.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>${esc(m.text)}</div>`).join('')}</div>
    <div class="canned">${['I can book that for you now. What day works?', 'Can I get a good phone number for you?', 'Please call (830) 555-0199 right away.', 'Thanks! You\'re all set.'].map(t => `<button type="button">${esc(t)}</button>`).join('')}</div>
    <form id="chForm"><input class="inp" id="chIn" placeholder="Reply as Kelsey" aria-label="Reply"><button class="btn sm">${ic('send')}Send</button></form>`;
  const th = $('#thread'); th.scrollTop = th.scrollHeight;
  $$('.canned button').forEach(b => b.onclick = () => { $('#chIn').value = b.textContent; $('#chIn').focus(); });
  $('#chRes').onclick = () => { const a = store.get('pc-chats', []); const x = a.find(y => y.id === c.id); x.status = x.status === 'open' ? 'resolved' : 'open'; store.set('pc-chats', a); counts(); inbox(); };
  $('#chForm').onsubmit = e => {
    e.preventDefault(); const v = $('#chIn').value.trim(); if (!v) return;
    const a = store.get('pc-chats', []); const x = a.find(y => y.id === c.id);
    if (!x.msgs.some(m => m.from === 'sys')) x.msgs.push({ from: 'sys', text: 'Kelsey joined the chat', t: Date.now() });
    x.msgs.push({ from: 'staff', text: v, t: Date.now(), admin: true }); x.updated = Date.now(); x.status = 'open';
    store.set('pc-chats', a); inbox(); toast(x.demo ? 'Reply sent' : 'Sent. It shows in your chat window on the website.');
  };
}
// refresh lists when the website (another tab) saves something
addEventListener('storage', e => { if (!/^pc-/.test(e.key) || $('#app').hidden) return; counts(); const v = location.hash.slice(1); if (v === 'chats') inbox(); else if (v === 'appts') list('ap'); else if (v === 'refills') list('rx'); else if (v === 'overview') overview(); });

/* ---------------- farm route ---------------- */
const ZONE = { 'Rio Seco': 2, 'Harper Mill': 2, 'Stonewall Gap': 2, 'Bluff Ridge': 3, 'Medina Flats': 3, 'Cedar Hollow': 1, 'Calloway': 4 };
function route() {
  const reqs = store.get('pc-requests', []).filter(x => x.status !== 'declined' && LARGE.includes(x.species));
  const days = []; for (let n = 1; days.length < 5; n++) { const d = nextBiz(n); if (d.getDay() !== 6) days.push(d); }
  const fixed = [[0, 'Cedar Hollow', 'Spring shots, 2 horses', 'Dr. Okafor', 1], [1, 'Medina Flats', 'Calf processing, 60 head', 'Dr. Castillo', 3], [3, 'Haul-in barn', 'Lameness workup', 'Dr. Okafor', 0], [4, 'Rio Seco', 'Goat herd fecals', 'Dr. Castillo', 2]];
  $('#week').innerHTML = days.map((d, i) => {
    const stops = fixed.filter(f => f[0] === i).map(f => ({ town: f[1], what: f[2], doc: f[3], z: f[4], pend: false }))
      .concat(reqs.filter(x => new Date(x.when).toDateString() === d.toDateString()).map(x => { const town = (x.addr || '').split(',')[0].trim() || (x.where.includes('barn') ? 'Haul-in barn' : 'Address on file'); return { town, what: `${x.reason}, ${x.pet}${x.count > 1 ? ' (' + x.count + ')' : ''}`, doc: x.doc.replace('First available', 'Unassigned').replace('Dr. Nia ', 'Dr. ').replace('Dr. Ray ', 'Dr. '), z: x.where.includes('barn') ? 0 : (ZONE[town] || 2), pend: x.status === 'new' }; }));
    const fees = stops.reduce((s, x) => s + ({ 0: 0, 1: 45, 2: 75, 3: 110, 4: 160 }[x.z]), 0);
    return `<div class="wday"><h3>${d.toLocaleDateString('en-US', { weekday: 'long' })} <small>${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></h3>${stops.length ? stops.map(s => `<div class="stop ${s.z ? 'z' + Math.min(s.z, 3) : 'zh'}"><b>${esc(s.town)}${s.pend ? ' <span class="pill new">Unconfirmed</span>' : ''}</b>${esc(s.what)}<br><span>${esc(s.doc)}, ${s.z ? 'zone ' + Math.min(s.z, 3) : 'no trip fee'}</span></div>`).join('') : '<p class="small">Open day. Good for haul-ins.</p>'}<div class="tot"><span>${stops.length} stop${stops.length === 1 ? '' : 's'}</span><span>$${fees} trip fees</span></div></div>`;
  }).join('');
}

/* ---------------- site controls ---------------- */
function controls() {
  const DEF = { banner: { on: false, msg: '', tone: 'info' }, npSmall: true, npLarge: true, onCall: 'Dr. Nia Okafor', chat: 'auto' };
  const S = Object.assign({}, DEF, store.get('pc-settings', {}));
  const put = () => store.set('pc-settings', S);
  $('#cBanner').checked = S.banner.on; $('#cMsg').value = S.banner.msg; $('#tn-' + (S.banner.tone === 'alert' ? 'a' : 'i')).checked = true;
  const pv = () => { $('#pvText').textContent = $('#cMsg').value || 'Your message shows here'; $('#pvBar').classList.toggle('alert', $('#tn-a').checked); $('#pvBar').style.opacity = $('#cBanner').checked ? 1 : .45; };
  pv(); ['#cMsg', '#cBanner', '#tn-a', '#tn-i'].forEach(s => $(s).oninput = $(s).onchange = pv);
  $('#saveBanner').onclick = () => { S.banner = { on: $('#cBanner').checked, msg: $('#cMsg').value.trim(), tone: $('#tn-a').checked ? 'alert' : 'info' }; if (S.banner.on && !S.banner.msg) { toast('Add a message first'); return; } put(); toast(S.banner.on ? 'Banner is live on the website' : 'Banner turned off'); };
  $('#cNpS').checked = S.npSmall; $('#cNpL').checked = S.npLarge;
  $('#cNpS').onchange = () => { S.npSmall = $('#cNpS').checked; put(); toast('New patient badge updated'); };
  $('#cNpL').onchange = () => { S.npLarge = $('#cNpL').checked; put(); toast('New patient badge updated'); };
  $('#cOnCall').value = S.onCall; $('#cOnCall').onchange = () => { S.onCall = $('#cOnCall').value; put(); toast(S.onCall + ' is on call tonight'); };
  $$('#cChat button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.c === S.chat); b.onclick = () => { S.chat = b.dataset.c; put(); $$('#cChat button').forEach(x => x.setAttribute('aria-pressed', x === b)); toast({ auto: 'Chat follows open hours', on: 'Chat is staffed now', off: 'Chat set to leave-a-message' }[S.chat]); }; });
  $('#reset').onclick = () => { if (!confirm('Clear all demo data in this browser?')) return; Object.keys(localStorage).filter(k => k.startsWith('pc-')).forEach(k => localStorage.removeItem(k)); toast('Demo reset'); seed(); counts(); controls(); };
}
})();
