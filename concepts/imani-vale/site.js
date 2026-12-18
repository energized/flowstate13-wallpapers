(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ic = (n, size) => `<svg class="ic"${size ? ` style="width:${size}px;height:${size}px"` : ''} aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const money = n => '$' + n;
  const root = document.documentElement;

  /* ---------- menu ---------- */
  const burger = $('#burger'), menu = $('#menu');
  if (burger) burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    burger.innerHTML = ic(open ? 'x' : 'menu');
  });

  /* ---------- shade switcher (signature) ---------- */
  const SH = [
    { n: 'Nude Rose', note: 'Soft pink-brown, cream', c: '#a8655b', i: '#fff' },
    { n: 'Coral Cut', note: 'Warm coral, gloss', c: '#d4482f', i: '#fff' },
    { n: 'Red Carpet', note: 'Blue-red, matte', c: '#b3122b', i: '#fff' },
    { n: 'Oxblood', note: 'Deep wine, satin', c: '#6b1428', i: '#fff' },
    { n: 'Plum Ink', note: 'Berry-black, stain', c: '#4b1d45', i: '#fff' }
  ];
  let cur = 3;
  try { const s = JSON.parse(localStorage.getItem('iv-shade') || 'null'); if (s) { const k = SH.findIndex(x => x.c === s.c); if (k > -1) cur = k; } } catch (e) {}
  const apply = (k, announce) => {
    cur = k; const s = SH[k];
    root.style.setProperty('--shade', s.c); root.style.setProperty('--shade-ink', s.i);
    try { localStorage.setItem('iv-shade', JSON.stringify({ c: s.c, i: s.i })); } catch (e) {}
    const nm = $('#shadeName'); if (nm) { nm.textContent = s.n; $('#shadeNote').textContent = s.note; }
    $$('.sw').forEach((b, j) => { b.setAttribute('aria-checked', j === k); b.tabIndex = j === k ? 0 : -1; });
    if (announce) toast(`Wearing ${s.n}`);
  };
  const sw = $('#swatches');
  if (sw) {
    sw.innerHTML = SH.map((s, j) => `<button class="sw" role="radio" aria-checked="false" aria-label="${s.n}, ${s.note}" style="--c:${s.c}"></button>`).join('');
    sw.addEventListener('click', e => { const b = e.target.closest('.sw'); if (b) apply($$('.sw').indexOf(b), true); });
    sw.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault(); const k = (cur + d + SH.length) % SH.length; apply(k, true); $$('.sw')[k].focus();
    });
  }
  apply(cur, false);

  /* ---------- products ---------- */
  const P = [
    { id: 'five', name: 'The Five Shades set', note: 'Five full-size lipsticks', price: 38, cat: 'beauty', img: 'lipsticks', tag: 'New', dots: SH.map(s => s.c) },
    { id: 'scarf', name: 'Oxblood Study silk scarf', note: '90 cm, hand-rolled edge', price: 85, cat: 'style', img: 'scarf', tag: 'Limited run' },
    { id: 'kit', name: 'The Vale kit', note: 'My everyday bag, curated', price: 64, cat: 'beauty', img: 'flatlay', tag: 'Best seller' },
    { id: 'shelf', name: 'Edit your shelf guide', note: 'Digital guide, 42 pages', price: 9, cat: 'guide', img: 'vanity', tag: 'Digital' }
  ];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const card = p => `<article class="prod" data-cat="${p.cat}">
    <div class="ph"><img src="img/${p.img}-900.webp" alt="${p.name}" loading="lazy" width="900" height="900"><span class="tag">${p.tag}</span>
    <button class="add" data-add="${p.id}" type="button">${ic('bag', 17)}Add to bag</button></div>
    <div class="row"><h3>${p.name}</h3><span class="price">${money(p.price)}</span></div>
    <div class="row"><span class="small">${p.note}</span>${p.dots ? `<span class="dots" aria-hidden="true">${p.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span>` : ''}</div></article>`;
  const grid = $('#shopGrid'); if (grid) grid.innerHTML = P.map(card).join('');
  const teaser = $('#teaser'); if (teaser) teaser.innerHTML = P.map(card).join('');
  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === c));
    $$('#shopGrid .prod').forEach(p => p.hidden = !(c.dataset.f === 'all' || p.dataset.cat === c.dataset.f));
  }));

  /* ---------- bag ---------- */
  let bag = {};
  try { bag = JSON.parse(localStorage.getItem('iv-bag') || '{}') || {}; } catch (e) { bag = {}; }
  const save = () => { try { localStorage.setItem('iv-bag', JSON.stringify(bag)); } catch (e) {} };
  const drawer = $('#drawer'), scrim = $('#scrim'), bagBtn = $('#bagBtn');
  let last;
  const render = () => {
    const ids = Object.keys(bag).filter(k => byId[k] && bag[k] > 0);
    const n = ids.reduce((a, k) => a + bag[k], 0);
    const cnt = $('#bagCount'); if (cnt) { cnt.textContent = n; cnt.classList.toggle('on', n > 0); }
    if (bagBtn) bagBtn.setAttribute('aria-label', `Open your bag, ${n} item${n === 1 ? '' : 's'}`);
    const box = $('#bagItems'); if (!box) return;
    box.innerHTML = ids.length ? ids.map(k => { const p = byId[k]; return `<div class="line"><img src="img/${p.img}-400.webp" alt=""><div><b>${p.name}</b><div class="qty"><button data-q="${k}" data-d="-1" aria-label="Remove one ${p.name}">−</button><span>${bag[k]}</span><button data-q="${k}" data-d="1" aria-label="Add one more ${p.name}">+</button></div></div><b>${money(p.price * bag[k])}</b></div>`; }).join('')
      : `<div class="empty">${ic('bag')}<b>Your bag is empty</b><span>Lipstick, silk and guides are in the shop.</span><a class="btn sm" href="shop.html">Go to the shop</a></div>`;
    $('#bagTotal').textContent = money(ids.reduce((a, k) => a + byId[k].price * bag[k], 0));
    $('#checkout').disabled = !ids.length;
  };
  const openBag = () => { last = document.activeElement; drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); $('#bagClose').focus(); };
  const closeBag = () => { drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true'); if (last) last.focus(); };
  if (drawer) {
    bagBtn.addEventListener('click', openBag); $('#bagClose').addEventListener('click', closeBag); scrim.addEventListener('click', closeBag);
    addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('on')) closeBag(); });
    $('#bagItems').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; bag[b.dataset.q] = Math.max(0, (bag[b.dataset.q] || 0) + Number(b.dataset.d)); if (!bag[b.dataset.q]) delete bag[b.dataset.q]; save(); render(); });
    $('#checkout').addEventListener('click', () => { $('#coNote').hidden = false; });
  }
  let tt;
  function toast(msg) { const t = $('#toast'); if (!t) return; $('#toastMsg').textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    bag[b.dataset.add] = (bag[b.dataset.add] || 0) + 1; save(); render();
    b.classList.add('added'); b.innerHTML = ic('check', 17) + 'Added';
    setTimeout(() => { b.classList.remove('added'); b.innerHTML = ic('bag', 17) + 'Add to bag'; }, 1500);
    toast(`${byId[b.dataset.add].name} is in your bag`);
  });
  render();

  /* ---------- bars ---------- */
  const groups = $$('[data-bars]');
  const go = g => $$('.fill', g).forEach(f => f.style.width = f.dataset.w + '%');
  if (groups.length) {
    if (RM || !('IntersectionObserver' in window)) groups.forEach(go);
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { go(e.target); io.unobserve(e.target); } }), { threshold: .4 }); groups.forEach(g => io.observe(g)); }
  }

  /* ---------- forms ---------- */
  const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  $$('form.nl').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const inp = $('input[type=email]', f), err = $('.err', f);
    if (!okEmail(inp.value)) { err.textContent = 'Enter an email like name@example.com.'; inp.focus(); return; }
    err.textContent = ''; $('.field', f).hidden = true; $('.done', f).classList.add('on');
  }));
  const inq = $('#inqForm');
  if (inq) inq.addEventListener('submit', e => {
    e.preventDefault(); const err = $('.err', inq);
    const miss = ['#q-brand', '#q-name'].map(s => $(s)).find(i => !i.value.trim());
    if (miss) { err.textContent = `Add your ${miss.id === 'q-brand' ? 'brand' : 'name'} so Imani knows who's asking.`; miss.focus(); return; }
    if (!okEmail($('#q-email').value)) { err.textContent = 'Enter a work email like name@brand.com.'; $('#q-email').focus(); return; }
    err.textContent = ''; $$('.field, .row2, fieldset, button[type=submit]', inq).forEach(x => x.hidden = true); $('.done', inq).classList.add('on');
  });
  const kit = $('#kitDl'); if (kit) kit.addEventListener('click', () => toast('The media kit PDF is a demo on this concept site'));
})();
