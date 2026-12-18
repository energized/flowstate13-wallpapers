/* Pecan Creek Veterinary Hospital — concept site by Flowstate13 */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const SET_DEF = { banner: { on: false, msg: '', tone: 'info' }, npSmall: true, npLarge: true, onCall: 'Dr. Nia Okafor', chat: 'auto' };
const settings = Object.assign({}, SET_DEF, store.get('pc-settings', {}));
const PAGE = document.body.dataset.page;
const AFTER = '(830) 555-0199', AFTER_T = '+18305550199', PHONE = '(830) 555-0142';

/* ---------- light, private event counts (read by the admin demo) ---------- */
function track(kind, extra) {
  const day = new Date().toISOString().slice(0, 10);
  const ev = store.get('pc-events', {});
  const d = ev[day] || (ev[day] = { views: {}, acts: {}, dev: {} });
  if (kind === 'view') {
    d.views[extra] = (d.views[extra] || 0) + 1;
    const w = innerWidth, dv = w < 700 ? 'phone' : w < 1100 ? 'tablet' : 'computer';
    d.dev[dv] = (d.dev[dv] || 0) + 1;
  } else d.acts[kind] = (d.acts[kind] || 0) + 1;
  store.set('pc-events', ev);
}
if (!sessionStorage.getItem('pc-v-' + PAGE)) { try { sessionStorage.setItem('pc-v-' + PAGE, 1); } catch (e) {} track('view', PAGE); }
document.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track); });

/* ---------- toast ---------- */
let tT;
function toast(msg) { const t = $('#toast'); $('#toastMsg').textContent = msg; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 2600); }

/* ---------- menu ---------- */
const burger = $('#burger'), menu = $('#menu');
burger && burger.addEventListener('click', () => {
  const on = menu.classList.toggle('on');
  burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
  burger.innerHTML = ic(on ? 'x' : 'menu');
});

/* ---------- admin-controlled banner + new patient badges ---------- */
if (settings.banner && settings.banner.on && settings.banner.msg) {
  const b = $('#alertbar'); b.hidden = false; $('#alertText').textContent = settings.banner.msg;
  if (settings.banner.tone === 'alert') b.classList.add('alert');
}
$$('#npBadge,#npBadge2').forEach(el => {
  const open = settings.npSmall && settings.npLarge, none = !settings.npSmall && !settings.npLarge;
  el.querySelector('span').textContent = open ? 'Taking new patients' : none ? 'Waitlist for new patients' : settings.npSmall ? 'New dog and cat patients only' : 'New horse and livestock clients only';
  el.classList.toggle('no', !open);
});
const oc = $('#onCall'); if (oc) oc.textContent = settings.onCall;

/* ---------- open / closed, in Texas time ---------- */
function txNow() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
  const g = t => p.find(x => x.type === t).value;
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
  return { wd, m: (+g('hour') % 24) * 60 + +g('minute') };
}
const HOURS = { 0: null, 1: [450, 1080], 2: [450, 1080], 3: [450, 1080], 4: [450, 1080], 5: [450, 1080], 6: [480, 720] };
const fmt = m => { const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1; return h12 + (mm ? ':' + String(mm).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); };
function openState() {
  const { wd, m } = txNow(), h = HOURS[wd];
  if (h && m >= h[0] && m < h[1]) return { open: true, text: 'Open now, until ' + fmt(h[1]) };
  for (let i = 0; i < 8; i++) {
    const d = (wd + i) % 7, hh = HOURS[d];
    if (!hh) continue;
    if (i === 0 && m >= hh[0]) continue;
    const day = i === 0 ? 'today' : i === 1 ? 'tomorrow' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d];
    return { open: false, text: 'Closed, opens ' + day + ' at ' + fmt(hh[0]) };
  }
  return { open: false, text: 'Closed' };
}
function paintStatus() {
  const s = openState(), el = $('#openStatus');
  if (el) { el.classList.toggle('open', s.open); el.querySelector('span').textContent = s.text; }
  const hc = $('#hcState'); if (hc) { hc.textContent = s.open ? 'Open now' : 'Closed now'; hc.classList.toggle('open', s.open); }
  const wd = txNow().wd;
  $$('#hoursCard .row').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(wd))));
  return s;
}
paintStatus(); setInterval(paintStatus, 60000);

/* ---------- species switcher (home) ---------- */
const SP = {
  small: { img: 'hero', alt: 'The Pecan Creek hospital at sunset, a limestone building with a metal roof, live oaks and a horse trailer out front',
    acts: [['cal', 'Book a wellness or sick visit', 'Same-day spots held every morning', 'book.html?sp=Dog'], ['pill', 'Refill a prescription', 'Ready in one to two business days', 'pharmacy.html'], ['clip', 'New client forms', 'Five minutes, done before you arrive', 'new-clients.html#forms']] },
  equine: { img: 'equine', alt: 'An equine veterinarian walks beside a bay horse in a sunlit barn aisle',
    acts: [['truck', 'Request a barn call', 'Zone fees from $45', 'book.html?sp=Horse'], ['cert', 'Coggins and health papers', 'Same week for shows and sales', 'services.html#equine'], ['barn', 'Haul in to our stocks', 'No trip fee, weekday mornings', 'farm-calls.html']] },
  stock: { img: 'cattle', alt: 'A veterinarian with a clipboard beside a black Angus cow in a squeeze chute',
    acts: [['cal', 'Plan a herd work day', 'Preg checks, vaccines, processing', 'book.html?sp=Cattle'], ['dollar', 'Estimate a trip fee', 'Split it with a neighbor on herd days', 'farm-calls.html'], ['tag', 'Herd health plans', 'A written calendar for your year', 'services.html#stock']] }
};
const spActs = $('#spActs');
function setSpecies(k, first) {
  const s = SP[k]; if (!s || !spActs) return;
  spActs.innerHTML = s.acts.map(a => `<a class="sp-act" href="${a[3]}"><span class="bub">${ic(a[0])}</span><span><b>${a[1]}</b><span>${a[2]}</span></span><svg class="ic go" aria-hidden="true"><use href="#i-chev"/></svg></a>`).join('');
  const im = $('#heroImg');
  if (!first && im && !im.src.includes('/' + s.img + '-')) {
    im.classList.add('fade');
    const n = new Image(); n.src = `img/${s.img}-1600.webp`;
    n.onload = () => { im.srcset = `img/${s.img}-900.webp 900w, img/${s.img}-1600.webp 1600w`; im.src = n.src; im.alt = s.alt; requestAnimationFrame(() => im.classList.remove('fade')); };
  }
  store.set('pc-species', k);
}
if (spActs) {
  const saved = store.get('pc-species', 'small');
  const r = $('#sp-' + saved); if (r) r.checked = true;
  setSpecies(saved, true);
  $$('input[name=sp]').forEach(r => r.addEventListener('change', () => setSpecies(r.value)));
}

/* ---------- tabs (services) ---------- */
const tabs = $$('[role=tab]');
function selTab(t, focus) {
  tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  if (focus) t.focus();
}
if (tabs.length) {
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { selTab(t); history.replaceState(null, '', '#' + t.getAttribute('aria-controls')); });
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); selTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true); }
    });
  });
  const h = location.hash.slice(1), map = { small: 'small', equine: 'equine', stock: 'stock', fees: 'fees' };
  const pre = map[h] || { small: 'small', equine: 'equine', stock: 'stock' }[store.get('pc-species', '')];
  if (pre) selTab($('#t-' + pre));
}

/* ---------- farm call map + estimator ---------- */
const TOWNS = [['Pecan Creek', 0, 0], ['Cedar Hollow', 7, 300], ['Rio Seco', 13, 120], ['Stonewall Gap', 18, 35], ['Harper Mill', 24, 215], ['Bluff Ridge', 31, 160], ['Medina Flats', 37, 260], ['Calloway', 46, 340]];
const zoneOf = mi => mi <= 10 ? 1 : mi <= 25 ? 2 : mi <= 40 ? 3 : 4;
const TRIP = { 1: 45, 2: 75, 3: 110, 4: 160 };
const EXAM = { horse: 65, cattle: 9, small: 22 };
const calc = $('#calc');
if (calc) {
  const sel = $('#town'), g = $('#towns');
  sel.innerHTML = TOWNS.map((t, i) => `<option value="${i}">${t[0]}${t[1] ? ', ' + t[1] + ' miles' : ', at the hospital'}</option>`).join('');
  sel.value = 2;
  const R = mi => Math.min(mi, 48) * 4.45;
  g.innerHTML = TOWNS.slice(1).map((t, j) => {
    const i = j + 1, a = (t[2] - 90) * Math.PI / 180, r = R(t[1]), x = 280 + r * Math.cos(a), y = 260 + r * Math.sin(a);
    const anchor = Math.cos(a) > .3 ? 'start' : Math.cos(a) < -.3 ? 'end' : 'middle', dx = anchor === 'start' ? 12 : anchor === 'end' ? -12 : 0, dy = anchor === 'middle' ? (Math.sin(a) > 0 ? 24 : -14) : 5;
    return `<g class="town" data-i="${i}" tabindex="0" role="button" aria-label="${t[0]}, ${t[1]} miles"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="${t[1] > 40 ? '#fff' : '#10302f'}" stroke="#10302f" stroke-width="2"/><text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}" font-size="14" fill="#10302f" font-family="Atkinson Hyperlegible">${t[0]}</text></g>`;
  }).join('');
  let heads = 1;
  const out = () => {
    const t = TOWNS[+sel.value], z = zoneOf(t[1]), kind = $('input[name=kind]:checked').value;
    $$('.town', g).forEach(n => n.classList.toggle('sel', +n.dataset.i === +sel.value));
    const after = $('#after').checked, share = $('#share').checked;
    let trip = t[1] === 0 ? 0 : TRIP[z]; if (share && trip) trip = Math.round(trip / 2);
    const exam = EXAM[kind] * heads, em = after ? 150 : 0;
    const lines = [[t[1] === 0 ? 'Haul in, no trip fee' : `Zone ${z > 3 ? '3+' : z} trip fee${share ? ', split' : ''}`, trip], [`${kind === 'horse' ? 'Exam' : 'Per-head exam'} x ${heads}`, exam]];
    if (em) lines.push(['After-hours fee', em]);
    $('#tot').textContent = '$' + (trip + exam + em).toLocaleString();
    $('#lines').innerHTML = lines.map(l => `<div><span>${l[0]}</span><span>$${l[1].toLocaleString()}</span></div>`).join('') + (z === 4 ? '<div><span>Past 40 miles, by arrangement</span><span></span></div>' : '');
  };
  g.addEventListener('click', e => { const n = e.target.closest('.town'); if (n) { sel.value = n.dataset.i; out(); } });
  g.addEventListener('keydown', e => { const n = e.target.closest('.town'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel.value = n.dataset.i; out(); } });
  $('#hMinus').onclick = () => { heads = Math.max(1, heads - (heads > 10 ? 5 : 1)); $('#heads').textContent = heads; out(); };
  $('#hPlus').onclick = () => { heads = Math.min(500, heads + (heads >= 10 ? 5 : 1)); $('#heads').textContent = heads; out(); };
  calc.addEventListener('change', out); out();
}

/* ---------- booking wizard ---------- */
const DOCS = [
  { n: 'Dr. Lena Whitfield', img: 'dr-whitfield', sp: ['Dog', 'Cat'] },
  { n: 'Dr. Priya Shah', img: '', sp: ['Dog', 'Cat'] },
  { n: 'Dr. Nia Okafor', img: 'dr-okafor', sp: ['Horse'] },
  { n: 'Dr. Ray Castillo', img: 'dr-castillo', sp: ['Cattle', 'Goat or sheep', 'Horse'] }
];
const REASONS = {
  small: [['steth', 'Wellness exam and vaccines'], ['flask', 'Something seems wrong'], ['tooth', 'Dental cleaning'], ['scalpel', 'Spay, neuter or surgery consult'], ['heart', 'Recheck or follow-up'], ['siren', 'Emergency', 1]],
  Horse: [['steth', 'Spring or fall wellness'], ['cert', 'Coggins or health certificate'], ['tooth', 'Dental float'], ['horseshoe', 'Lameness exam'], ['clip', 'Prepurchase exam'], ['baby', 'Breeding or pregnancy check'], ['siren', 'Colic or emergency', 1]],
  stock: [['cal', 'Herd work day'], ['wave', 'Pregnancy checks'], ['dna', 'Bull breeding soundness'], ['cert', 'Health papers'], ['flask', 'Sick animal'], ['siren', 'Calving trouble or emergency', 1]]
};
const book = $('#book');
if (book) {
  const B = { step: 0, species: '', reason: '', where: '', doc: '', day: '', time: '' };
  const steps = $$('.wstep', book), next = $('#bNext'), back = $('#bBack');
  const q = new URLSearchParams(location.search);
  const grp = s => ['Dog', 'Cat'].includes(s) ? 'small' : s === 'Horse' ? 'Horse' : 'stock';
  const choice = (name, val, icon, label, extra = '', cls = '') => `<div class="choice ${cls}"><input type="radio" name="${name}" id="${name}-${val.replace(/\W/g, '')}" value="${val}"><label for="${name}-${val.replace(/\W/g, '')}">${icon ? ic(icon) : ''}<span>${label}${extra ? `<small>${extra}</small>` : ''}</span></label></div>`;

  function buildReasons() {
    $('#bReasons').innerHTML = REASONS[grp(B.species)].map(r => choice('reason', r[1], r[0], r[1], '', r[2] ? 'er' : '')).join('');
    B.reason = '';
  }
  function buildWhere() {
    const g = grp(B.species), opts = g === 'small'
      ? [['home', 'At the clinic', 'Exam rooms in Pecan Creek'], ['truck', 'House call', 'For pets who hate the car, $85 trip']]
      : [['truck', 'Farm call', 'We come to you, fee by zone'], ['barn', 'Haul in to our barn', 'No trip fee, weekday mornings']];
    $('#bWhere').innerHTML = opts.map(o => choice('where', o[1], o[0], o[1], o[2])).join('');
    B.where = '';
    if (q.get('type') === 'farm' && g !== 'small') { const r = $('#bWhere input'); r.checked = true; B.where = r.value; $('#addrField').hidden = false; }
  }
  function buildDocs() {
    const list = DOCS.filter(d => d.sp.includes(B.species));
    $('#bDocs').innerHTML = choice('doc', 'First available', 'clock', 'First available', 'Soonest time') + list.map(d => `<div class="choice"><input type="radio" name="doc" id="doc-${d.n.replace(/\W/g, '')}" value="${d.n}"><label for="doc-${d.n.replace(/\W/g, '')}">${d.img ? `<img src="img/${d.img}-600.webp" alt="">` : '<span class="av" style="background:#3053c2;width:44px;height:44px">PS</span>'}<span>${d.n}</span></label></div>`).join('');
    $('#bDocs input').checked = true; B.doc = 'First available';
  }
  // two weeks of days, closed Sundays
  const days = []; const d0 = new Date(); d0.setHours(12);
  for (let i = 1; days.length < 12; i++) { const d = new Date(d0); d.setDate(d.getDate() + i); if (d.getDay() !== 0) days.push(d); }
  function seed(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function buildDays() {
    $('#bDays').innerHTML = days.map((d, i) => `<button type="button" class="day" data-i="${i}" aria-pressed="false"><span>${d.toLocaleDateString('en-US', { weekday: 'short' })}</span><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-US', { month: 'short' })}</span></button>`).join('');
    B.day = ''; B.time = ''; $('#bSlots').innerHTML = '<p class="small">Pick a day to see times.</p>';
  }
  function buildSlots(i) {
    const d = days[i], sat = d.getDay() === 6, farm = B.where === 'Farm call';
    const times = farm ? ['Morning, 8 to 11', 'Midday, 11 to 2', 'Afternoon, 2 to 5'] : (sat ? ['8:00', '8:30', '9:00', '9:30', '10:00', '10:30', '11:00', '11:30'] : ['7:30', '8:00', '8:30', '9:00', '10:00', '10:30', '11:00', '1:00', '1:30', '2:00', '3:00', '3:30', '4:00', '4:30', '5:00', '5:30']);
    const r = seed(d.toDateString() + B.doc);
    $('#bSlots').innerHTML = times.map(t => `<button type="button" class="slot" aria-pressed="false" ${r() < .32 ? 'disabled' : ''}>${t}${farm ? '' : (+t.split(':')[0] >= 7 && +t.split(':')[0] < 12 ? ' am' : ' pm')}</button>`).join('');
    if (farm) $('#bSlots').style.gridTemplateColumns = 'repeat(auto-fill,minmax(180px,1fr))'; else $('#bSlots').style.gridTemplateColumns = '';
  }
  function summary() {
    const rows = [['Patient', B.species ? `${$('#petName').value || 'Your ' + B.species.toLowerCase()}${+$('#count').value > 1 ? ', ' + $('#count').value + ' head' : ''}` : 'Not chosen yet']];
    if (B.reason) rows.push(['Reason', B.reason]);
    if (B.where) rows.push(['Where', B.where]);
    if (B.doc && B.step >= 3) rows.push(['Doctor', B.doc]);
    if (B.day !== '') rows.push(['When', days[B.day].toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + (B.time ? ', ' + B.time : '')]);
    $('#sumList').innerHTML = rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
  }
  function valid() {
    return [!!B.species, !!B.reason && !/Emergency|emergency/.test(B.reason), !!B.where && (B.where !== 'Farm call' || true), B.day !== '' && !!B.time, true][B.step];
  }
  function go(n) {
    B.step = n;
    steps.forEach(s => s.hidden = +s.dataset.step !== n);
    $$('#stepper li').forEach((l, i) => { l.className = i < n ? 'done' : i === n ? 'on' : ''; });
    back.hidden = n === 0 || n === 5; $('#wnav').hidden = n === 5;
    next.innerHTML = n === 4 ? `${ic('send')}Send request` : `Continue ${ic('arrow')}`;
    next.disabled = !valid(); summary();
    if (n > 0) book.closest('.wizard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  book.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'species') { B.species = t.value; buildReasons(); buildWhere(); }
    if (t.name === 'reason') { B.reason = t.value; $('#erNote').hidden = !/mergency/.test(t.value); }
    if (t.name === 'where') { B.where = t.value; $('#addrField').hidden = t.value !== 'Farm call' && t.value !== 'House call'; }
    if (t.name === 'doc') { B.doc = t.value; if (B.day !== '') { buildSlots(B.day); B.time = ''; } }
    next.disabled = !valid(); summary();
  });
  book.addEventListener('input', summary);
  $('#bDays').addEventListener('click', e => {
    const b = e.target.closest('.day'); if (!b) return;
    $$('.day', $('#bDays')).forEach(x => x.setAttribute('aria-pressed', x === b)); B.day = +b.dataset.i; B.time = ''; buildSlots(B.day); next.disabled = !valid(); summary();
  });
  $('#bSlots').addEventListener('click', e => {
    const b = e.target.closest('.slot'); if (!b || b.disabled) return;
    $$('.slot', $('#bSlots')).forEach(x => x.setAttribute('aria-pressed', x === b)); B.time = b.textContent; next.disabled = !valid(); summary();
  });
  back.onclick = () => go(B.step - 1);
  next.onclick = () => {
    if (B.step === 2) { buildDocs(); buildDays(); }
    if (B.step < 4) return go(B.step + 1);
    const name = $('#oName').value.trim(), phone = $('#oPhone').value.trim();
    if (!name || !phone) { $('#formErr').hidden = false; return; }
    const reqs = store.get('pc-requests', []);
    const ref = 'PC-' + (4100 + reqs.length + Math.floor(Math.random() * 40));
    reqs.unshift({ ref, created: Date.now(), status: 'new', species: B.species, pet: $('#petName').value || B.species, count: +$('#count').value || 1, returning: $('input[name=returning]:checked').value, reason: B.reason, where: B.where, addr: $('#addr').value, doc: B.doc, when: days[B.day].toISOString(), time: B.time, owner: name, phone, email: $('#oEmail').value, notes: $('#oNotes').value, demo: false });
    store.set('pc-requests', reqs); track('book');
    $('#refNo').textContent = ref;
    $('#confText').textContent = `${days[B.day].toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${B.time}. We'll text ${phone} within the hour to confirm.`;
    $('#formsLink').hidden = $('input[name=returning]:checked').value !== 'New client';
    go(5);
  };
  // preselect from query
  const pre = q.get('sp'); if (pre) { const r = $$('input[name=species]').find(x => x.value === pre); if (r) { r.checked = true; B.species = pre; buildReasons(); buildWhere(); } }
  else { const s = store.get('pc-species', ''); const m = { equine: 'Horse', stock: 'Cattle' }[s]; if (m && q.get('type') === 'farm') { const r = $$('input[name=species]').find(x => x.value === m); r.checked = true; B.species = m; buildReasons(); buildWhere(); } }
  go(0);
}

/* ---------- refill ---------- */
const rx = $('#refill');
if (rx) {
  rx.addEventListener('submit', e => {
    e.preventDefault();
    const need = ['#rxPet', '#rxMed', '#rxName', '#rxPhone'].map(s => $(s).value.trim());
    if (need.some(v => !v)) { $('#rxErr').hidden = false; return; }
    const list = store.get('pc-refills', []);
    const ref = 'RX-' + (2200 + list.length + Math.floor(Math.random() * 30));
    list.unshift({ ref, created: Date.now(), status: 'new', pet: need[0], species: $('#rxSpecies').value, med: need[1], qty: $('#rxQty').value, how: $('input[name=rxHow]:checked').value, owner: need[2], phone: need[3], note: $('#rxNote').value });
    store.set('pc-refills', list); track('refill');
    $('#rxRef').textContent = ref; $('#rxForm').hidden = true; $('#rxDone').hidden = false; $('#rxErr').hidden = true;
  });
  $('#rxAgain').onclick = () => { rx.reset(); $('#rxForm').hidden = false; $('#rxDone').hidden = true; };
}

/* ---------- new client wizard ---------- */
const nc = $('#ncForm');
if (nc) {
  let s = 0; const st = $$('[data-nc]', nc);
  const go = n => { s = n; st.forEach(x => x.hidden = +x.dataset.nc !== n); $$('#ncStepper li').forEach((l, i) => l.className = i < n ? 'done' : i === n ? 'on' : ''); $('#ncBack').hidden = n === 0; $('#ncNext').innerHTML = n === 3 ? `${ic('send')}Submit forms` : `Continue ${ic('arrow')}`; };
  $('#ncBack').onclick = () => go(s - 1);
  $('#ncNext').onclick = () => { if (s < 3) { go(s + 1); nc.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else { track('forms'); $('#ncBody').hidden = true; $('#ncDone').hidden = false; } };
}
$$('.fake-dl').forEach(b => b.addEventListener('click', () => toast(b.dataset.f + ': downloads are off on this concept site')));

/* ================= simulated live chat ================= */
const fab = $('#chatFab'), chat = $('#chat'), log = $('#chatLog');
if (!fab) return;
const staffOnline = () => settings.chat === 'on' || (settings.chat === 'auto' && openState().open);
function paintPresence() {
  const on = staffOnline();
  $('#fabDot').classList.toggle('off', !on); $('#chatDot').classList.toggle('off', !on);
  $('#chatState').textContent = on ? 'Kelsey and Javier are online' : 'After hours. Leave a message and we reply at 7:30';
}
paintPresence();
let cid = sessionStorage.getItem('pc-chat-id');
const chats = () => store.get('pc-chats', []);
const saveMsg = (from, text) => {
  const all = chats(); let c = all.find(x => x.id === cid);
  if (!c) { cid = 'c' + Date.now().toString(36); try { sessionStorage.setItem('pc-chat-id', cid); } catch (e) {} c = { id: cid, started: Date.now(), page: PAGE, status: 'open', msgs: [], seen: 0 }; all.unshift(c); track('chat'); }
  c.msgs.push({ from, text, t: Date.now() }); c.updated = Date.now(); store.set('pc-chats', all);
};
function bubble(from, html, by) {
  const m = document.createElement('div');
  m.className = 'msg ' + from;
  m.innerHTML = (by ? `<span class="by">${by}</span>` : '') + html;
  log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
}
function quick(opts) {
  const w = document.createElement('div'); w.className = 'qr';
  w.innerHTML = opts.map(o => `<button type="button">${o}</button>`).join('');
  w.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; w.remove(); userSays(b.textContent); });
  log.appendChild(w); log.scrollTop = log.scrollHeight;
}
function typing(ms) {
  return new Promise(res => { const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(t); log.scrollTop = log.scrollHeight; setTimeout(() => { t.remove(); res(); }, ms); });
}
let humanMode = false;
async function bot(text, opts, who = 'bot', by) {
  await typing(Math.min(1800, 500 + text.length * 12));
  bubble(who, text, by || (who === 'staff' ? 'Kelsey, client care' : 'Pecan Creek assistant'));
  saveMsg(who, text.replace(/<[^>]+>/g, ''));
  if (opts) quick(opts);
}
const MAIN = ['Book a visit', 'Refill a prescription', 'Farm call fees', 'Is this an emergency?', 'Hours and directions', 'Talk to a person'];
const ER_RX = /(bleed|breath|choke|chok|colic|seiz|poison|ate |hit by|calving|kidding|foaling|bloat|collapse|not moving|emergency|vomit.*blood|can't stand|cant stand|down cow|straining)/i;
async function answer(t) {
  const s = t.toLowerCase();
  if (ER_RX.test(s) && !/is this an emergency\?/i.test(t)) {
    await typing(500);
    const m = bubble('erm', `<b>This could be an emergency.</b> Please call now so a person can help: <a href="tel:${AFTER_T}">${AFTER}</a>. Dogs and cats after hours go to Hill Country Pet ER.`, 'Pecan Creek assistant');
    saveMsg('bot', 'Flagged as possible emergency, told to call ' + AFTER);
    track('chat_er'); return quick(['Emergency page', 'Talk to a person']);
  }
  if (humanMode) return staffReply(s);
  if (/book|appoint|schedul|visit/.test(s)) return bot(`You can book online in about two minutes, and we text to confirm. <a href="book.html">Open booking</a>`, ['Farm call fees', 'Talk to a person']);
  if (/refill|prescri|med|pharm/.test(s)) return bot(`Refills are ready in one to two business days. <a href="pharmacy.html">Request a refill</a>. Controlled meds like gabapentin need a phone call.`, ['Hours and directions', 'Talk to a person']);
  if (/farm|trip|zone|fee|cost|price|how much/.test(s)) return bot(`Trip fees are $45, $75 or $110 depending on your zone. Haul in to our barn and there's no trip fee. <a href="farm-calls.html">Estimate yours</a>`, ['Book a visit', 'Talk to a person']);
  if (/is this an emergency|emergency page/.test(s)) { if (/page/.test(s)) { location.href = 'emergency.html'; return; } return bot(`If they're struggling to breathe, bleeding, in pain, colicking or straining to give birth, call <a href="tel:${AFTER_T}">${AFTER}</a> now. Here's the <a href="emergency.html">full list of signs</a>.`, ['Talk to a person', 'Hours and directions']); }
  if (/hour|open|close|direction|where|address|located/.test(s)) { const st = openState(); return bot(`${st.text}. We're at 1840 Ranch Road 3412 in Pecan Creek. Weekdays 7:30 to 6, Saturday 8 to noon.`, ['Book a visit', 'Talk to a person']); }
  if (/new (client|patient)|first visit|form/.test(s)) return bot(`Welcome! New client forms take five minutes and you can do them online. <a href="new-clients.html#forms">Fill them out</a>`, MAIN.slice(0, 3));
  if (/carecredit|scratch|insur|pay|plan/.test(s)) return bot(`We take cash, cards, CareCredit and Scratchpay, and we'll fill out pet insurance claims for you. Wellness plans start at $32 a month. <a href="new-clients.html#pay">Payment options</a>`, ['Talk to a person']);
  if (/person|human|someone|staff|talk|real/.test(s)) return goHuman();
  if (/thank|thx|ok|great|perfect/.test(s)) return bot(`Anytime. Give your animals a scratch from us.`);
  return bot(`I can help with booking, refills, farm call fees, hours and emergencies. For anything else, a person can jump in.`, MAIN);
}
async function goHuman() {
  humanMode = true;
  if (!staffOnline()) {
    return bot(`Our team is out right now. Leave your name, number and what's going on, and Kelsey will text you when we open at 7:30. For emergencies call <a href="tel:${AFTER_T}">${AFTER}</a>.`);
  }
  const s = document.createElement('div'); s.className = 'sysmsg'; s.innerHTML = `${ic('users')}Connecting you to client care`; log.appendChild(s);
  await typing(1600);
  const j = document.createElement('div'); j.className = 'sysmsg'; j.textContent = 'Kelsey joined the chat'; log.appendChild(j);
  saveMsg('sys', 'Kelsey joined the chat');
  $('#chatWho').textContent = 'Kelsey, client care';
  await bot(`Hi, this is Kelsey at the front desk. What can I help you with?`, null, 'staff');
}
const STAFF = [
  [/price|cost|how much|estimate/, `Happy to get you a number. For most exams it's $68 for dogs and cats or $65 for horses, before anything else. Want me to put a hold on a time?`],
  [/today|soon|asap|same day/, `We still have a same-day spot at 3:30 today with Dr. Shah. Want it? I just need the pet's name and your number.`],
  [/horse|mare|gelding|colt|filly/, `Dr. Okafor is on the road Tuesdays and Thursdays. I can put you on her route, or you can haul in any weekday morning.`],
  [/cow|cattle|heifer|bull|calf|herd|goat|sheep/, `Dr. Castillo handles herd work. How many head, and do you have a chute? That helps me block the right amount of time.`],
  [/cat|kitten|dog|puppy/, `Got it. I can book that with Dr. Whitfield or Dr. Shah. Mornings or afternoons better for you?`],
  [/\d{3}.*\d{4}/, `Perfect, I've got your number. You'll get a text from us in a few minutes to confirm everything.`],
  [/yes|sure|please|yeah/, `Great, I'll set that up. What's the best mobile number for the confirmation text?`]
];
async function staffReply(s) {
  if (!staffOnline()) return bot(`Thanks, we've got your message. Kelsey will text you when we open.`);
  const hit = STAFF.find(x => x[0].test(s));
  await new Promise(r => setTimeout(r, 900));
  await bot(hit ? hit[1] : `Let me check on that for you. Can I get a good phone number in case I need to call?`, null, 'staff');
}
function userSays(t) {
  bubble('me', t.replace(/</g, '&lt;')); saveMsg('me', t);
  answer(t);
}
let started = false;
function restore() {
  const c = chats().find(x => x.id === cid);
  if (!c) return false;
  c.msgs.forEach(m => {
    if (m.from === 'sys') { const s = document.createElement('div'); s.className = 'sysmsg'; s.textContent = m.text; log.appendChild(s); }
    else bubble(m.from === 'me' ? 'me' : m.from, m.text.replace(/</g, '&lt;'), m.from === 'me' ? '' : m.from === 'staff' ? 'Kelsey, client care' : 'Pecan Creek assistant');
  });
  if (c.msgs.some(m => m.from === 'sys')) { humanMode = true; $('#chatWho').textContent = 'Kelsey, client care'; }
  c.seen = c.msgs.length; store.set('pc-chats', chats().map(x => x.id === cid ? c : x));
  return true;
}
function openChat() {
  chat.classList.add('on'); chat.setAttribute('aria-hidden', 'false'); fab.setAttribute('aria-expanded', 'true'); fab.style.visibility = 'hidden';
  $('#chatBadge').hidden = true;
  if (!started) {
    started = true;
    if (!restore()) {
      const greet = staffOnline() ? `Hi! I'm the Pecan Creek assistant. I can answer quick questions, or get you to a person at the front desk.` : `Hi! We're closed right now, but I can still help, and anything you leave here gets answered when we open.`;
      bot(greet, MAIN);
    } else quick(MAIN);
  }
  setTimeout(() => $('#chatInput').focus(), 250);
}
function closeChat() { chat.classList.remove('on'); chat.setAttribute('aria-hidden', 'true'); fab.setAttribute('aria-expanded', 'false'); fab.style.visibility = ''; fab.focus(); }
fab.addEventListener('click', openChat);
$('#chatClose').addEventListener('click', closeChat);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && chat.classList.contains('on')) closeChat(); });
$('#chatForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#chatInput').value.trim(); if (!v) return; $('#chatInput').value = ''; $$('.qr', log).forEach(q => q.remove()); userSays(v); });
// staff replies sent from the admin page show up here
setInterval(() => {
  const c = chats().find(x => x.id === cid); if (!c) return;
  if (c.msgs.length > (c.seen || 0)) {
    const fresh = c.msgs.slice(c.seen || 0).filter(m => m.from === 'staff' && m.admin);
    c.seen = c.msgs.length; store.set('pc-chats', chats().map(x => x.id === cid ? c : x));
    if (!fresh.length) return;
    if (chat.classList.contains('on')) fresh.forEach(m => bubble('staff', m.text.replace(/</g, '&lt;'), 'Kelsey, client care'));
    else { $('#chatBadge').hidden = false; started = false; log.innerHTML = ''; }
  }
}, 2500);
// gentle nudge after a while on booking-heavy pages
if (['book', 'farm-calls', 'new-clients'].includes(PAGE) && !sessionStorage.getItem('pc-nudged')) {
  setTimeout(() => { if (!chat.classList.contains('on')) { $('#chatBadge').hidden = false; try { sessionStorage.setItem('pc-nudged', 1); } catch (e) {} } }, 20000);
}
})();
