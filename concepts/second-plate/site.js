(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ic = (n, size) => `<svg class="ic"${size ? ` style="width:${size}px;height:${size}px"` : ''} aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const money = n => '$' + n.toFixed(n % 1 ? 2 : 0);

  /* ---------- mobile menu ---------- */
  const burger = $('#burger'), menu = $('#menu');
  if (burger) burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    burger.innerHTML = ic(open ? 'x' : 'menu');
  });

  /* ---------- products ---------- */
  const P = [
    { id: 'lis', name: 'Lisbon eating guide', note: '48 places, offline map, printable', price: 14, cat: 'guide', img: 'nata', tag: ['book', 'Guide'] },
    { id: 'cdmx', name: 'Mexico City eating guide', note: '61 places, taco crawl route', price: 14, cat: 'guide', img: 'tacos', tag: ['book', 'Guide'] },
    { id: 'tyo', name: 'Tokyo eating guide', note: '55 places, how to order everywhere', price: 14, cat: 'guide', img: 'ramen', tag: ['book', 'Guide'] },
    { id: 'trio', name: 'Three-city printed set', note: 'All three guides, printed and bound', price: 34, cat: 'guide', img: 'guides', tag: ['flame', 'Best seller'], hot: true },
    { id: 'sauce', name: 'Second Plate hot sauce', note: 'Chile de árbol and lime, 5 oz, batch 07', price: 12, cat: 'pantry', img: 'hotsauce', tag: ['flame', 'Back in stock'], hot: true },
    { id: 'pre', name: 'Market Light presets', note: '12 photo presets for phone and desktop', price: 24, cat: 'digital', img: 'souk', sq: 1, tag: ['camera', 'Digital'] }
  ];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const card = p => `<article class="prod" data-cat="${p.cat}">
    <div class="ph"><img src="img/${p.img}${p.sq ? '-sq' : '-900'}.webp" alt="${p.name}" loading="lazy" width="900" height="900"><span class="tag${p.hot ? ' hot' : ''}">${ic(p.tag[0], 15)}${p.tag[1]}</span></div>
    <div class="body"><h3 class="h3">${p.name}</h3><p class="small">${p.note}</p>
    <div class="meta"><span class="price">${money(p.price)}</span><button class="add" data-add="${p.id}" type="button">${ic('bag', 18)}Add to bag</button></div></div></article>`;
  const grid = $('#shopGrid');
  if (grid) grid.innerHTML = P.map(card).join('');
  const teaser = $('#teaser');
  if (teaser) teaser.innerHTML = ['trio', 'sauce', 'pre'].map(i => card(byId[i])).join('');

  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === c));
    const f = c.dataset.f;
    $$('#shopGrid .prod').forEach(p => p.hidden = !(f === 'all' || p.dataset.cat === f));
  }));

  /* ---------- bag ---------- */
  let bag = {};
  try { bag = JSON.parse(localStorage.getItem('sp-bag') || '{}') || {}; } catch (e) { bag = {}; }
  const save = () => { try { localStorage.setItem('sp-bag', JSON.stringify(bag)); } catch (e) {} };
  const drawer = $('#drawer'), scrim = $('#scrim'), bagBtn = $('#bagBtn');
  let lastFocus = null;
  const render = () => {
    const ids = Object.keys(bag).filter(k => byId[k] && bag[k] > 0);
    const n = ids.reduce((a, k) => a + bag[k], 0);
    const cnt = $('#bagCount');
    if (cnt) { cnt.textContent = n; cnt.classList.toggle('on', n > 0); }
    if (bagBtn) bagBtn.setAttribute('aria-label', `Open your bag, ${n} item${n === 1 ? '' : 's'}`);
    const box = $('#bagItems');
    if (!box) return;
    if (!ids.length) {
      box.innerHTML = `<div class="empty">${ic('bag')}<b>Your bag is empty</b><span>Guides, hot sauce and presets live in the shop.</span><a class="btn sm" href="shop.html">Go to the shop</a></div>`;
    } else {
      box.innerHTML = ids.map(k => { const p = byId[k]; return `<div class="line"><img src="img/${p.img}-400.webp" alt=""><div><b>${p.name}</b><div class="qty"><button data-q="${k}" data-d="-1" aria-label="Remove one ${p.name}">−</button><span aria-live="polite">${bag[k]}</span><button data-q="${k}" data-d="1" aria-label="Add one more ${p.name}">+</button></div></div><b>${money(p.price * bag[k])}</b></div>`; }).join('');
    }
    $('#bagTotal').textContent = money(ids.reduce((a, k) => a + byId[k].price * bag[k], 0));
    $('#checkout').disabled = !ids.length;
  };
  const openBag = () => { lastFocus = document.activeElement; drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); $('#bagClose').focus(); };
  const closeBag = () => { drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true'); if (lastFocus) lastFocus.focus(); };
  if (drawer) {
    bagBtn.addEventListener('click', openBag);
    $('#bagClose').addEventListener('click', closeBag);
    scrim.addEventListener('click', closeBag);
    addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('on')) closeBag(); });
    $('#bagItems').addEventListener('click', e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      bag[b.dataset.q] = Math.max(0, (bag[b.dataset.q] || 0) + Number(b.dataset.d));
      if (!bag[b.dataset.q]) delete bag[b.dataset.q];
      save(); render();
    });
    $('#checkout').addEventListener('click', () => { $('#coNote').hidden = false; });
  }
  let tt;
  const toast = msg => { const t = $('#toast'); if (!t) return; $('#toastMsg').textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const id = b.dataset.add; bag[id] = (bag[id] || 0) + 1; save(); render();
    b.classList.add('added'); b.innerHTML = ic('check', 18) + 'Added';
    setTimeout(() => { b.classList.remove('added'); b.innerHTML = ic('bag', 18) + 'Add to bag'; }, 1600);
    toast(`${byId[id].name} is in your bag`);
  });
  render();

  /* ---------- plate passport ---------- */
  const S = [
    { c: 'Lisbon', y: '2026', d: 'Grilled octopus', w: 'Alfama, no menu, ask for the grill', ink: '#2448e0', r: -8 },
    { c: 'Mexico City', y: '2025', d: 'Tacos al pastor', w: 'Roma Norte, the left side of the trompo', ink: '#f0442c', r: 6 },
    { c: 'Tokyo', y: '2025', d: 'Tonkotsu ramen', w: 'Nine seats in Shinjuku, go at 3pm', ink: '#14214d', r: -3, dash: true },
    { c: 'Marrakech', y: '2024', d: 'Lamb tanjia', w: 'Slow-cooked in the hammam ashes', ink: '#f0442c', r: 11 },
    { c: 'Naples', y: '2024', d: 'Pizza fritta', w: 'Fried, folded, eaten standing up', ink: '#1fa37a', r: -12 },
    { c: 'Lima', y: '2024', d: 'Ceviche clásico', w: 'Lunch only, gone by 2pm', ink: '#2448e0', r: 4, dash: true },
    { c: 'Hanoi', y: '2023', d: 'Bún chả', w: 'Charcoal smoke on a tiny stool', ink: '#14214d', r: -6 },
    { c: 'Oaxaca', y: '2023', d: 'Tlayuda', w: 'Night market, extra asiento', ink: '#f0442c', r: 9 }
  ];
  const stampSvg = (s, i) => {
    const id = 'sp' + i, up = s.c.toUpperCase();
    return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><filter id="${id}r"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${i * 7 + 3}"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter><path id="${id}t" d="M 36 100 A 64 64 0 0 1 164 100"/><path id="${id}b" d="M 30 100 A 70 70 0 0 0 170 100"/></defs>
      <g filter="url(#${id}r)" opacity=".93"><g fill="none" stroke="${s.ink}" stroke-width="5">
        <circle cx="100" cy="100" r="92"${s.dash ? ' stroke-dasharray="7 6"' : ''}/><circle cx="100" cy="100" r="80" stroke-width="2.5"/><circle cx="100" cy="100" r="44" stroke-width="2.5"/></g>
      <text fill="${s.ink}" font-family="Anybody" font-weight="900" font-stretch="120%" font-size="${up.length > 8 ? 19 : 23}" letter-spacing="2"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${up}</textPath></text>
      <text fill="${s.ink}" font-family="Anybody" font-weight="700" font-size="15" letter-spacing="4"><textPath href="#${id}b" startOffset="50%" text-anchor="middle" dominant-baseline="hanging">EATEN ${s.y}</textPath></text>
      <g fill="${s.ink}"><circle cx="100" cy="100" r="30" fill="#fff" stroke="${s.ink}" stroke-width="2.5"/><circle cx="100" cy="100" r="17" fill="none" stroke="${s.ink}" stroke-width="2.5"/><circle cx="110" cy="91" r="7"/></g>
      <g fill="${s.ink}"><circle cx="22" cy="100" r="3.5"/><circle cx="178" cy="100" r="3.5"/></g></g>
    </svg>`;
  };
  const st = $('#stamps');
  if (st) {
    st.innerHTML = S.map((s, i) => `<button class="stamp" role="listitem" aria-pressed="false" style="--r:${s.r}deg" aria-label="${s.c} stamp. Show the dish">
      <span class="inner"><span class="face">${stampSvg(s, i)}</span><span class="back"><b>${s.d}</b><span>${s.w}</span></span></span></button>`).join('');
    st.addEventListener('click', e => {
      const b = e.target.closest('.stamp'); if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on);
      const s = S[[...st.children].indexOf(b)];
      b.setAttribute('aria-label', on ? `${s.c}: ${s.d}. ${s.w}. Flip back` : `${s.c} stamp. Show the dish`);
    });
  }

  /* ---------- bars ---------- */
  const fills = $$('[data-bars] .fill');
  if (fills.length) {
    const go = el => el.style.width = el.dataset.w + '%';
    if (RM || !('IntersectionObserver' in window)) fills.forEach(go);
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$('.fill', e.target).forEach(go); io.unobserve(e.target); } }), { threshold: .4 }); $$('[data-bars]').forEach(b => io.observe(b)); }
  }

  /* ---------- forms ---------- */
  const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  $$('form.nl').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('input[type=email]', f), err = $('.err', f);
    if (!okEmail(inp.value)) { err.textContent = 'Enter an email like name@example.com.'; inp.focus(); return; }
    err.textContent = ''; $('.field', f).hidden = true; $('.done', f).classList.add('on');
  }));
  const inq = $('#inqForm');
  if (inq) inq.addEventListener('submit', e => {
    e.preventDefault();
    const err = $('.err', inq);
    const miss = ['#q-brand', '#q-name'].map(s => $(s)).find(i => !i.value.trim());
    if (miss) { err.textContent = `Add your ${miss.id === 'q-brand' ? 'brand' : 'name'} so Ama knows who's asking.`; miss.focus(); return; }
    if (!okEmail($('#q-email').value)) { err.textContent = 'Enter a work email like name@brand.com.'; $('#q-email').focus(); return; }
    err.textContent = '';
    $$('.field, .row2, fieldset, button[type=submit]', inq).forEach(x => x.hidden = true);
    $('.done', inq).classList.add('on');
  });
  const kit = $('#kitDl');
  if (kit) kit.addEventListener('click', () => toast('The media kit PDF is a demo on this concept site'));
})();
