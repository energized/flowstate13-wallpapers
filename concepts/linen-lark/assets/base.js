/* Linen & Lark — shared behavior. Owned by the lead; builders read, don't edit.
   Exposes: window.UI = { $, $$, ic, toast, openModal, closeModal } */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ic = (n, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
let tT;
function toast(msg, icon = 'check') {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.innerHTML = ic(icon) + '<span></span>'; t.querySelector('span').textContent = msg;
  requestAnimationFrame(() => t.classList.add('on')); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 2800);
}
function openModal(id) { const d = document.getElementById(id); if (d && !d.open) d.showModal(); return d; }
function closeModal(id) { const d = document.getElementById(id); if (d && d.open) d.close(); }
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openModal(o.dataset.open); }
  const c = e.target.closest('[data-close]'); if (c) { e.preventDefault(); c.closest('dialog')?.close(); }
});
// click on dialog backdrop closes it
document.addEventListener('click', e => { if (e.target.tagName === 'DIALOG' && e.target.classList.contains('modal')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } });
window.UI = { $, $$, ic, toast, openModal, closeModal };

// public mobile menu
const burger = $('#burger'), nav = $('#nav');
const setNav = on => { nav.classList.toggle('on', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); burger.innerHTML = ic(on ? 'x' : 'menu'); };
if (burger) {
  // the header CTAs hide on small screens, so repeat them inside the menu
  const cta = document.querySelector('.head-cta');
  if (cta && nav && !nav.querySelector('.nav-extra')) { const x = document.createElement('div'); x.className = 'nav-extra'; x.innerHTML = cta.innerHTML; nav.append(x); }
  burger.addEventListener('click', () => setNav(!nav.classList.contains('on')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('on')) { setNav(false); burger.focus(); } });
}

// reveal fallback (when scroll-driven animations aren't supported)
if (!CSS.supports('animation-timeline: view()')) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));
}

// portal shell
const side = $('#side');
if (side && window.LL) {
  const c = LL.get('couple');
  $('#coupleName').textContent = c.short; $('#coupleAv').textContent = c.initials;
  $('#coupleWhen').textContent = LL.date(c.date, { month: 'long', day: 'numeric', year: 'numeric' });
  const days = LL.daysUntil(c.date), total = LL.daysUntil(c.date) + Math.round((LL.today() - new Date(c.bookedOn + 'T12:00:00')) / 864e5);
  const pct = Math.max(2, Math.min(100, Math.round((1 - days / Math.max(total, 1)) * 100)));
  $('#cdRing').style.setProperty('--p', pct);
  $('#cdText').textContent = days > 0 ? `${days} days to go` : days === 0 ? 'Today is the day' : 'Married!';
  // sidebar counts
  const setCnt = (k, n) => { const el = $(`[data-cnt="${k}"]`); if (el) { el.hidden = !n; el.textContent = n; } };
  const counts = () => {
    setCnt('app-checklist', LL.get('tasks').filter(t => !t.done && t.month >= Math.ceil(LL.daysUntil(c.date) / 30.4) - 1).length);
    setCnt('app-guests', LL.get('guests').filter(g => g.rsvp === 'pending').length);
    setCnt('app-payments', [...LL.get('invoices').filter(i => i.status !== 'paid' && LL.dueStatus(i.due) !== 'upcoming'), ...LL.get('vendors').filter(v => v.dueAmt && ['soon', 'overdue'].includes(LL.dueStatus(v.due)))].length);
    setCnt('app-messages', Math.max(0, LL.get('messages').filter(m => m.role === 'planner').length - (+localStorage.getItem('ll:readMsgs') || 0)));
  };
  counts(); ['tasks', 'guests', 'invoices', 'vendors', 'messages'].forEach(k => LL.on(k, counts));
  const open = $('#sideOpen');
  const toggle = on => { side.classList.toggle('on', on); let s = $('.scrim'); if (on && !s) { s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => toggle(false); document.body.appendChild(s); } if (!on && s) s.remove(); };
  if (open) open.onclick = () => toggle(true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
}
})();
