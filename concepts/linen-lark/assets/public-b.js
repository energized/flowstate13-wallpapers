/* Linen & Lark — public pages B: venues, vendors, catering.
   Interactive venue finder + compare, vendor team builder, catering estimator. */
(() => {
const { $, $$, ic, toast } = window.UI;
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('llpub:' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('llpub:' + k, JSON.stringify(v)); } catch { /* private mode */ } }
};
// smooth number transitions
function tween(el, to, fmt = money, dur = 520) {
  if (!el) return;
  const from = el._v ?? to; el._v = to;
  if (reduce || from === to) { el.textContent = fmt(to); return; }
  cancelAnimationFrame(el._raf); const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(step); };
  el._raf = requestAnimationFrame(step);
}
function bump(el) { if (!el || reduce) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function vt(fn) { if (document.startViewTransition && !reduce) { try { document.startViewTransition(fn); return; } catch { /* fall through */ } } fn(); }
function fillRange(r) { r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
const img = (name, alt, sizes, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="img/${name}-900.webp" srcset="img/${name}-900.webp 900w, img/${name}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt)}" width="900" height="600" loading="lazy" decoding="async">`;

const page = document.body.dataset.page;
if (page === 'venues') venues();
if (page === 'vendors') vendors();
if (page === 'catering') catering();

/* =========================================================== VENUES */
function venues() {
  const TEAM = { simone: ['Simone, founder', 'founder'], arjun: ['Arjun, senior planner', 'planner2'], jess: ['Jess, day-of lead', 'coordinator'] };
  const STYLES = [['Ranch', 'barn'], ['Garden', 'flower'], ['Urban', 'grid'], ['Lakeside', 'sun'], ['Historic', 'clock'], ['Vineyard', 'glass']];
  const SEASONS = [['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Fall'], ['winter', 'Winter']];
  const V = [
    { id: 'cypress', name: 'Cypress Hollow Ranch', style: 'Ranch', area: 'Dripping Springs', drive: 35, cap: 220, fee: 14500, rain: 'indoor', rainTxt: 'Glass barn for 220', io: 'Meadow ceremony, barn reception', seasons: ['spring', 'fall'], img: 'venue-ranch', alt: 'Limestone and glass event barn at sunset at Cypress Hollow Ranch', x: 300, y: 292,
      inc: ['Farm tables and cross-back chairs for 220', 'Bridal cottage and a lounge for the wedding party', '12 hours of access, 11 am to 11 pm', 'Parking for 120 cars and a shuttle turnaround'],
      note: 'Gorgeous at sunset, but the meadow sits near 98°F in July. For summer dates we move the ceremony to 7:45 pm.', by: 'simone' },
    { id: 'foundry', name: 'The Foundry Loft', style: 'Urban', area: 'Downtown Austin', drive: 5, cap: 160, fee: 11000, rain: 'indoor', rainTxt: 'Fully indoors', io: 'Indoor, skyline windows', seasons: ['spring', 'summer', 'fall', 'winter'], img: 'venue-loft', alt: 'Downtown loft set for a reception with tall windows over the skyline', x: 381, y: 238,
      inc: ['In-house bar team and glassware', 'Sound system, projector and dimmable lighting', 'Tables and chairs for 160', 'Valet partner on Colorado Street'],
      note: 'The skyline windows do half the decorating. Load-in is one freight elevator, so we build in an extra hour for setup.', by: 'arjun' },
    { id: 'larkspur', name: 'Larkspur Garden Estate', style: 'Garden', area: 'Wimberley', drive: 55, cap: 180, fee: 19800, rain: 'tent', rainTxt: 'Tent on the lawn, extra', io: 'Outdoor garden and terrace', seasons: ['spring', 'fall'], img: 'venue-garden', alt: 'White columned garden estate with boxwood hedges and a reflecting pool', x: 286, y: 372,
      inc: ['Two-night stay in the main house', 'Garden ceremony site with 180 white chairs', 'Covered terrace for cocktail hour', 'On-site coordinator from the estate'],
      note: 'The reflecting pool at golden hour is the photo. The rain plan is a tent, so budget about $3,200 to hold one.', by: 'arjun' },
    { id: 'lakeshore', name: 'Lakeshore Lodge', style: 'Lakeside', area: 'Lake Travis', drive: 40, cap: 150, fee: 13200, rain: 'indoor', rainTxt: 'Great room for 150', io: 'Lakeview deck and great room', seasons: ['spring', 'summer', 'fall'], img: 'ceremony', alt: 'Outdoor ceremony aisle with a floral arch overlooking the water', x: 290, y: 178,
      inc: ['Ceremony deck over the water', 'Stone great room with fireplace', '14 guest rooms for family', 'Dock access for a boat exit'],
      note: 'Lake levels change from year to year. The dock photo spot depends on it, the sunset over the water does not.', by: 'jess' },
    { id: 'cedar', name: 'Cedar Creek Dance Hall', style: 'Historic', area: 'Near Kyle', drive: 35, cap: 300, fee: 7800, rain: 'indoor', rainTxt: 'The hall itself', io: 'Indoor hall, open-air porch', seasons: ['fall', 'winter', 'spring'], img: 'band', alt: 'A live band playing to a packed dance floor in a historic hall', x: 375, y: 348,
      inc: ['Original 1890s maple dance floor', 'Stage with house sound', 'Long tables and benches for 300', 'Shaded beer garden for cocktail hour'],
      note: 'No central air. It is pure magic from October to April and a sauna in August. Fans are on us, but pick your month wisely.', by: 'jess' },
    { id: 'gallery', name: 'Gallery Nine', style: 'Urban', area: 'East Austin', drive: 10, cap: 120, fee: 8500, rain: 'indoor', rainTxt: 'Fully indoors', io: 'Indoor gallery with courtyard', seasons: ['spring', 'summer', 'fall', 'winter'], img: 'planner-work', alt: 'A planner adjusting a centerpiece during setup in a bright gallery space', x: 428, y: 240,
      inc: ['Gallery lighting and rigging points', 'Sculpture courtyard for cocktail hour', 'Prep kitchen for your caterer', 'Rotating art, so your date gets its own show'],
      note: 'White walls and gallery lights are a gift to photographers. Your florist will want the rigging points for an overhead install.', by: 'arjun' },
    { id: 'vine', name: 'Pedernales Vine Estate', style: 'Vineyard', area: 'Fredericksburg', drive: 90, cap: 200, fee: 12400, rain: 'indoor', rainTxt: 'Barrel room for 200', io: 'Vineyard lawn and barrel room', seasons: ['spring', 'fall', 'winter'], img: 'grazing', alt: 'An outdoor grazing table set on the lawn of a Hill Country vineyard', x: 70, y: 216,
      inc: ['Ceremony lawn among the vines', 'Barrel room reception with chandeliers', 'Estate wines at a discount', 'Cottages for 16 guests'],
      note: 'Ninety minutes from downtown, so it becomes a weekend for most guests. Book the hotel block early in harvest season.', by: 'simone' },
    { id: 'halcyon', name: 'Halcyon Rooftop', style: 'Urban', area: 'Downtown Austin', drive: 5, cap: 110, fee: 16000, rain: 'indoor', rainTxt: 'Ballroom one floor down', io: 'Rooftop terrace, ballroom below', seasons: ['spring', 'fall', 'winter'], img: 'first-dance', alt: 'A couple dancing on a rooftop terrace with city lights behind them', x: 404, y: 212,
      inc: ['Rooftop for ceremony and cocktails', 'Ballroom with dance floor below', 'Hotel catering and bar', 'Discounted room block upstairs'],
      note: 'City lights at 8 pm are hard to beat. The wind is real up there, so skip long veils and tall centerpieces.', by: 'simone' },
    { id: 'brigid', name: 'St. Brigid Chapel & Meadow', style: 'Historic', area: 'Spicewood', drive: 45, cap: 140, fee: 6900, rain: 'partial', rainTxt: 'Chapel only, reception open-air', io: 'Stone chapel, meadow pavilion', seasons: ['spring', 'fall'], img: 'bouquet', alt: 'A garden bouquet and rings resting on a chapel pew', x: 212, y: 198,
      inc: ['1912 stone chapel seating 140', 'Open-air pavilion with string lights', 'Tables and chairs for 140', 'Bell ringing after the ceremony'],
      note: 'The chapel holds 140, but the open-air pavilion is the only reception space. From June to September we add sidewalls and fans.', by: 'jess' },
    { id: 'hollowoak', name: 'Hollow Oak Farm', style: 'Ranch', area: 'Elgin', drive: 40, cap: 260, fee: 9200, rain: 'indoor', rainTxt: 'Air-conditioned barn', io: 'Oak grove and barn', seasons: ['spring', 'summer', 'fall', 'winter'], img: 'reception', alt: 'Reception tables under a canopy of old live oaks at blue hour', x: 526, y: 202,
      inc: ['Climate-controlled barn for 260', 'Ceremony under a 200-year-old oak', 'Bring your own caterer and bar', 'Lawn games and fire pit'],
      note: 'The best value on our list for big guest lists. The gravel drive means a shuttle plan for heels and anyone with a cane.', by: 'simone' }
  ];
  const band = f => f < 7000 ? 1 : f < 10000 ? 2 : f < 15000 ? 3 : 4;
  const drive = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`;
  const sName = id => SEASONS.find(s => s[0] === id)[1];

  const st = { styles: new Set(), guests: 100, season: '', rain: false, sort: 'match' };
  const cmp = new Set();
  const grid = $('#vfGrid'), count = $('#vfCount'), guests = $('#vfGuests'), gOut = $('#vfGuestsOut');

  // style chips
  $('#vfStyles').innerHTML = `<button type="button" class="pb-chip" data-s="" aria-pressed="true">All styles<span class="n"></span></button>` +
    STYLES.map(([s, i]) => `<button type="button" class="pb-chip" data-s="${s}" aria-pressed="false">${ic(i)}${s}<span class="n"></span></button>`).join('');

  // cards (built once, then shown/hidden + reordered)
  grid.innerHTML = V.map(v => {
    const [who, face] = TEAM[v.by]; const b = band(v.fee);
    return `<article class="vc" id="vc-${v.id}" data-id="${v.id}" style="view-transition-name:vc-${v.id}">
      <div class="vc-in">
        <div class="vc-media">${img(v.img, v.alt, '(max-width:860px) 100vw, (max-width:1100px) 45vw, 340px')}
          <span class="vc-band" aria-label="Price band ${b} of 4">${'$'.repeat(b)}<i aria-hidden="true">${'$'.repeat(4 - b)}</i></span>
          <button type="button" class="vc-cmp" data-cmp="${v.id}" aria-pressed="false" aria-label="Compare ${esc(v.name)}">${ic('plus')}<span>Compare</span></button>
        </div>
        <div class="vc-body">
          <div class="vc-top"><span class="chip sage">${ic(STYLES.find(s => s[0] === v.style)[1])}${v.style}</span><span class="vc-where">${ic('pin')}${v.area}, ${drive(v.drive)}</span></div>
          <h3 class="vc-name">${v.name}</h3>
          <dl class="vc-facts">
            <div><dt>Seated</dt><dd>${v.cap}</dd></div>
            <div><dt>Venue fee from</dt><dd>${money(v.fee)}</dd></div>
            <div><dt>Rain plan</dt><dd>${v.rain === 'indoor' ? 'Indoor' : v.rain === 'tent' ? 'Tent' : 'Partial'}</dd></div>
          </dl>
          <div class="vc-fit"><span class="fit-t"></span><span class="bar"><i></i></span></div>
          <div class="vc-seasons" aria-label="Best seasons: ${v.seasons.map(sName).join(', ')}">${SEASONS.map(([k, l]) => `<span class="${v.seasons.includes(k) ? 'on' : ''}" aria-hidden="true">${l}</span>`).join('')}</div>
          <blockquote class="vc-note"><img src="img/${face}-400.webp" alt="" width="34" height="34" loading="lazy"><p>${v.note}<cite>${who}</cite></p></blockquote>
          <details class="vc-inc"><summary>What's included${ic('chev-d')}</summary><ul>${v.inc.map(i => `<li>${ic('check')}${i}</li>`).join('')}<li>${ic('cloud')}Rain plan: ${v.rainTxt}</li></ul></details>
        </div>
      </div>
    </article>`;
  }).join('') + `<div class="pb-empty" id="vfEmpty" hidden></div>`;

  // map pins
  const stage = $('#vMap');
  V.forEach(v => stage.insertAdjacentHTML('beforeend', `<button type="button" class="vpin" data-pin="${v.id}" style="left:${v.x / 6}%;top:${v.y / 4.7}%" aria-label="${esc(v.name)}, ${v.area}"><i></i><span aria-hidden="true">${v.name}</span></button>`));

  const matches = (v, skip) => (skip === 'style' || !st.styles.size || st.styles.has(v.style)) && v.cap >= st.guests && (!st.season || v.seasons.includes(st.season)) && (!st.rain || v.rain === 'indoor');
  const sorters = { match: () => 0, 'fee-asc': (a, b) => a.fee - b.fee, 'fee-desc': (a, b) => b.fee - a.fee, 'cap-desc': (a, b) => b.cap - a.cap, drive: (a, b) => a.drive - b.drive };

  function render() {
    const list = V.filter(v => matches(v)).sort(sorters[st.sort]);
    const ids = new Set(list.map(v => v.id));
    // order + visibility
    list.forEach(v => grid.appendChild($('#vc-' + v.id)));
    V.forEach(v => { $('#vc-' + v.id).hidden = !ids.has(v.id); });
    const empty = $('#vfEmpty'); grid.appendChild(empty);
    // fit meters
    list.forEach(v => {
      const c = $('#vc-' + v.id), pct = Math.min(100, st.guests / v.cap * 100), tight = pct > 85;
      c.querySelector('.vc-fit').classList.toggle('tight', tight);
      c.querySelector('.fit-t').textContent = tight ? `Snug fit: ${st.guests} of ${v.cap} seats` : `Room for ${v.cap - st.guests} more at ${st.guests} guests`;
      c.querySelector('.vc-fit i').style.width = pct + '%';
    });
    // chips with counts
    $$('#vfStyles .pb-chip').forEach(b => {
      const s = b.dataset.s, n = V.filter(v => matches(v, 'style') && (!s || v.style === s)).length;
      b.querySelector('.n').textContent = n; b.classList.toggle('zero', !n);
      b.setAttribute('aria-pressed', s ? st.styles.has(s) : !st.styles.size);
    });
    // pins
    $$('.vpin').forEach(p => p.classList.toggle('off', !ids.has(p.dataset.pin)));
    // counts
    const n = list.length, word = n === 1 ? 'venue' : 'venues';
    const act = st.styles.size + (st.season ? 1 : 0) + (st.rain ? 1 : 0) + (st.guests !== 100 ? 1 : 0);
    const clr = act ? `<button type="button" class="vf-clear" data-reset>${ic('x')}Clear filters</button>` : '<span>Fees are for a peak-season Saturday</span>';
    count.innerHTML = n ? `<span><b>${n} of ${V.length} venues</b> ${n === 1 ? 'seats' : 'seat'} ${st.guests} guests${st.season ? ` and shine in ${sName(st.season).toLowerCase()}` : ''}${st.rain ? ', with an indoor rain plan' : ''}</span>${clr}` : `<span><b>No venues</b> match yet</span>${clr}`;
    $('#vfSum').innerHTML = `<b>${n} ${word}</b> for ${st.guests} guests`;
    $('#vfShow').textContent = n ? `Show ${n} ${word}` : 'No matches yet';
    $('#vfActive').hidden = !act; $('#vfActive').textContent = act;
    // empty state with useful ways out
    empty.hidden = !!n;
    if (!n) {
      const bits = [`${st.guests} guests`]; if (st.rain) bits.push('an indoor rain plan'); if (st.season) bits.push(`${sName(st.season).toLowerCase()} dates`); if (st.styles.size) bits.push([...st.styles].join(' or ').toLowerCase() + ' style');
      const fixes = [];
      const maxCap = Math.max(0, ...V.filter(v => (!st.styles.size || st.styles.has(v.style)) && (!st.season || v.seasons.includes(st.season)) && (!st.rain || v.rain === 'indoor')).map(v => v.cap));
      if (maxCap && maxCap < st.guests) fixes.push(`<button class="btn sm lark" type="button" data-fix="guests" data-v="${maxCap}">Try ${maxCap} guests</button>`);
      if (st.rain) fixes.push(`<button class="btn sm ghost" type="button" data-fix="rain">Allow tent rain plans</button>`);
      if (st.season) fixes.push(`<button class="btn sm ghost" type="button" data-fix="season">Any season</button>`);
      if (st.styles.size) fixes.push(`<button class="btn sm ghost" type="button" data-fix="styles">All styles</button>`);
      empty.innerHTML = `<span class="ibox champ">${ic('venue')}</span><h3 class="h3">No venues fit ${bits.join(' with ').replace(/ with ([^ ]+ [^ ]+)$/, ' and $1')}</h3><p>${st.guests > 220 ? 'Above 220 seated guests, Austin options get thin. A dance hall or a tented ranch lawn are the usual answers.' : 'Loosen one filter and a few good options come back.'}</p><div class="row">${fixes.join('')}</div>`;
    }
  }

  const update = (anim = true) => anim ? vt(render) : render();
  $('#vfStyles').addEventListener('click', e => {
    const b = e.target.closest('.pb-chip'); if (!b) return; const s = b.dataset.s;
    if (!s) st.styles.clear(); else st.styles.has(s) ? st.styles.delete(s) : st.styles.add(s);
    update();
  });
  const setGuests = v => { st.guests = +v; guests.value = v; fillRange(guests); gOut.textContent = `${v} seated`; };
  guests.addEventListener('input', () => { setGuests(guests.value); update(false); });
  guests.addEventListener('change', () => update(false));
  $('#vfSeason').addEventListener('change', e => { st.season = e.target.value; update(); });
  $('#vfRain').addEventListener('change', e => { st.rain = e.target.checked; update(); });
  $('#vfSort').addEventListener('change', e => { st.sort = e.target.value; update(); });
  grid.addEventListener('click', e => {
    const f = e.target.closest('[data-fix]'); if (!f) return;
    ({ guests: () => setGuests(f.dataset.v), rain: () => { st.rain = false; $('#vfRain').checked = false; }, season: () => { st.season = ''; $('#vfSeason').value = ''; }, styles: () => st.styles.clear() })[f.dataset.fix]();
    update();
  });
  count.addEventListener('click', e => { if (e.target.closest('[data-reset]')) $('#vfReset').click(); });
  $('#vfReset').addEventListener('click', () => { st.styles.clear(); st.season = ''; st.rain = false; st.sort = 'match'; $('#vfSeason').value = ''; $('#vfRain').checked = false; $('#vfSort').value = 'match'; setGuests(100); update(); });

  // phone: controls live in a bottom sheet
  const mq = matchMedia('(max-width:860px)'), controls = $('#vfControls');
  const place = () => { (mq.matches ? $('#vfSheetBody') : $('#vfBar')).prepend(controls); };
  mq.addEventListener('change', place); place();
  $('#vfOpenSheet').addEventListener('click', () => UI.openModal('vfSheet'));

  // map <-> cards
  const hl = (id, on) => { $(`.vpin[data-pin="${id}"]`)?.classList.toggle('on', on); $('#vc-' + id)?.classList.toggle('hl', on); };
  stage.addEventListener('mouseover', e => { const p = e.target.closest('.vpin'); if (p) hl(p.dataset.pin, true); });
  stage.addEventListener('mouseout', e => { const p = e.target.closest('.vpin'); if (p) hl(p.dataset.pin, false); });
  stage.addEventListener('focusin', e => { const p = e.target.closest('.vpin'); if (p) hl(p.dataset.pin, true); });
  stage.addEventListener('focusout', e => { const p = e.target.closest('.vpin'); if (p) hl(p.dataset.pin, false); });
  stage.addEventListener('click', e => {
    const p = e.target.closest('.vpin'); if (!p) return; const c = $('#vc-' + p.dataset.pin), v = V.find(x => x.id === p.dataset.pin);
    if (c.hidden) { toast(`${v.name} is hidden by your filters`, 'info'); return; }
    c.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
    setTimeout(() => c.querySelector('.vc-cmp').focus({ preventScroll: true }), reduce ? 0 : 500);
  });
  grid.addEventListener('mouseover', e => { const c = e.target.closest('.vc'); if (c) $(`.vpin[data-pin="${c.dataset.id}"]`)?.classList.add('on'); });
  grid.addEventListener('mouseout', e => { const c = e.target.closest('.vc'); if (c && !c.contains(e.relatedTarget)) $(`.vpin[data-pin="${c.dataset.id}"]`)?.classList.remove('on'); });

  // compare
  const tray = $('#cmpTray');
  function renderTray() {
    tray.hidden = !cmp.size; document.body.classList.toggle('has-tray', !!cmp.size);
    const sel = [...cmp].map(id => V.find(v => v.id === id));
    $('#cmpSlots').innerHTML = [0, 1, 2].map(i => sel[i] ? `<span class="pb-slot"><img src="img/${sel[i].img}-900.webp" alt="${esc(sel[i].name)}" width="46" height="46"><button type="button" data-rm="${sel[i].id}" aria-label="Remove ${esc(sel[i].name)} from compare">${ic('x')}</button></span>` : `<span class="pb-slot" aria-hidden="true"></span>`).join('');
    $('#cmpLbl').innerHTML = `Compare ${cmp.size} of 3<small>${cmp.size < 2 ? 'Pick at least one more' : 'Ready when you are'}</small>`;
    $('#cmpGo').disabled = cmp.size < 2;
    $$('.vc-cmp').forEach(b => { const on = cmp.has(b.dataset.cmp); b.setAttribute('aria-pressed', on); b.innerHTML = ic(on ? 'check' : 'plus') + `<span>${on ? 'Comparing' : 'Compare'}</span>`; });
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('.vc-cmp'); if (!b) return; const id = b.dataset.cmp;
    if (cmp.has(id)) cmp.delete(id); else if (cmp.size >= 3) { toast('You can compare up to 3 venues', 'info'); return; } else cmp.add(id);
    renderTray();
  });
  $('#cmpSlots').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { cmp.delete(b.dataset.rm); renderTray(); } });
  $('#cmpClear').addEventListener('click', () => { cmp.clear(); renderTray(); });
  $('#cmpGo').addEventListener('click', () => {
    const sel = [...cmp].map(id => V.find(v => v.id === id));
    const minFee = Math.min(...sel.map(v => v.fee)), maxCap = Math.max(...sel.map(v => v.cap)), minDrive = Math.min(...sel.map(v => v.drive));
    const rows = [
      ['', v => `<img src="img/${v.img}-900.webp" alt="${esc(v.alt)}" width="900" height="600"><b>${v.name}</b>`, 'ch'],
      ['Style', v => `${v.style}, ${v.io.toLowerCase()}`],
      ['Area', v => v.area],
      ['Drive from downtown', v => `<span class="${v.drive === minDrive ? 'best' : ''}">${drive(v.drive)}</span>`],
      ['Seated capacity', v => `<span class="${v.cap === maxCap ? 'best' : ''}">${v.cap}</span>`],
      [`Fits ${st.guests} guests?`, v => v.cap >= st.guests ? `<span class="chip ok">${ic('check')}Yes</span>` : `<span class="chip err">${ic('x')}Seats ${v.cap}</span>`],
      ['Venue fee from', v => `<span class="${v.fee === minFee ? 'best' : ''}">${money(v.fee)}</span>`],
      ['Price band', v => '$'.repeat(band(v.fee))],
      ['Rain plan', v => v.rainTxt],
      ['Best seasons', v => v.seasons.map(sName).join(', ')],
      ['Included', v => `<ul>${v.inc.map(i => `<li>${i}</li>`).join('')}</ul>`],
      ['Planner note', v => `<em>${v.note}</em>`]
    ];
    const t = $('#cmpTable'); t.style.setProperty('--n', sel.length);
    t.setAttribute('role', 'table'); t.setAttribute('aria-label', 'Venue comparison');
    t.innerHTML = rows.map(([h, f, cls]) => `<div class="rh ${cls || ''}" role="rowheader">${h}</div>` + sel.map(v => `<div class="${cls || ''}" role="cell">${f(v)}</div>`).join('')).join('');
    UI.openModal('cmpDlg');
  });

  // season strip
  const M = [['Jan', 62, ''], ['Feb', 66, ''], ['Mar', 73, 'bloom'], ['Apr', 80, 'peak'], ['May', 87, 'peak'], ['Jun', 93, 'hot'], ['Jul', 97, 'hot'], ['Aug', 98, 'hot'], ['Sep', 91, 'hot'], ['Oct', 82, 'peak'], ['Nov', 71, 'peak'], ['Dec', 63, '']];
  $('#vsMonths').innerHTML = M.map(([m, t, c]) => `<div class="vs-m ${c}" aria-hidden="true"><span class="t">${t}°</span><span class="b" style="--h:${Math.round((t - 45) / 55 * 100)}"></span><span class="l">${m}</span></div>`).join('');

  fillRange(guests); render(); renderTray();
}

/* =========================================================== VENDORS */
function vendors() {
  const CATS = [
    { id: 'photo', name: 'Photo & video', icon: 'camera', img: 'first-dance', c: '#5566c4', blurb: 'Austin photographers average about $3,000. Most couples book 8 hours plus a second shooter.' },
    { id: 'florals', name: 'Florals', icon: 'flower', img: 'bouquet', c: '#a8604c', blurb: 'Local florists average about $2,800. Seasonal, Texas-grown stems stretch every dollar further.' },
    { id: 'music', name: 'Music', icon: 'music', img: 'band', c: '#6b2233', blurb: 'Bands average about $4,500 and DJs about $1,800. Many couples pair a string trio with a DJ.' },
    { id: 'cake', name: 'Cake & dessert', icon: 'cake', img: 'cake', c: '#c9ac6e', blurb: 'Cakes run $5 to $12 a slice. A small display cake plus sheet cake in the kitchen saves a lot.' },
    { id: 'beauty', name: 'Hair & makeup', icon: 'dress', img: null, c: '#e3b8ab', blurb: 'Expect $150 to $250 per person on site, plus a trial a month or two before.' },
    { id: 'rentals', name: 'Rentals', icon: 'table', img: null, c: '#56705a', blurb: 'Tables, linens, lounge pieces and tents. Summer tents need sidewalls and fans.' },
    { id: 'stationery', name: 'Stationery', icon: 'envelope', img: 'stationery', c: '#9fb39b', blurb: 'Save-the-dates, invitations and day-of paper. Order invitations four to five months out.' },
    { id: 'officiant', name: 'Officiants', icon: 'rings', img: null, c: '#3f4fa8', blurb: 'Every one of these officiants writes a ceremony around your story, in any faith or none.' },
    { id: 'transport', name: 'Transportation', icon: 'car', img: null, c: '#3a4a43', blurb: 'Shuttles keep Hill Country guests safe on dark roads. Plan one seat per two out-of-town guests.' }
  ];
  const D = [
    ['photo', 'Hazel & Field Photo', 'Documentary photography', 4200, .3, ['Documentary', 'Film + digital', 'Second shooter'], 'They catch the in-between moments, like a grandmother fixing a collar before the aisle.'],
    ['photo', 'Northlight Films', 'Wedding films', 3600, .35, ['Cinematic', 'Same-day edit', 'Audio of vows'], 'Their highlight films feel like short documentaries, not music videos.'],
    ['photo', 'Juniper Moon Studio', 'Photography', 2800, .3, ['Bright + airy', 'Elopements', 'Shy couples'], 'Best value on our list for 6-hour coverage, and wonderful with people who hate posing.'],
    ['photo', 'Cedar & Silver', 'Photo and film team', 6400, .3, ['Photo + film', 'Two crews', 'Drone where allowed'], 'One team for photo and film means one timeline and nobody in each other\u2019s shot.'],
    ['florals', 'Wild Iris Floral Studio', 'Garden-style florals', 3500, .25, ['Garden', 'Installations', 'Seasonal'], 'Priya builds with what is blooming locally, so your flowers look like the month you married in.'],
    ['florals', 'Petal Street Flowers', 'Modern, minimal florals', 2200, .3, ['Modern', 'Sculptural', 'Small weddings'], 'Bold single-variety arrangements that look expensive on a sensible budget.'],
    ['florals', 'Sage & Stem', 'Sustainable florals', 2800, .25, ['Foam-free', 'Local growers', 'Dried + fresh'], 'No floral foam, compostable everything, and they take the flowers to a hospice the next morning.'],
    ['music', 'The Blue Hour Band', '7-piece live band', 5800, .25, ['Soul + Motown', 'Horns', 'Ceremony trio'], 'They have never lost a dance floor at one of our weddings. Not once in six years.'],
    ['music', 'DJ Marisol Vega', 'DJ and MC', 1800, .3, ['Open format', 'Bilingual MC', 'Uplighting'], 'She reads a room like a good host and MCs in English and Spanish without missing a beat.'],
    ['music', 'Riverbend String Quartet', 'Ceremony and cocktail hour', 1100, .25, ['Classical', 'Pop covers', 'Duo or quartet'], 'They will learn your song for the aisle, even if it is a video game theme.'],
    ['music', 'Honky Tonk Heirlooms', 'Country dance band', 3900, .25, ['Two-step', 'Western swing', 'Dance lessons'], 'They teach your guests the two-step in the first set. Grandparents love it.'],
    ['cake', 'Bramble Bakehouse', 'Tiered cakes', 650, .5, ['Buttercream', 'Pressed flowers', 'Gluten-free'], 'Not too sweet, beautifully decorated, and the lemon-lavender is worth the tasting alone.'],
    ['cake', 'Sugar Mill P\u00e2tisserie', 'Dessert tables', 1200, .5, ['Macarons', 'Mini pies', 'Dessert bar'], 'For couples who would rather have twelve small desserts than one big cake.'],
    ['cake', 'The Donut Hour', 'Late-night donut cart', 900, .5, ['Made to order', 'Food cart', 'Vegan option'], 'Hot donuts at 10 pm. You will see more phones out than during the first dance.'],
    ['beauty', 'Glow Room ATX', 'On-site hair and makeup', 1400, .3, ['On-site team', 'Airbrush', 'Textured hair'], 'Calm, fast and kind. They keep the morning on schedule without anyone feeling rushed.'],
    ['beauty', 'Mirror & Muse Beauty', 'Natural makeup', 900, .3, ['Natural look', 'Small parties', 'Touch-up kits'], 'For people who want to look like themselves on a very good day.'],
    ['beauty', 'Velvet Chair Collective', 'Large wedding parties', 2200, .3, ['Parties of 10+', 'Grooming', 'Every skin tone'], 'A big team that stays on time with big parties, and every artist works across every skin tone and hair texture.'],
    ['rentals', 'Hill Country Rentals', 'Tables, linens, lounge', 2500, .25, ['Farm tables', 'Linens', 'Lounge sets'], 'Clean, on time, and they pick up on Sunday morning instead of midnight.'],
    ['rentals', 'Tent & Timber Co.', 'Sailcloth tents', 6500, .5, ['Sailcloth', 'Sidewalls', 'Fans + heaters'], 'Their summer package includes fans and sidewalls, which you will want from June to September.'],
    ['rentals', 'Mod Lounge ATX', 'Vintage furniture', 1200, .3, ['Vintage', 'Lounge', 'Bars + backdrops'], 'A velvet sofa and a brass bar cart turn a cocktail hour into a living room.'],
    ['stationery', 'Paper & Press Co.', 'Letterpress invitations', 1600, .5, ['Letterpress', 'Custom maps', 'Wax seals'], 'Eli draws a custom map of your venue that guests keep on the fridge for years.'],
    ['stationery', 'Inkwell & Oak', 'Calligraphy and signage', 650, .5, ['Calligraphy', 'Seating charts', 'Place cards'], 'Hand-lettered seating charts that make guests stop and look for their name twice.'],
    ['stationery', 'Daydream Print Studio', 'Printed + digital suites', 900, .5, ['Budget-friendly', 'Online RSVPs', 'Quick turnaround'], 'Pretty paper and a matching RSVP site, at a price that leaves room for everything else.'],
    ['officiant', 'Rev. Lena Whitfield', 'Non-denominational', 650, .25, ['Custom ceremony', 'Interfaith', 'Rehearsal included'], 'She interviews you both separately, then writes a ceremony that makes your friends cry.'],
    ['officiant', 'Carlos Ibarra Ceremonies', 'Bilingual officiant', 750, .25, ['Bilingual', 'Cultural traditions', 'Lazo + arras'], 'Fluent in English, Spanish and blended family dynamics. Lazo and arras done right.'],
    ['officiant', 'Hill Country Celebrants', 'Short and sweet ceremonies', 500, .25, ['15 minutes', 'Elopements', 'Weekdays'], 'Warm, quick and legal. Perfect if you want the party to start sooner.'],
    ['transport', 'Lone Star Shuttles', 'Guest shuttles', 1400, .25, ['24-seat', 'Hotel loops', 'Late runs'], 'Drivers who know every unmarked ranch gate between Austin and Dripping Springs.'],
    ['transport', 'Silver Spur Vintage Cars', 'Getaway cars', 750, .5, ['Vintage', 'Photo stop', 'Chauffeur'], 'A 1962 convertible for the exit photo, with a driver in a bow tie.'],
    ['transport', 'ATX Party Trolley', 'Trolley for the wedding party', 1100, .3, ['Trolley', '30 seats', 'Bar crawl ready'], 'Gets the whole wedding party from photos to the reception, singing.']
  ].map(([cat, name, spec, price, dep, tags, why], i) => ({ id: 'vd' + i, cat, name, spec, price, dep, tags, why, ini: name.replace(/^(Rev\.|The|DJ)\s/, '').split(/[\s&]+/).filter(w => /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join('') }));
  const cat = id => CATS.find(c => c.id === id);
  const av = (v, cls = '') => `<span class="pb-av ${cls}" style="--c:${cat(v.cat).c}" aria-hidden="true">${v.ini}</span>`;
  const st = { cat: '', q: '', b: '' };
  const saved = store.get('team', null);
  let team = { ...(saved?.team || {}) };
  const inBand = p => !st.b || (st.b === 'lo' ? p < 1500 : st.b === 'mid' ? p >= 1500 && p <= 4000 : p > 4000);
  const inQ = v => !st.q || [v.name, v.spec, cat(v.cat).name, ...v.tags, v.why].join(' ').toLowerCase().includes(st.q);

  $('#vdTabs').innerHTML = `<button type="button" class="vd-tab" data-c="" aria-pressed="true">${ic('grid')}All<span class="n"></span></button>` +
    CATS.map(c => `<button type="button" class="vd-tab" data-c="${c.id}" aria-pressed="false">${ic(c.icon)}${c.name}<span class="n"></span></button>`).join('');

  function card(v) {
    const on = team[v.cat] === v.id;
    return `<article class="vdc${on ? ' picked' : ''}" data-v="${v.id}">
      <div class="vdc-top">${av(v)}<div><h4>${v.name}</h4><p class="spec">${v.spec}</p></div></div>
      <div class="tags">${v.tags.map(t => `<span class="chip">${t}</span>`).join('')}</div>
      <p class="why">${v.why}</p>
      <div class="vdc-foot"><div class="vdc-price"><small>From</small><b>${money(v.price)}</b><span>${Math.round(v.dep * 100)}% deposit to book</span></div>
      <button type="button" class="vdc-add" data-add="${v.id}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(v.name)} ${on ? 'from' : 'to'} your team">${ic(on ? 'check' : 'plus')}${on ? 'On your team' : 'Add to team'}</button></div>
    </article>`;
  }
  function render() {
    const list = D.filter(v => inQ(v) && inBand(v.price));
    $$('#vdTabs .vd-tab').forEach(b => { const n = list.filter(v => !b.dataset.c || v.cat === b.dataset.c).length; b.querySelector('.n').textContent = n; b.classList.toggle('zero', !n); b.setAttribute('aria-pressed', b.dataset.c === st.cat); });
    const shown = list.filter(v => !st.cat || v.cat === st.cat);
    const cats = CATS.filter(c => shown.some(v => v.cat === c.id));
    $('#vdCount').innerHTML = `<b>${shown.length}</b> ${shown.length === 1 ? 'vendor' : 'vendors'}`;
    if (!shown.length) {
      const what = [st.q && `\u201c${esc(st.q)}\u201d`, st.cat && cat(st.cat).name.toLowerCase(), st.b && $(`#vdBudget [data-b="${st.b}"]`).textContent.toLowerCase()].filter(Boolean).join(', ');
      $('#vdList').innerHTML = `<div class="pb-empty"><span class="ibox">${ic('search')}</span><h3 class="h3">Nothing matches ${what}</h3><p>We may still know someone. Clear a filter, or ask us and we will make an introduction.</p><div class="row">${st.q ? '<button class="btn sm lark" type="button" data-clr="q">Clear search</button>' : ''}${st.b ? '<button class="btn sm ghost" type="button" data-clr="b">Any price</button>' : ''}${st.cat ? '<button class="btn sm ghost" type="button" data-clr="cat">All categories</button>' : ''}</div></div>`;
      return;
    }
    $('#vdList').innerHTML = cats.map(c => {
      const vs = shown.filter(v => v.cat === c.id);
      return `<section class="vd-group" aria-labelledby="g-${c.id}">
        <div class="vd-ghead"><div class="txt"><span class="ibox" style="background:color-mix(in oklab,${c.c} 14%,#fff);color:${c.c}">${ic(c.icon)}</span><div><h3 id="g-${c.id}">${c.name}</h3><p>${c.blurb}</p></div></div>
        ${c.img ? `<div class="img">${img(c.img, '', '300px')}</div>` : `<div class="img pattern" style="--c:${c.c}" aria-hidden="true"><span>${ic(c.icon)}</span></div>`}</div>
        <div class="vd-grid">${vs.map(card).join('')}</div></section>`;
    }).join('');
  }
  const rerender = () => vt(render);
  $('#vdTabs').addEventListener('click', e => { const b = e.target.closest('.vd-tab'); if (!b) return; st.cat = b.dataset.c; rerender(); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); });
  let qT; $('#vdSearch').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { st.q = e.target.value.trim().toLowerCase(); render(); }, 120); });
  $('#vdBudget').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.b = b.dataset.b; $$('#vdBudget button').forEach(x => x.setAttribute('aria-pressed', x === b)); rerender(); });
  $('#vdList').addEventListener('click', e => {
    const c = e.target.closest('[data-clr]');
    if (c) { const k = c.dataset.clr; st[k] = ''; if (k === 'q') $('#vdSearch').value = ''; if (k === 'b') $$('#vdBudget button').forEach(x => x.setAttribute('aria-pressed', x.dataset.b === '')); rerender(); return; }
    const a = e.target.closest('[data-add]'); if (!a) return;
    const v = D.find(x => x.id === a.dataset.add), prev = team[v.cat] && D.find(x => x.id === team[v.cat]);
    if (team[v.cat] === v.id) { delete team[v.cat]; toast(`${v.name} removed from your team`, 'minus'); }
    else { team[v.cat] = v.id; toast(prev ? `Swapped ${prev.name} for ${v.name}` : `${v.name} added to your team`, 'heart'); }
    // refresh the cards of this category in place
    $$(`.vdc`).forEach(el => { const x = D.find(d => d.id === el.dataset.v); if (x.cat === v.cat) el.outerHTML = card(x); });
    $(`[data-add="${v.id}"]`)?.focus({ preventScroll: true });
    renderTeam(true);
  });

  // team dock + drawer
  let savedAt = saved?.at || 0, savedJSON = JSON.stringify(saved?.team || {});
  function renderTeam(fromAdd) {
    const picks = CATS.map(c => team[c.id] && D.find(v => v.id === team[c.id])).filter(Boolean);
    const total = picks.reduce((s, v) => s + v.price, 0), dep = picks.reduce((s, v) => s + v.price * v.dep, 0);
    $('#vdDockAvs').innerHTML = picks.length ? picks.slice(0, 5).map(v => av(v)).join('') + (picks.length > 5 ? `<span class="pb-av" style="--c:#66736d">+${picks.length - 5}</span>` : '') : [0, 1, 2].map(() => `<span class="empty">${ic('plus')}</span>`).join('');
    $('#vdDockTitle').textContent = picks.length ? `Your team: ${picks.length} of ${CATS.length}` : 'Build your team';
    const sub = $('#vdDockSub');
    if (picks.length) { if (!sub.querySelector('b')) sub.innerHTML = '<b class="pb-pop" style="display:inline;font-size:inherit"></b> estimated'; tween(sub.querySelector('b'), total); if (fromAdd) bump(sub.querySelector('b')); }
    else sub.textContent = 'One per category';
    $('#vdDock').setAttribute('aria-label', picks.length ? `Review your vendor team, ${picks.length} picked, about ${money(total)}` : 'Build your vendor team');
    tween($('#tmTotal'), total); tween($('#tmDep'), dep);
    $('#tmList').innerHTML = CATS.map(c => {
      const v = team[c.id] && D.find(x => x.id === team[c.id]);
      return v ? `<li class="tm-row">${av(v)}<div><b>${v.name}</b><span>${c.name}</span></div><div class="row" style="--gap:4px;flex-wrap:nowrap"><span class="amt">${money(v.price)}<small>${money(v.price * v.dep)} deposit</small></span><button class="rm" type="button" data-rmv="${c.id}" aria-label="Remove ${esc(v.name)}">${ic('trash')}</button></div></li>`
        : `<li class="tm-row open"><span class="slot" aria-hidden="true">${ic(c.icon)}</span><div><b>${c.name}</b><span>Not chosen yet</span></div><a href="#directory" data-browse="${c.id}">Browse</a></li>`;
    }).join('');
    const dirty = JSON.stringify(team) !== savedJSON, s = $('#tmSaved');
    s.classList.toggle('ok', !dirty && !!savedAt);
    s.querySelector('span').textContent = dirty ? (savedAt ? 'Unsaved changes' : 'Not saved yet') : savedAt ? `Saved ${new Date(savedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Not saved yet';
    $('#tmSave').disabled = !dirty;
  }
  $('#vdDock').addEventListener('click', () => UI.openModal('vdDrawer'));
  $('#tmList').addEventListener('click', e => {
    const r = e.target.closest('[data-rmv]'); if (r) { const c = r.dataset.rmv; delete team[c]; render(); renderTeam(); return; }
    const b = e.target.closest('[data-browse]'); if (b) { e.preventDefault(); UI.closeModal('vdDrawer'); st.cat = b.dataset.browse; render(); $('#directory').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
  });
  $('#tmSave').addEventListener('click', () => { savedAt = Date.now(); savedJSON = JSON.stringify(team); store.set('team', { team, at: savedAt }); renderTeam(); toast('Team saved in this browser', 'heart'); });
  $('#tmClear').addEventListener('click', () => { if (!Object.keys(team).length) return; team = {}; render(); renderTeam(); toast('Cleared. Your saved team stays until you save again', 'info'); });

  // dock appears once you are past the hero
  const dock = $('#vdDock'), hero = $('.vd-hero');
  if (hero && 'IntersectionObserver' in window) { dock.classList.add('away'); new IntersectionObserver(([e]) => dock.classList.toggle('away', e.isIntersecting && !Object.keys(team).length), { threshold: .35 }).observe(hero); }
  render(); renderTeam();
}

/* =========================================================== CATERING */
function catering() {
  const STYLES = [
    { id: 'plated', name: 'Plated', icon: 'plate', rate: 105, lo: 90, hi: 130, desc: 'Every guest is served a composed plate at the same time, usually with a choice of two or three mains collected on the RSVP.',
      pros: ['The most formal, calm pace', 'Easy to control portions and cost', 'Dietary plates go to the right seat'], cons: ['Highest staffing cost', 'Needs entr\u00e9e choices on RSVPs', 'Less mingling during dinner'] },
    { id: 'family', name: 'Family-style', icon: 'users', rate: 96, lo: 85, hi: 110, feature: true, desc: 'Big shared platters passed at each table. Our most requested style in Austin, especially on long farm tables.',
      pros: ['Warm, generous and social', 'Guests try everything', 'Feels like a dinner party'], cons: ['Tables need room for platters', 'More rentals: serving ware', 'Slightly more food per guest'] },
    { id: 'stations', name: 'Stations', icon: 'grid', rate: 100, lo: 85, hi: 120, desc: 'Chef-attended stations around the room: carving, a taco bar, pasta made to order. Guests eat when they want.',
      pros: ['Lots of choice for picky eaters', 'Keeps people moving and talking', 'Great for mixed dietary needs'], cons: ['Lines at peak times', 'Needs floor space', 'Harder to plan toasts around'] },
    { id: 'grazing', name: 'Grazing', icon: 'leaf', rate: 72, lo: 55, hi: 90, desc: 'An abundant, styled table of cheeses, charcuterie, breads, fruit and dips. Best for cocktail-style receptions or as a long cocktail hour.',
      pros: ['Beautiful and photogenic', 'Relaxed, no set dinner time', 'Lower staffing'], cons: ['Not a full dinner for most guests', 'Texas heat limits outdoor time', 'Pair with a late-night bite'] },
    { id: 'trucks', name: 'Food trucks', icon: 'car', rate: 42, lo: 30, hi: 58, desc: 'Austin does food trucks better than anywhere. Two or three trucks parked at the venue, each cooking to order.',
      pros: ['Very Austin and very fun', 'Lowest cost per guest', 'Food is hot and fresh'], cons: ['Venue must allow trucks and power', 'Lines without a ticket system', 'You still rent plates and tables'] }
  ];
  const ADDS = [
    { id: 'tacos', name: 'Late-night tacos', icon: 'clock', rate: 9, per: 'guest' },
    { id: 'cake', name: 'Cake cutting', icon: 'cake', rate: 3.5, per: 'guest' },
    { id: 'cocktails', name: 'Two signature cocktails', icon: 'glass', rate: 7, per: 'adult' },
    { id: 'coffee', name: 'Coffee and dessert bar', icon: 'heart', rate: 6, per: 'guest' }
  ];
  const BARS = [
    { id: 'none', name: 'No bar', rate: 0, note: 'Venue or you supply it' },
    { id: 'beer', name: 'Beer and wine', rate: 26, note: '$26 per adult' },
    { id: 'full', name: 'Full bar', rate: 38, note: '$38 per adult' }
  ];
  const DIET = [
    { id: 'veg', name: 'Vegetarian', c: 'var(--sage)', v: 14 },
    { id: 'vegan', name: 'Vegan', c: 'var(--sage-d)', v: 5 },
    { id: 'gf', name: 'Gluten-free', c: 'var(--champ)', v: 8 },
    { id: 'kids', name: 'Kids (under 12)', c: 'var(--blush)', v: 6 }
  ];
  const SVC = .2, TAX = .0825;

  // style ledger
  const SC = [20, 140], pos = n => ((n - SC[0]) / (SC[1] - SC[0]) * 100).toFixed(1);
  $('#ctStyles').innerHTML = STYLES.map(s => `<article class="ct-style reveal${s.feature ? ' feature' : ''}">
    <span class="ibox${s.feature ? ' champ' : ''}">${ic(s.icon)}</span>
    <div><h3>${s.name}</h3>${s.feature ? '<span class="chip champ" style="margin-top:10px">Most popular in Austin</span>' : ''}<p class="desc">${s.desc}</p>
      <div class="ct-range"><div class="lbl"><span>Per guest</span><b>${money(s.lo)} to ${money(s.hi)}</b></div>
      <div class="track" role="img" aria-label="${money(s.lo)} to ${money(s.hi)} per guest, compared with the US average of $80"><i style="left:${pos(s.lo)}%;right:${100 - pos(s.hi)}%"></i><em style="left:${pos(80)}%" title="US average, $80"></em></div></div></div>
    <div class="pcw"><p class="ct-pc-h">Why couples choose it</p><ul class="ct-pc pro">${s.pros.map(p => `<li>${ic('check')}<span>${p}</span></li>`).join('')}</ul></div>
    <div class="pcw"><p class="ct-pc-h">Worth knowing</p><ul class="ct-pc con">${s.cons.map(p => `<li>${ic('info')}<span>${p}</span></li>`).join('')}</ul></div>
  </article>`).join('') + `<p class="small" style="margin-top:14px;display:flex;gap:8px;align-items:center"><span style="width:2px;height:14px;background:var(--merlot);border-radius:2px;display:inline-block"></span>The red mark is the US average of $80 per guest.</p>`;

  // builder controls
  $('#ctStyleTiles').innerHTML = STYLES.map(s => `<div class="tile"><input type="radio" name="ctStyle" id="cs-${s.id}" value="${s.id}"${s.id === 'family' ? ' checked' : ''}><label for="cs-${s.id}">${ic(s.icon)}<span>${s.name}</span><span class="pr">${money(s.rate)} per guest</span></label></div>`).join('');
  $('#ctAdds').innerHTML = ADDS.map(a => `<div class="tile"><input type="checkbox" id="ca-${a.id}" value="${a.id}"${a.id === 'tacos' ? ' checked' : ''}><label for="ca-${a.id}">${ic(a.icon)}<span>${a.name}<small>$${a.rate % 1 ? a.rate.toFixed(2) : a.rate} per ${a.per}</small></span><span class="chk" aria-hidden="true">${ic('check')}</span></label></div>`).join('');
  $('#ctBar').innerHTML = BARS.map(b => `<div class="tile"><input type="radio" name="ctBar" id="cb-${b.id}" value="${b.id}"${b.id === 'beer' ? ' checked' : ''}><label for="cb-${b.id}">${ic(b.id === 'none' ? 'x' : 'glass')}<span>${b.name}</span><span class="pr">${b.note}</span></label></div>`).join('');
  $('#ctDiet').innerHTML = DIET.map(d => `<div><label for="cd-${d.id}"><i style="background:${d.c}"></i>${d.name}</label><span class="pb-step"><button type="button" data-step="-1" data-for="cd-${d.id}" aria-label="Fewer ${d.name.toLowerCase()}">${ic('minus')}</button><input type="number" inputmode="numeric" id="cd-${d.id}" min="0" max="300" value="${d.v}"><button type="button" data-step="1" data-for="cd-${d.id}" aria-label="More ${d.name.toLowerCase()}">${ic('plus')}</button></span></div>`).join('');
  $('#ctMixKey').innerHTML = `<span><i style="background:var(--lark)"></i>Standard <b id="mixStd">0</b></span>` + DIET.map(d => `<span><i style="background:${d.c}"></i>${d.name.replace(' (under 12)', '')} <b data-mk="${d.id}">0</b></span>`).join('');

  const guests = $('#ctGuests'), form = $('#ctForm');
  const pre = +new URLSearchParams(location.search).get('guests'); if (pre >= 20 && pre <= 300) guests.value = Math.round(pre / 5) * 5;
  const diet = () => Object.fromEntries(DIET.map(d => [d.id, Math.max(0, +$('#cd-' + d.id).value || 0)]));
  // keep the dietary counts inside the guest count
  function clampDiet(changed) {
    const g = +guests.value, d = diet(); let sum = Object.values(d).reduce((a, b) => a + b, 0);
    if (sum <= g) return;
    if (changed) { d[changed] = Math.max(0, g - (sum - d[changed])); $('#cd-' + changed).value = d[changed]; return; }
    const order = DIET.map(x => x.id).reverse();
    for (const k of order) { if (sum <= g) break; const cut = Math.min(d[k], sum - g); d[k] -= cut; sum -= cut; $('#cd-' + k).value = d[k]; }
  }
  const lines = $('#rcLines');
  function setLines(arr) {
    const keep = new Set(arr.map(l => l.k));
    $$('li', lines).forEach(li => { if (!keep.has(li.dataset.k)) li.remove(); });
    arr.forEach((l, i) => {
      let li = lines.querySelector(`[data-k="${l.k}"]`);
      if (!li) { li = document.createElement('li'); li.dataset.k = l.k; li.innerHTML = '<span><span class="lb"></span><small></small></span><b></b>'; }
      li.className = l.cls || '';
      li.querySelector('.lb').textContent = l.label; li.querySelector('small').textContent = l.sub || '';
      if (lines.children[i] !== li) lines.insertBefore(li, lines.children[i] || null);
      tween(li.querySelector('b'), l.amt, n => money(n), 380);
    });
  }
  function calc() {
    const g = +guests.value; fillRange(guests);
    $('#ctGuestsOut').innerHTML = `${g}<small>guests</small>`;
    const s = STYLES.find(x => x.id === form.ctStyle.value), bar = BARS.find(x => x.id === form.ctBar.value);
    const d = diet(), kids = Math.min(d.kids, g), adults = g - kids;
    const L = [{ k: 'food', label: `Dinner, ${s.name.toLowerCase()}`, sub: `${adults} adults \u00d7 ${money(s.rate)}`, amt: adults * s.rate }];
    if (kids) L.push({ k: 'kids', label: 'Kids meals', sub: `${kids} \u00d7 $${(s.rate / 2) % 1 ? (s.rate / 2).toFixed(2) : s.rate / 2}`, amt: kids * s.rate / 2 });
    ADDS.forEach(a => { if ($('#ca-' + a.id).checked) { const n = a.per === 'adult' ? adults : g; L.push({ k: a.id, label: a.name, sub: `${n} \u00d7 $${a.rate.toFixed(2)}`, amt: n * a.rate }); } });
    if (bar.rate) L.push({ k: 'bar', label: bar.name, sub: `${adults} adults \u00d7 ${money(bar.rate)}, 4 hours`, amt: adults * bar.rate });
    const sub = L.reduce((t, l) => t + l.amt, 0), svc = sub * SVC, tax = (sub + svc) * TAX, total = sub + svc + tax;
    L.push({ k: 'sub', label: 'Subtotal', amt: sub, cls: 'sum' }, { k: 'svc', label: 'Service charge, 20%', sub: 'Labor and overhead, not a tip', amt: svc, cls: 'muted' }, { k: 'tax', label: 'Texas sales tax, 8.25%', sub: 'On food, bar and service charge', amt: tax, cls: 'muted' });
    setLines(L);
    tween($('#rcTotal'), total); tween($('#rcPer'), total / g, n => money(n));
    tween($('#ctMiniTotal'), total); $('#ctMiniSub').textContent = `${money(total / g)} per guest, ${g} guests`;
    $('#rcSub').textContent = `${s.name} for ${g} guests`;
    $('#rcSend').href = `contact.html?guests=${g}&catering=${s.id}`;
    // dietary mix bar
    const std = Math.max(0, g - Object.values(d).reduce((a, b) => a + b, 0));
    $('#ctMix').innerHTML = `<i style="width:${std / g * 100}%;background:var(--lark)"></i>` + DIET.map(x => `<i style="width:${d[x.id] / g * 100}%;background:${x.c}"></i>`).join('');
    $('#mixStd').textContent = std; DIET.forEach(x => { $(`[data-mk="${x.id}"]`).textContent = d[x.id]; });
  }
  form.addEventListener('input', e => { if (e.target.id?.startsWith('cd-')) clampDiet(e.target.id.slice(3)); if (e.target === guests) clampDiet(); calc(); });
  form.addEventListener('change', e => { if (e.target.id?.startsWith('cd-')) { e.target.value = Math.max(0, Math.round(+e.target.value || 0)); clampDiet(e.target.id.slice(3)); calc(); } });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return; const inp = $('#' + b.dataset.for);
    inp.value = Math.max(0, (+inp.value || 0) + +b.dataset.step); clampDiet(b.dataset.for.slice(3)); calc();
  });
  clampDiet(); calc();
  // phone: a mini total follows you through the form until the receipt is on screen
  if ('IntersectionObserver' in window) {
    const vis = { form: false, rc: false }, mini = $('#ctMini');
    const io = new IntersectionObserver(es => { es.forEach(e => { vis[e.target === form ? 'form' : 'rc'] = e.isIntersecting; }); mini.classList.toggle('away', !(vis.form && !vis.rc)); });
    io.observe(form); io.observe($('.ct-receipt'));
  }

  // sample menus (accessible tabs)
  const MENUS = [
    { id: 'smoke', name: 'Smoke & Sage Catering', kind: 'Texas smokehouse, dressed up', from: 'Family-style from $96', tag: 'Post oak, slow smoke, and plenty of good sides',
      courses: [['Passed', [['Brisket burnt ends on jalape\u00f1o cornbread', 'pickled red onion'], ['Burrata crostini', 'Fredericksburg peach, basil'], ['Elote cups', 'cotija, lime, chile']]], ['To share', [['Heirloom tomato and stone fruit salad', 'whipped feta, mint'], ['Oak-smoked beef tenderloin', 'horseradish cr\u00e8me fra\u00eeche'], ['Gulf redfish', 'lemon brown butter, capers'], ['Wild mushroom risotto', 'vegetarian, can be made vegan']]], ['Sides', [['Charred broccolini', 'chile crisp'], ['Green chile mac and cheese', '']]], ['Late night', [['Breakfast tacos', 'egg, potato, bacon or poblano']]]] },
    { id: 'marea', name: 'Marea Cocina Costera', kind: 'Mexican coastal', from: 'Stations from $92', tag: 'The Gulf and the Pacific coast, cooked over fire',
      courses: [['Passed', [['Tuna tostada', 'chipotle aioli, avocado'], ['Shrimp aguachile', 'cucumber, serrano, lime'], ['Hongos al pastor taquito', 'vegan']]], ['Stations', [['Pescado zarandeado', 'whole grilled snapper, red and green adobo'], ['Pollo en mole negro', 'sesame, warm tortillas'], ['Trompo al pastor', 'pineapple, salsa verde, carved to order'], ['Esquites and frijoles charros', '']]], ['Sweet', [['Churros', 'cajeta and chocolate'], ['Tres leches', 'coconut, toasted meringue']]], ['Late night', [['Quesabirria tacos', 'with consom\u00e9 to dip']]]] },
    { id: 'field', name: 'Fieldhouse Table', kind: 'Farm to table', from: 'Plated from $108', tag: 'Whatever Pecan Creek Farm picked that week',
      courses: [['First', [['Little gem salad', 'green goddess, radish, seeds'], ['Sourdough and cultured butter', 'honey from the farm']]], ['Main, choose one', [['Coffee-rubbed short rib', 'smoked carrot pur\u00e9e, gremolata'], ['Roast chicken', 'salsa verde, crispy potatoes'], ['Butternut squash agnolotti', 'brown butter, sage, vegetarian']]], ['Dessert', [['Peach and olive oil cake', 'buttermilk ice cream']]], ['Late night', [['Mini kolaches', 'sausage, jalape\u00f1o and cheese, fruit']]]] }
  ];
  $('#ctMtabs').innerHTML = MENUS.map((m, i) => `<button type="button" class="ct-mtab" role="tab" id="mt-${m.id}" aria-controls="mp-${m.id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><span class="pb-av" style="--c:${['#6b2233', '#5566c4', '#56705a'][i]}" aria-hidden="true">${m.name.split(' ').filter(w => /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join('')}</span><span><b>${m.name}</b><span>${m.kind}</span></span></button>`).join('');
  $('#ctMenuPanels').innerHTML = MENUS.map((m, i) => `<article class="ct-menu" role="tabpanel" id="mp-${m.id}" aria-labelledby="mt-${m.id}" tabindex="0"${i ? ' hidden' : ''}>
    <p class="mk">${m.from}</p><h3>${m.name}</h3><p class="tag">${m.tag}</p>
    ${m.courses.map(([h, items]) => `<div class="ct-course"><h4>${h}</h4><ul>${items.map(([n, d]) => `<li>${n}${d ? `<small>${d}</small>` : ''}</li>`).join('')}</ul></div>`).join('')}
    <div class="foot"><span class="chip sage">${ic('leaf')}Vegan on request</span><span class="chip champ">${ic('shield')}Gluten-free kitchen protocol</span></div>
  </article>`).join('');
  const tabs = $$('.ct-mtab');
  const sel = t => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const p = $('#' + x.getAttribute('aria-controls')); p.hidden = !on; if (on) { p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); } }); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => sel(t));
    t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); sel(n); } if (e.key === 'Home') { tabs[0].focus(); sel(tabs[0]); } if (e.key === 'End') { tabs.at(-1).focus(); sel(tabs.at(-1)); } });
  });
}
})();
