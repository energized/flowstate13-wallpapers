/* Linen & Lark — public pages A: home, planning, real weddings, about, contact.
   Concept site by Flowstate13. Depends on base.js (UI) and data.js (LL). */
(() => {
const { $, $$, ic } = window.UI;
const page = document.body.dataset.page;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let curVT = null;
const vt = fn => {
  if (!document.startViewTransition || reduced) { fn(); return null; }
  if (curVT) curVT.skipTransition();
  const t = curVT = document.startViewTransition(fn);
  [t.ready, t.finished, t.updateCallbackDone].forEach(pr => pr.catch(() => {}));
  t.finished.finally(() => { if (curVT === t) curVT = null; });
  return t;
};
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dOf = iso => new Date(iso + 'T12:00:00');
const today = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const fmt = (iso, o) => dOf(iso).toLocaleDateString('en-US', o || { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- availability (deterministic from the date) ---------- */
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 100; }
const PEAK = [2, 3, 4, 9, 10], SHOULDER = [5, 8, 11];
function avail(iso) {
  const d = dOf(iso), days = Math.round((d - today()) / 864e5), dow = d.getDay(), m = d.getMonth(), h = hash(iso);
  if (days < 0) return { s: 'past', label: 'Already passed' };
  if (days > 1095) return { s: 'open', label: 'Open', far: true };
  const md = iso.slice(5);
  if (iso === '2027-10-16') return { s: 'booked', label: 'Booked', who: true };
  if (['12-24', '12-25', '12-31', '01-01'].includes(md)) return { s: 'booked', label: 'Booked', holiday: true };
  const peak = PEAK.includes(m), sh = SHOULDER.includes(m);
  let s = 'open';
  if (dow === 6) {
    const [b, l] = peak ? [55, 90] : sh ? [28, 62] : [12, 40];
    s = h < b ? 'booked' : h < l ? 'limited' : 'open';
    if (peak && days < 200 && s === 'open') s = 'limited';
  } else if (dow === 5 || dow === 0) {
    const [b, l] = peak ? [14, 44] : [4, 22];
    s = h < b ? 'booked' : h < l ? 'limited' : 'open';
  } else if (h < 4) s = 'limited';
  return { s, label: { open: 'Open', limited: 'Limited', booked: 'Booked' }[s], dow, peak };
}
function availNote(iso, a) {
  if (a.s === 'past') return 'That date has already passed. Pick one ahead of today.';
  if (a.far) return 'We open our calendar about two and a half years ahead. Tell us your date and we’ll pencil you in first.';
  if (a.who) return 'Taken by Maya and Theo, a Full Planning couple we can’t wait for. See the days around it below.';
  if (a.holiday) return 'The studio is closed for the holidays that day, so our teams can be with their own families.';
  const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][a.dow];
  if (a.s === 'open') return a.dow === 6 ? 'Our Saturday team is free. Dates like this usually hold for a few weeks, so an inquiry is the easiest way to keep it.' : `A ${day} is wide open, and often comes with lower venue prices too.`;
  if (a.s === 'limited') return a.dow === 6 ? 'One lead planner is still free that day. Popular Saturdays like this one usually go 12 to 15 months ahead.' : `One team is still free on this ${day}. Worth asking soon.`;
  return a.dow === 6 ? 'Our one Saturday wedding that weekend is already booked. The Friday or Sunday around it may still work.' : `That ${day} is spoken for, but the days around it may be open.`;
}
const SEASON = [
  ['Mild winter', 'Highs around 62°F and sunset near 5:45. Plan heaters and a cozy indoor option for the odd cold snap.', 'cloud'],
  ['Late winter', 'Highs in the mid 60s, sunset near 6:15. Quiet season, so venues and vendors have more room to bargain.', 'cloud'],
  ['Early spring', 'Highs in the low 70s and the first bluebonnets late in the month. Keep a tent on hold for afternoon storms.', 'flower'],
  ['Wildflower season', 'Highs near 80°F and bluebonnets along every Hill Country road. Storms can pop up, so we hold a tent.', 'flower'],
  ['Late spring', 'Highs in the upper 80s and humid evenings. Start the ceremony after 6 and keep a rain plan ready.', 'sun'],
  ['Early summer', 'Highs in the mid 90s. Ceremonies after 7 pm, shade for every guest and cold water at the aisle.', 'sun'],
  ['Peak heat', 'Highs near 100°F, sunset around 8:30. Think a 7:45 pm ceremony, misters, parasols and an indoor reception.', 'sun'],
  ['Peak heat', 'Highs near 100°F, sunset around 8:15. Think a 7:30 pm ceremony, misters and an air-conditioned dance floor.', 'sun'],
  ['Still summer here', 'Highs in the low 90s and sunset near 7:30. Evening ceremonies and a shaded cocktail hour make it easy.', 'sun'],
  ['Peak season', 'Highs in the upper 70s and sunset near 6:55. Golden light, cool nights, bring a light layer.', 'leaf'],
  ['Crisp and golden', 'Highs around 70°F, sunset near 5:35 after the time change. Plan for lighting and heaters by dessert.', 'leaf'],
  ['Holiday season', 'Highs near 62°F, sunset around 5:30. Candlelight does the heavy lifting, and a coat check helps.', 'cloud']
];
const season = iso => SEASON[dOf(iso).getMonth()];
const STATUS_IC = { open: 'check-c', limited: 'clock', booked: 'lock', past: 'info' };
function nearby(iso) {
  const out = [], d = dOf(iso);
  for (const off of [-1, 1, -2, 2, -7, 7, 1 + 6, -8]) {
    const n = new Date(d); n.setDate(n.getDate() + off); const i = isoOf(n), a = avail(i);
    if (a.s === 'open' || a.s === 'limited') { if (!out.find(x => x.iso === i)) out.push({ iso: i, a }); }
    if (out.length >= 3) break;
  }
  return out;
}

/* ---------- home: hero date widget ---------- */
if (page === 'home') {
  const f = $('#hxDate'), inp = $('#hxDateIn'), out = $('#hxResult');
  inp.min = isoOf(today());
  const show = () => {
    const iso = inp.value; if (!iso) { inp.focus(); return; }
    const a = avail(iso), [st, sn, si] = season(iso);
    const render = () => {
      out.hidden = false; out.dataset.s = a.s;
      out.innerHTML = `<p class="avail-top"><span class="pill s-${a.s}">${ic(STATUS_IC[a.s])}${a.label}</span><b>${esc(fmt(iso, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }))}</b></p>
        <p class="avail-note">${availNote(iso, a)}</p>
        ${a.s === 'past' ? '' : `<p class="avail-season">${ic(si)}<span><b>${st}.</b> ${sn}</span></p>
        <a class="link" href="contact.html?date=${iso}#date">${a.s === 'booked' ? 'See nearby dates' : 'Hold this date'} ${ic('arrow')}</a>`}`;
    };
    vt(render);
  };
  f.addEventListener('submit', e => { e.preventDefault(); show(); });
  inp.addEventListener('change', () => { if (inp.value) show(); });
}

/* ---------- planning: estimator + timeline ---------- */
if (page === 'planning') {
  const SHORT = { venue: 'Venue & rentals', catering: 'Food, cake & bar', photo: 'Photo & video', florals: 'Florals & decor', attire: 'Attire & beauty', transport: 'Transport' };
  const CAT = LL.seed.budget.map(b => ({ id: b.id, name: SHORT[b.id] || b.name, pct: b.pct, icon: b.icon }));
  const COLORS = { venue: '#1b2a24', catering: '#b5643c', photo: '#5566c4', florals: '#e3b8ab', music: '#9fb39b', attire: '#c9ac6e', rings: '#8b97dc', planner: '#6b2233', ent: '#56705a', transport: '#cbd7ee', stationery: '#d9c9a3', officiant: '#3a4a43' };
  const TIER = { coordination: ['Coordination', 2400, 10], partial: ['Partial planning', 4800, 16], full: ['Full planning', 9500, 24] };
  const g = $('#estGuests'), gOut = $('#estGuestsOut'), reg = $('#estRegion'), prio = $('#estPrio');
  const svg = $('#estDonut'), legend = $('#estLegend');
  const R = 88, C = 2 * Math.PI * R, GAP = 2.2;
  svg.innerHTML = `<circle cx="110" cy="110" r="${R}" fill="none" stroke="#e9ece4" stroke-width="26"/>` +
    CAT.map(c => `<circle class="seg" data-id="${c.id}" cx="110" cy="110" r="${R}" fill="none" stroke="${COLORS[c.id]}" stroke-width="26" stroke-dasharray="0 ${C}" transform="rotate(-90 110 110)"/>`).join('');
  legend.innerHTML = CAT.map(c => `<li data-id="${c.id}" tabindex="0"><i style="--c:${COLORS[c.id]}"></i><span class="lg-n">${c.name}</span><span class="lg-v num">$0</span><span class="lg-p num">0%</span></li>`).join('');
  let shown = { total: 0, planner: 0 }, liveT;
  const tween = (el, from, to, fmtFn) => {
    if (reduced) { el.textContent = fmtFn(to); return; }
    const t0 = performance.now(), dur = 450;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmtFn(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  function calc() {
    const guests = +g.value, tier = $('input[name=tier]:checked').value, region = +reg.value;
    const picks = $$('input:checked', prio).map(i => i.value);
    const total = Math.round(37000 * (0.42 + 0.58 * guests / 117) * region / 100) * 100;
    const [tName, base, rate] = TIER[tier];
    const planner = Math.round((base + Math.max(0, guests - 150) * rate) / 50) * 50;
    // weights: research split, nudged toward priorities, planner handled separately
    const w = {}; CAT.forEach(c => { if (c.id !== 'planner') w[c.id] = c.pct + (picks.includes(c.id) ? (c.pct >= 20 ? 4 : 3.5) : 0); });
    const wSum = Object.values(w).reduce((a, b) => a + b, 0), rest = Math.max(0, total - planner);
    const amt = { planner }; Object.keys(w).forEach(k => { amt[k] = rest * w[k] / wSum; });
    return { guests, tier, tName, region, picks, total, planner, amt };
  }
  function render() {
    const r = calc();
    g.style.setProperty('--pct', ((r.guests - 40) / 260 * 100) + '%');
    gOut.textContent = r.guests + ' guests';
    let off = 0;
    CAT.forEach(c => {
      const v = r.amt[c.id], frac = v / r.total, len = Math.max(0, frac * C - GAP);
      const seg = $(`.seg[data-id="${c.id}"]`, svg);
      seg.setAttribute('stroke-dasharray', `${len} ${C - len}`); seg.setAttribute('stroke-dashoffset', -off); off += frac * C;
      const li = $(`li[data-id="${c.id}"]`, legend);
      $('.lg-v', li).textContent = money(Math.round(v / 10) * 10); $('.lg-p', li).textContent = Math.round(frac * 100) + '%';
      li.classList.toggle('is-prio', r.picks.includes(c.id));
    });
    tween($('#estTotal'), shown.total, r.total, money); tween($('#estPlanner'), shown.planner, r.planner, money);
    shown = { total: r.total, planner: r.planner };
    $('#estPer').textContent = money(r.total / r.guests) + ' per guest';
    const regName = reg.options[reg.selectedIndex].text.split(':')[0].replace(', in town', '');
    $('#estNote').textContent = `${r.tName} for ${r.guests} guests in ${regName}${r.guests > 150 ? ', including the larger day-of team' : ''}.`;
    $('#estCta').href = `contact.html?guests=${r.guests}&tier=${r.tier}&budget=${r.total}#inquire`;
    // keep the live announcement calm while dragging
    clearTimeout(liveT); liveT = setTimeout(() => { $('#estLive').innerHTML = `Your planner investment starts at <b class="num" id="estPlanner">${money(r.planner)}</b><span class="sr-only">, out of an estimated ${money(r.total)} total.</span>`; }, 500);
    // prio limit: 3
    const n = r.picks.length; $$('input', prio).forEach(i => { i.disabled = !i.checked && n >= 3; });
  }
  [g, reg].forEach(el => el.addEventListener('input', render));
  $$('input[name=tier]').forEach(el => el.addEventListener('change', render));
  prio.addEventListener('change', render);
  // highlight a category from the legend
  const hl = id => { svg.classList.toggle('dim', !!id); $$('.seg', svg).forEach(s => s.classList.toggle('hi', s.dataset.id === id)); $$('li', legend).forEach(l => l.classList.toggle('hi', l.dataset.id === id)); };
  legend.addEventListener('pointerover', e => { const li = e.target.closest('li'); hl(li && li.dataset.id); });
  legend.addEventListener('pointerleave', () => hl(null));
  legend.addEventListener('focusin', e => hl(e.target.dataset.id)); legend.addEventListener('focusout', () => hl(null));
  render();

  // timeline: dots light up at the middle of the viewport; JS line fallback where scroll timelines are missing
  const steps = $('#steps');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) e.target.classList.add('on'); else e.target.classList.remove('on'); }), { rootMargin: '0px 0px -50% 0px' });
  $$('.step', steps).forEach(s => io.observe(s));
  if (!CSS.supports('animation-timeline: view()') || reduced) {
    steps.classList.add('js-line');
    const upd = () => { const r = steps.getBoundingClientRect(), mid = innerHeight / 2; steps.style.setProperty('--p', Math.max(0, Math.min(1, (mid - r.top) / r.height))); };
    addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); upd();
  }
}

/* ---------- real weddings ---------- */
const CASES = {
  'maren-luis': {
    names: 'Maren & Luis', vt: 'wedding-maren', img: 'first-dance', alt: 'Maren and Luis laughing during their first dance as guests hold sparklers',
    line: 'A Hill Country ranch, a red radar at 3:02 pm, and a ceremony that moved indoors without anyone noticing.',
    facts: [['Venue', 'Ranch, Dripping Springs'], ['Date', 'October 2025'], ['Guests', '142'], ['Service', 'Full planning'], ['Planner', 'Simone Achebe']],
    palette: [['Merlot', '#6b2233'], ['Rust', '#b5643c'], ['Cream', '#f1e7d6'], ['Sage', '#9fb39b']],
    concept: 'Maren grew up two ridges over and wanted the wedding to feel like her grandparents’ Sunday suppers: long tables, mismatched candlesticks, brisket and peach cobbler, and a meadow ceremony with the limestone barn glowing behind it.',
    challenge: { t: '3:02 pm', h: 'A storm cell with a 90% chance of landing at 5:30', p: 'The ceremony was two and a half hours out. Jess called it at 3:10, the latest time in the written weather plan. The team moved 142 chairs, the floral arch and the string quartet into the barn, re-hung the lanterns and re-cut the aisle runner in 40 minutes.' },
    outcome: 'The rain came at 5:41, right on time, loud on the tin roof during the vows. Guests called it the best part. By dinner the sky had cleared and the tables went back out under the oaks, exactly as planned. Most guests never knew there had been a plan A.',
    team: [['Photography', 'Hazel & Field Photo'], ['Catering', 'Smoke & Sage Catering'], ['Florals', 'Wild Iris Floral Studio'], ['Music', 'The Blue Hour Band'], ['Rentals', 'Hill Country Rentals']],
    quote: ['Our only job that afternoon was to get ready. We found out about the storm at dinner, from Jess, with a wink.', 'Maren'],
    gallery: [['plated', 'Plated beef tenderloin dinner on a linen-covered table'], ['band', 'A live band playing as guests dance in the barn']]
  },
  'priya-dev': {
    names: 'Priya & Dev', vt: 'wedding-priya', img: 'venue-loft', alt: 'A downtown loft reception with tall windows looking out at the city skyline',
    line: 'A traditional ceremony in the morning, a big downtown party at night, and one room for both.',
    facts: [['Venue', 'City loft, downtown'], ['Date', 'January 2026'], ['Guests', '210'], ['Service', 'Partial planning'], ['Planner', 'Arjun Mehta']],
    palette: [['Marigold', '#e0a526'], ['Fuchsia', '#b8326e'], ['Emerald', '#1f6b52'], ['Ivory', '#f7f1e3']],
    concept: 'Priya and Dev wanted their families’ traditions and their Austin friends in one day: a morning ceremony with a mandap draped in marigolds, then a skyline reception with a brass band, a chaat station and a dance floor that didn’t stop.',
    challenge: { t: '45 min', h: 'Two caterers, one kitchen, and a full room flip', p: 'The loft had one service elevator and no second space. Arjun built a minute-by-minute flip plan: the mandap came down in sections, tables rolled in pre-set, and the two caterers shared the kitchen on a shift schedule we rehearsed with both teams the week before.' },
    outcome: 'Guests took a 45-minute walk to a rooftop for lassi and photos. When they came back the room was a reception, the brass band was playing, and both caterers were plating on time. The first budget review also saved the couple $3,100 in rentals they didn’t need.',
    team: [['Ceremony catering', 'Saffron Table Kitchen'], ['Reception catering', 'Smoke & Sage Catering'], ['Mandap & florals', 'Marigold & Moss'], ['Music', 'Brass on Sixth'], ['Photography', 'Hazel & Field Photo']],
    quote: ['Both our moms cried twice, for different reasons and both good. That’s the review.', 'Dev'],
    gallery: [['grazing', 'A long grazing table with fruit, breads and flowers'], ['stationery', 'An invitation suite on sage linen']]
  },
  'hannah-grace': {
    names: 'Hannah & Grace', vt: 'wedding-hannah', img: 'venue-garden', alt: 'A white columned estate with boxwood hedges and a long reflecting pool',
    line: 'Their planner moved away 8 weeks out. We picked up the binder and kept every promise in it.',
    facts: [['Venue', 'Garden estate, Wimberley'], ['Date', 'April 2026'], ['Guests', '86'], ['Service', 'Coordination'], ['Coordinator', 'Jess Holloway']],
    palette: [['Powder blue', '#b9cbe8'], ['White', '#ffffff'], ['Butter', '#efd77c'], ['Moss', '#6d7d4f']],
    concept: 'A garden party at the peak of wildflower season: a reflecting-pool ceremony, a croquet lawn, lemonade in glass dispensers, and Grace’s grandmother’s lace sewn into both jackets.',
    challenge: { t: '8 weeks', h: 'Forty pages of notes and no one to explain them', p: 'Hannah and Grace’s original planner relocated for family reasons. They sent us a 40-page binder and a shared drive. Jess read all of it in a weekend, met every vendor within two weeks, and found two that hadn’t been confirmed at all.' },
    outcome: 'The florist and the shuttle company were both re-booked in time, the run of show fit on two pages, and a surprise April cold front was met with blankets in baskets by every row. Hannah’s note afterwards said they never once felt handed off.',
    team: [['Florals', 'Wild Iris Floral Studio'], ['Catering', 'Bluebonnet Supper Club'], ['Cake', 'Bramble Bakehouse'], ['Shuttle', 'Lone Star Shuttles'], ['Photography', 'Juniper Lane Photo']],
    quote: ['We went from panicking to napping. Genuinely, I napped the afternoon before the rehearsal.', 'Hannah'],
    gallery: [['bouquet', 'A garden bouquet of roses and sweet peas with two rings'], ['cake', 'A three-tier white cake decorated with fresh flowers']]
  },
  'sam-jordan': {
    names: 'Sam & Jordan', vt: 'wedding-sam', img: 'ceremony', alt: 'An outdoor ceremony aisle lined with flowers, leading to a floral arch',
    line: 'A July wedding on Lake Travis, a forecast of 101°F, and fifty-four guests who stayed cool.',
    facts: [['Venue', 'Lakeside, Lake Travis'], ['Date', 'July 2026'], ['Guests', '54'], ['Service', 'Partial planning'], ['Planner', 'Arjun Mehta']],
    palette: [['Terracotta', '#c4693f'], ['Sand', '#e7d6bb'], ['Olive', '#76804a'], ['Lake blue', '#4f7fa3']],
    concept: 'Sam and Jordan met on a paddleboard and refused to get married anywhere but the water. They wanted it small, barefoot and a little bit loud: a lakeside ceremony at sunset, fish tacos, and a dance floor on the dock.',
    challenge: { t: '101°F', h: 'The hottest week of the summer', p: 'The forecast held at 101°F all week. Arjun moved the ceremony from 6:30 to 7:45 pm, put the cocktail hour in the shade of the cedar grove, added two misting fans, paper parasols at every seat and cold lavender towels at the aisle.' },
    outcome: 'The sun dropped behind the hills mid-ceremony, which is exactly the photo everyone posted. Nobody fainted, the cake (stored in a cooler until 8:30) stood up straight, and the dock dance floor lasted until the neighbors politely asked.',
    team: [['Catering', 'Taco Lago'], ['Florals', 'Prickly Pear Floral'], ['Music', 'DJ Lone Heron'], ['Rentals', 'Hill Country Rentals'], ['Photography', 'Golden Hour Co.']],
    quote: ['We told Arjun the heat was non-negotiable. He made it feel like part of the theme.', 'Jordan'],
    gallery: [['first-dance', 'Guests with sparklers at the end of the night'], ['grazing', 'A grazing table outdoors in the evening']]
  }
};
if (page === 'weddings') {
  const dlg = $('#case'), hero = $('#caseImg'), body = $('#caseBody'), grid = $('#wgrid');
  const ids = Object.keys(CASES); let cur = null;
  const cardImg = id => $(`.wcard[data-id="${id}"] .wc-img img`);
  const pic = (n, w) => `img/${n}-${w}.webp`;
  function fill(id) {
    const c = CASES[id]; cur = id;
    hero.src = pic(c.img, 1600); hero.srcset = `${pic(c.img, 900)} 900w, ${pic(c.img, 1600)} 1600w`; hero.sizes = '(max-width: 1120px) 96vw, 1100px'; hero.alt = c.alt;
    body.innerHTML = `
      <header class="cb-head">
        <h2 class="cb-name" id="caseName">${c.names}</h2>
        <p class="lead">${c.line}</p>
      </header>
      <div class="cb-grid">
        <div class="cb-main">
          <section><h3 class="cb-k">${ic('palette')}The idea</h3><p>${c.concept}</p></section>
          <section class="cb-chal"><p class="cb-time num">${c.challenge.t}</p><div><h3>${c.challenge.h}</h3><p>${c.challenge.p}</p></div></section>
          <section><h3 class="cb-k">${ic('check-c')}How it turned out</h3><p>${c.outcome}</p></section>
          <figure class="cb-quote">${ic('quote')}<blockquote>“${c.quote[0]}”</blockquote><figcaption>${c.quote[1]}</figcaption></figure>
        </div>
        <aside class="cb-side">
          <dl class="cb-facts">${c.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
          <div class="cb-pal"><p class="cb-mini">Palette</p><ul>${c.palette.map(([n, h]) => `<li><i style="--c:${h}"></i>${n}</li>`).join('')}</ul></div>
          <div class="cb-team"><p class="cb-mini">Vendor team</p><ul>${c.team.map(([r, n]) => `<li><span>${r}</span><b>${n}</b></li>`).join('')}</ul></div>
        </aside>
      </div>
      <div class="cb-gal">${c.gallery.map(([n, a]) => `<img src="${pic(n, 900)}" alt="${a}" width="900" height="600" loading="lazy" decoding="async">`).join('')}</div>`;
    const i = ids.indexOf(id);
    $('#casePrev span').textContent = CASES[ids[(i + ids.length - 1) % ids.length]].names;
    $('#caseNext span').textContent = CASES[ids[(i + 1) % ids.length]].names;
  }
  function open(id, animate = true) {
    if (!CASES[id]) return;
    const go = () => {
      fill(id); const im = cardImg(id); if (im) im.style.viewTransitionName = 'none';
      hero.style.viewTransitionName = CASES[id].vt;
      if (!dlg.open) dlg.showModal(); $('.case-in', dlg).scrollTop = 0;
    };
    animate ? vt(go) : go();
    history.replaceState(null, '', '#' + id);
  }
  function close() {
    if (!dlg.open) return; const id = cur;
    const go = () => { dlg.close(); hero.style.viewTransitionName = 'none'; const im = cardImg(id); if (im) im.style.viewTransitionName = CASES[id].vt; };
    vt(go); history.replaceState(null, '', location.pathname);
    const btn = $(`.wcard[data-id="${id}"] .wc-hit`); if (btn) btn.focus({ preventScroll: true });
  }
  function step(d) {
    const i = ids.indexOf(cur), n = ids[(i + d + ids.length) % ids.length];
    const old = cardImg(cur); if (old) old.style.viewTransitionName = CASES[cur].vt;
    const im = cardImg(n); if (im) im.style.viewTransitionName = 'none';
    hero.style.viewTransitionName = 'none';
    const inner = $('.case-in', dlg);
    inner.classList.remove('swap'); void inner.offsetWidth; inner.classList.add('swap');
    fill(n); hero.style.viewTransitionName = CASES[n].vt; inner.scrollTop = 0;
    history.replaceState(null, '', '#' + n);
  }
  grid.addEventListener('click', e => { const c = e.target.closest('.wcard'); if (c) open(c.dataset.id); });
  $('[data-close]', dlg).removeAttribute('data-close');
  $('.case-bar .x', dlg).addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  $('#casePrev').addEventListener('click', () => step(-1));
  $('#caseNext').addEventListener('click', () => step(1));
  addEventListener('keydown', e => { if (!dlg.open || e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

  // filters
  const state = { season: 'all', size: 'all', venue: 'all' };
  const cards = $$('.wcard', grid);
  function layout() {
    const vis = cards.filter(c => !c.hidden), pattern = ['7', '5', '5', '7'];
    vis.forEach((c, i) => { c.dataset.span = (vis.length % 2 && i === vis.length - 1) ? '12' : pattern[i % 4]; });
    $('#fCount').textContent = vis.length === cards.length ? `Showing all ${cards.length} weddings` : `Showing ${vis.length} of ${cards.length} weddings`;
    $('#wEmpty').hidden = vis.length > 0;
  }
  function apply() {
    vt(() => { cards.forEach(c => { c.hidden = !Object.entries(state).every(([k, v]) => v === 'all' || c.dataset[k] === v); }); layout(); });
  }
  $$('.fgroup').forEach(gp => gp.addEventListener('click', e => {
    const b = e.target.closest('.fchip'); if (!b) return;
    $$('.fchip', gp).forEach(x => x.setAttribute('aria-pressed', x === b)); state[gp.dataset.key] = b.dataset.v; apply();
  }));
  $('#fReset').addEventListener('click', () => { Object.keys(state).forEach(k => state[k] = 'all'); $$('.fgroup').forEach(gp => $$('.fchip', gp).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === 'all'))); apply(); });
  layout();
  // deep link (e.g. from the home page): open straight away so the cross-page transition lands on the story
  const h = location.hash.slice(1); if (CASES[h]) open(h, false);
  addEventListener('hashchange', () => { const k = location.hash.slice(1); if (CASES[k] && k !== cur) { if (dlg.open) close(); open(k); } });
}

/* ---------- contact: calendar + inquiry ---------- */
if (page === 'contact') {
  const q = new URLSearchParams(location.search);
  const days = $('#calDays'), title = $('#calTitle'), res = $('#res');
  const t0 = today(); let view = new Date(t0.getFullYear(), t0.getMonth(), 1, 12), sel = null, focusIso = null;
  const minMonth = new Date(t0.getFullYear(), t0.getMonth(), 1, 12);
  function renderCal() {
    title.textContent = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    $('#calPrev').disabled = view <= minMonth;
    const first = new Date(view), lead = first.getDay(), dim = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const cells = []; for (let i = 0; i < lead; i++) cells.push('<span class="d-blank" role="gridcell"></span>');
    const anyFocus = focusIso && focusIso.slice(0, 7) === isoOf(view).slice(0, 7);
    for (let d = 1; d <= dim; d++) {
      const iso = isoOf(new Date(view.getFullYear(), view.getMonth(), d, 12)), a = avail(iso), past = a.s === 'past';
      const tab = anyFocus ? iso === focusIso : (sel && sel.slice(0, 7) === iso.slice(0, 7) ? iso === sel : d === (view.getMonth() === t0.getMonth() && view.getFullYear() === t0.getFullYear() ? t0.getDate() : 1));
      cells.push(`<button type="button" role="gridcell" class="day s-${a.s}${iso === isoOf(t0) ? ' today' : ''}" data-iso="${iso}" tabindex="${tab ? 0 : -1}" aria-selected="${iso === sel}" ${past ? 'aria-disabled="true"' : ''} aria-label="${fmt(iso)}, ${past ? 'past' : a.label}"><span>${d}</span><i aria-hidden="true"></i></button>`);
    }
    while (cells.length % 7) cells.push('<span class="d-blank" role="gridcell"></span>');
    let html = ''; for (let i = 0; i < cells.length; i += 7) html += `<div role="row">${cells.slice(i, i + 7).join('')}</div>`;
    days.innerHTML = html;
  }
  function renderRes(iso) {
    const a = avail(iso), [st, sn, si] = season(iso), near = a.s === 'past' ? [] : nearby(iso);
    res.innerHTML = `<div class="res-card s-${a.s}">
      <p class="res-st">${ic(STATUS_IC[a.s])}${a.label}</p>
      <h2 class="res-date">${fmt(iso, { weekday: 'long' })}<br>${fmt(iso, { month: 'long', day: 'numeric', year: 'numeric' })}</h2>
      <p>${availNote(iso, a)}</p>
      ${a.s === 'past' ? '' : `<div class="note sage">${ic(si)}<div><b>${st} in Austin</b>${sn}</div></div>`}
      ${near.length ? `<div class="res-near"><p class="small">${a.s === 'booked' ? 'Open nearby' : 'Also open nearby'}</p><div class="row">${near.map(n => `<button type="button" class="chip near s-${n.a.s}" data-iso="${n.iso}"><i></i>${fmt(n.iso, { weekday: 'short', month: 'short', day: 'numeric' })}</button>`).join('')}</div></div>` : ''}
      ${a.s === 'past' ? '' : `<a class="btn lark" href="#inquire" id="useDate">${ic('chev-d')}${a.s === 'booked' ? 'Ask about this weekend' : 'Continue with this date'}</a>`}
    </div>`;
  }
  function select(iso, { scroll = false } = {}) {
    if (avail(iso).s === 'past') return;
    sel = iso; focusIso = iso;
    const d = dOf(iso); view = new Date(d.getFullYear(), d.getMonth(), 1, 12);
    vt(() => { renderCal(); renderRes(iso); });
    $('#wd').value = fmt(iso); clearErr($('#wd'));
    if (scroll) $('#date').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  days.addEventListener('click', e => { const b = e.target.closest('.day'); if (b && b.getAttribute('aria-disabled') !== 'true') select(b.dataset.iso); });
  days.addEventListener('keydown', e => {
    const b = e.target.closest('.day'); if (!b) return;
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); return; }
    if (!mv) return; e.preventDefault();
    const n = dOf(b.dataset.iso); n.setDate(n.getDate() + mv); const ni = isoOf(n);
    if (avail(ni).s === 'past' && mv < 0 && n < t0) return;
    focusIso = ni;
    if (ni.slice(0, 7) !== isoOf(view).slice(0, 7)) { view = new Date(n.getFullYear(), n.getMonth(), 1, 12); renderCal(); }
    else $$('.day', days).forEach(x => x.tabIndex = x.dataset.iso === ni ? 0 : -1);
    const nb = $(`.day[data-iso="${ni}"]`, days); if (nb) nb.focus();
  });
  $('#calPrev').addEventListener('click', () => { if (view > minMonth) { view = new Date(view.getFullYear(), view.getMonth() - 1, 1, 12); focusIso = null; vt(renderCal); } });
  $('#calNext').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1, 12); focusIso = null; vt(renderCal); });
  res.addEventListener('click', e => {
    const n = e.target.closest('.near'); if (n) select(n.dataset.iso);
    if (e.target.closest('#useDate')) { e.preventDefault(); $('#inquire').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); setTimeout(() => $('#n1').focus({ preventScroll: true }), reduced ? 0 : 500); }
  });

  /* form */
  const form = $('#inq');
  const rules = {
    n1: v => v.trim() ? '' : 'What should we call you?',
    n2: v => v.trim() ? '' : 'And your partner? A first name is plenty.',
    em: v => !v.trim() ? 'We need an email to reply to you.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'That email looks incomplete. Could you check it?',
    ph: v => !v.trim() || v.replace(/\D/g, '').length >= 10 ? '' : 'Phone numbers need 10 digits. Or leave it blank, that’s fine.',
    wd: v => v.trim() ? '' : 'A date or even a season helps. “Fall 2027” works.',
    gc: v => !v ? 'A rough guess is perfect, like 120.' : (+v >= 2 && +v <= 600) ? '' : 'Somewhere between 2 and 600, please.'
  };
  function setErr(el, msg) { const m = $('#' + el.id + 'E'); el.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) el.setAttribute('aria-errormessage', el.id + 'E'); if (m) m.textContent = msg; }
  function clearErr(el) { if (el.getAttribute('aria-invalid') === 'true') setErr(el, ''); }
  function check(el) { const r = rules[el.id]; if (!r) return true; const msg = r(el.value); setErr(el, msg); return !msg; }
  Object.keys(rules).forEach(id => { const el = $('#' + id); el.addEventListener('blur', () => { if (el.value || el.dataset.touched) check(el); el.dataset.touched = 1; }); el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }); });
  const msg = $('#msg'); msg.addEventListener('input', () => { $('#msgN').textContent = msg.value.length; });

  // prefill from query string (home widget, estimator, tier links)
  const pre = [];
  const qd = q.get('date'); if (qd && /^\d{4}-\d{2}-\d{2}$/.test(qd) && !isNaN(dOf(qd))) { if (avail(qd).s !== 'past') { sel = qd; focusIso = qd; const d = dOf(qd); view = new Date(d.getFullYear(), d.getMonth(), 1, 12); $('#wd').value = fmt(qd); renderRes(qd); pre.push(fmt(qd, { month: 'long', day: 'numeric', year: 'numeric' })); } }
  const qg = +q.get('guests'); if (qg >= 2 && qg <= 600) { $('#gc').value = Math.round(qg); pre.push(Math.round(qg) + ' guests'); }
  const qt = q.get('tier'); const tmap = { coordination: 'tr1', partial: 'tr2', full: 'tr3' }; if (tmap[qt]) { $('#' + tmap[qt]).checked = true; pre.push({ coordination: 'Coordination', partial: 'Partial planning', full: 'Full planning' }[qt]); }
  const qb = +q.get('budget'); if (qb > 0) { $('#' + (qb < 30000 ? 'bb1' : qb < 50000 ? 'bb2' : qb < 80000 ? 'bb3' : 'bb4')).checked = true; pre.push('about ' + money(qb)); }
  const CATER = { plated: 'a plated dinner', family: 'family-style dinner', stations: 'food stations', grazing: 'a grazing table', trucks: 'food trucks' };
  const INTEREST = { venue: 'the venue guide', vendors: 'the vendor collective', catering: 'the catering builder' };
  const qc = CATER[q.get('catering')], qi = INTEREST[q.get('interest')] || (qc ? INTEREST.catering : null);
  if (qc) { pre.push('catering: ' + qc); if (!msg.value) { msg.value = `We’re leaning toward ${qc} for the reception.`; $('#msgN').textContent = msg.value.length; } }
  else if (qi && !msg.value) { msg.value = `We found you through ${qi} and would love help with ${q.get('interest') === 'venue' ? 'finding our venue' : q.get('interest') === 'vendors' ? 'building our vendor team' : 'catering'}.`; $('#msgN').textContent = msg.value.length; }
  if (pre.length || qi) { const n = document.createElement('div'); n.className = 'note prefill'; n.innerHTML = `${ic('spark')}<div><b>${qi ? 'You came from ' + esc(qi) : 'We brought your details over'}</b>${pre.length ? esc(pre.join(', ')) + '. ' : ''}Change anything you like.</div>`; $('.inq-head', form).after(n); }
  renderCal();

  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = Object.keys(rules).map(id => $('#' + id)).filter(el => !check(el));
    const sum = $('#errSum');
    if (bad.length) {
      sum.hidden = false; sum.innerHTML = `${ic('alert')}<span>${bad.length === 1 ? 'One thing needs a look' : bad.length + ' things need a look'} before we can send this.</span>`;
      bad[0].focus(); return;
    }
    sum.hidden = true;
    const data = Object.fromEntries(new FormData(form).entries());
    const ref = 'LL-' + new Date().getFullYear().toString().slice(2) + '-' + String(Math.floor(1000 + Math.random() * 9000));
    const rec = { ref, at: new Date().toISOString(), date: sel, ...data };
    try { const all = JSON.parse(localStorage.getItem('ll:inquiries') || '[]'); all.push(rec); localStorage.setItem('ll:inquiries', JSON.stringify(all)); } catch (err) {}
    const first = s => s.trim().split(/\s+/)[0];
    vt(() => {
      form.hidden = true; const d = $('#done'); d.hidden = false;
      $('#doneT').textContent = `Thank you, ${first(data.n1)} and ${first(data.n2)}.`;
      $('#doneP').textContent = `We’ve noted ${data.wd} for about ${data.gc} guests. Simone will write to ${data.em.trim()} within 24 hours.`;
      $('#doneRef').textContent = ref;
    });
    $('#inquire').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(() => $('#done').focus({ preventScroll: true }), 50);
    UI.toast('Inquiry sent. Reference ' + ref);
  });
  $('#again').addEventListener('click', () => { vt(() => { form.reset(); $('#msgN').textContent = 0; Object.keys(rules).forEach(id => setErr($('#' + id), '')); $('#done').hidden = true; form.hidden = false; if (sel) $('#wd').value = fmt(sel); }); $('#n1').focus(); });
}
})();
