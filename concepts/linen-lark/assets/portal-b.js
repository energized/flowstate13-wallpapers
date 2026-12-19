/* Linen & Lark portal, part B: vendors, guests & seating, catering, budget, payments.
   All data is read and written through LL so every page stays in sync. */
(() => {
const { $, $$, ic, toast } = UI;
const page = document.body.dataset.page;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = n => LL.money(Math.round(n));
const MC = n => LL.money(n, true);
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => isoOf(LL.today());
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const sum = (a, f = x => x) => a.reduce((n, x) => n + (+f(x) || 0), 0);
const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const SAVED_CARD = 'Visa •• 4417';

/* ---------- small shared helpers ---------- */
function tween(el, to, fmt = v => Math.round(v).toLocaleString('en-US')) {
  if (!el) return;
  const from = el._v ?? 0; el._v = to;
  if (RM.matches || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), d = 700; cancelAnimationFrame(el._raf);
  const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(step); };
  el._raf = requestAnimationFrame(step);
}
const tm = (el, n) => tween(el, n, v => M(v));
function live(msg) { let r = $('#pbLive'); if (!r) { r = document.createElement('div'); r.id = 'pbLive'; r.className = 'sr-only'; r.setAttribute('aria-live', 'polite'); document.body.append(r); } r.textContent = ''; setTimeout(() => r.textContent = msg, 30); }
function shake(el) { if (!el || RM.matches) return; el.classList.remove('pb-shake'); void el.offsetWidth; el.classList.add('pb-shake'); }

const DUE = { paid: ['ok', 'check-c', 'Paid'], soon: ['warn', 'clock', 'Due soon'], overdue: ['err', 'alert', 'Overdue'], upcoming: ['lark', 'cal', 'Upcoming'], none: ['', 'check', 'Nothing due'] };
const dueChip = s => `<span class="chip ${DUE[s][0]}">${ic(DUE[s][1])}${DUE[s][2]}</span>`;
const dueLine = iso => LL.date(iso) + (LL.daysUntil(iso) <= 60 ? ', ' + dueWhen(iso) : '');
const dueWhen = iso => { const d = LL.daysUntil(iso); return d < 0 ? `${-d} day${d === -1 ? '' : 's'} late` : d === 0 ? 'today' : d === 1 ? 'tomorrow' : d <= 60 ? `in ${d} days` : LL.date(iso, { month: 'long', year: 'numeric' }); };

const TYPE_IC = { Venue: 'barn', Photography: 'camera', Catering: 'plate', Band: 'music', Florals: 'flower', Stationery: 'envelope', Cake: 'cake', 'Hair & makeup': 'dress', Rentals: 'table', Shuttle: 'car' };
const vIcon = v => TYPE_IC[v.type] || (LL.get('budget').find(c => c.id === v.cat) || {}).icon || 'star';
const CAT_TONE = { venue: 'sage', catering: 'champ', photo: '', florals: 'blush', music: '', attire: 'blush', rings: 'champ', planner: 'sage', ent: '', transport: 'sage', stationery: 'champ', officiant: 'blush' };

/* ---------- headcount + catering math (shared by guests, catering, budget) ---------- */
function heads(gs = LL.get('guests'), target = LL.get('couple').guestsTarget) {
  const h = g => 1 + (g.plusOne ? 1 : 0); let c = 0, p = 0, d = 0, inv = 0;
  gs.forEach(g => { inv += h(g); if (g.rsvp === 'yes') c += h(g); else if (g.rsvp === 'no') d += h(g); else p += h(g); });
  // planning headcount: the target less anyone who declined (guests not yet on the list are assumed to come)
  const projected = inv <= target ? Math.max(c, target - d) : c + p;
  return { confirmed: c, pending: p, declined: d, invited: inv, target, projected, count: gs.length };
}
function cost(n, cat = LL.get('catering')) { const food = cat.perGuest * n, service = food * cat.serviceFee, tax = (food + service) * cat.taxRate; return { n, food, service, tax, total: food + service + tax }; }
function meals(gs = LL.get('guests')) { const m = { beef: 0, fish: 0, veg: 0, kids: 0 }; gs.filter(g => g.rsvp === 'yes').forEach(g => { m[g.meal] = (m[g.meal] || 0) + 1 + (g.plusOne ? 1 : 0); }); return m; }
const MEAL = { beef: ['Beef tenderloin', '#6b2233'], fish: ['Gulf redfish', '#5566c4'], veg: ['Vegetarian', '#56705a'], kids: ['Kids plate', '#c9ac6e'] };
// keep the caterer's vendor total in step with the planning headcount
function syncCaterer() {
  const cat = LL.get('catering'), t = Math.round(cost(heads().projected, cat).total);
  const vs = LL.get('vendors'), v = vs.find(x => x.name === cat.vendor);
  if (!v || v.total === t) return;
  v.total = t; if (v.due) v.dueAmt = v.paid ? Math.max(0, t - v.paid) : Math.round(t * .3);
  LL.set('vendors', vs);
}

/* ---------- payments core ---------- */
const SEEDPAY = [
  { id: 'P-2201', vid: 'v1', payee: 'Cypress Hollow Ranch', what: 'Venue deposit (50%)', amount: 9250, date: '2026-11-18', method: 'Bank transfer •• 0921' },
  { id: 'P-2207', vid: 'v2', payee: 'Hazel & Field Photo', what: 'Photography retainer (30%)', amount: 2040, date: '2026-11-21', method: SAVED_CARD },
  { id: 'P-2213', vid: 'v4', payee: 'The Blue Hour Band', what: 'Band deposit (25%)', amount: 1550, date: '2026-11-28', method: SAVED_CARD },
  { id: 'P-2219', vid: 'v6', payee: 'Paper & Press Co.', what: 'Stationery, paid in full', amount: 1600, date: '2026-12-03', method: SAVED_CARD }
];
function history() {
  const inv = LL.get('invoices').filter(i => i.status === 'paid').map(i => ({ id: i.id, payee: 'Linen & Lark', what: i.label, amount: i.amount, date: i.paidOn || i.due, method: i.method || SAVED_CARD, kind: 'planner' }));
  return [...inv, ...SEEDPAY, ...(LL.get('payhist') || [])].sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
}
const balanceDate = () => addDays(LL.get('couple').date, -30);
function logV(id, text) { LL.update('vlog', l => { l = l || {}; (l[id] = l[id] || []).unshift([todayISO(), text]); return l; }); }
function payVendor(id, amount, method) {
  let v0;
  LL.update('vendors', vs => {
    const v = vs.find(x => x.id === id); v0 = v;
    v.paid += amount; v.dueAmt = Math.max(0, v.dueAmt - amount);
    if (v.dueAmt <= 0) { const bal = v.total - v.paid; if (bal > 0) { v.dueAmt = bal; v.due = balanceDate(); } else { v.dueAmt = 0; v.due = null; } }
  });
  const rec = { id: 'P-' + (2300 + Math.floor(Math.random() * 600)), vid: id, payee: v0.name, what: v0.paid - amount === 0 ? `${v0.type} deposit` : `${v0.type} payment`, amount, date: todayISO(), method };
  LL.update('payhist', l => { l = l || []; l.push(rec); return l; });
  logV(id, `Paid ${M(amount)} with ${method}`);
  return rec;
}
function payInvoice(id, amount, method) {
  let rec;
  LL.update('invoices', list => {
    const i = list.findIndex(x => x.id === id), inv = list[i], paidOn = todayISO();
    if (amount >= inv.amount) { Object.assign(inv, { status: 'paid', paidOn, method }); rec = { ...inv }; }
    else {
      const a = { ...inv, id: inv.id + '-A', label: inv.label + ', part 1 of 2', amount, status: 'paid', paidOn, method };
      const b = { ...inv, id: inv.id + '-B', label: inv.label + ', part 2 of 2', amount: inv.amount - amount, status: 'upcoming' };
      delete b.paidOn; delete b.method; list.splice(i, 1, a, b); rec = a;
    }
  });
  return { id: rec.id, payee: 'Linen & Lark', what: rec.label, amount, date: rec.paidOn, method };
}

/* ---------- pay dialog (shared by vendors + payments) ---------- */
const PAY = (() => {
  let dlg, cfg, mode = 'full', card = 'saved';
  const html = `<dialog class="modal pb-pay" id="pbPay" aria-labelledby="pbPayT">
  <form novalidate>
    <div class="modal-head"><div><h2 class="pb-mt" id="pbPayT">Make a payment</h2><p class="small" id="pbPaySub"></p></div><button type="button" class="x" data-close aria-label="Close">${ic('x')}</button></div>
    <div class="modal-body">
      <div class="pb-pay-sum"><div><span class="small">Amount due</span><b class="num" id="pbPayDue"></b></div><div class="pb-pay-to"><span class="ibox sm" id="pbPayIc"></span><div><b id="pbPayTo"></b><span class="small" id="pbPayWhen"></span></div></div></div>
      <fieldset class="pb-fs" id="pbSplitFs"><legend class="label">How much today</legend>
        <div class="tiles pb-t2">
          <div class="tile"><input type="radio" name="pbMode" id="pbFull" value="full" checked><label for="pbFull">${ic('check-c')}<span>Pay in full<small id="pbFullAmt"></small></span></label></div>
          <div class="tile"><input type="radio" name="pbMode" id="pbSplit" value="split"><label for="pbSplit">${ic('repeat')}<span>Split in two<small id="pbSplitAmt"></small></span></label></div>
        </div>
      </fieldset>
      <fieldset class="pb-fs"><legend class="label">Pay with</legend>
        <div class="tiles pb-t2">
          <div class="tile"><input type="radio" name="pbCard" id="pbSaved" value="saved" checked><label for="pbSaved"><span class="pb-cardart visa" aria-hidden="true"></span><span>${SAVED_CARD}<small>Expires 08/29</small></span></label></div>
          <div class="tile"><input type="radio" name="pbCard" id="pbNew" value="new"><label for="pbNew">${ic('plus')}<span>New card<small>Demo form</small></span></label></div>
        </div>
      </fieldset>
      <div class="pb-newcard" id="pbNewCard" hidden>
        <div class="note warn">${ic('shield')}<div><b>This is a demo, nothing is charged</b>Don't enter a real card. Try 4242 4242 4242 4242 with any future date. Card details never leave this page and are not saved.</div></div>
        <div class="field"><label class="label" for="pbCName">Name on card</label><input class="input" id="pbCName" autocomplete="off" placeholder="Maya Chen"><span class="pb-err" id="pbCNameE"></span></div>
        <div class="field"><label class="label" for="pbCNum">Card number</label><div class="pb-cnum"><input class="input num" id="pbCNum" inputmode="numeric" autocomplete="off" placeholder="1234 1234 1234 1234" maxlength="23"><span class="pb-brand" id="pbBrand" aria-live="polite"></span></div><span class="pb-err" id="pbCNumE"></span></div>
        <div class="grid g2 pb-g2"><div class="field"><label class="label" for="pbCExp">Expiry</label><input class="input num" id="pbCExp" inputmode="numeric" autocomplete="off" placeholder="MM / YY" maxlength="7"><span class="pb-err" id="pbCExpE"></span></div>
        <div class="field"><label class="label" for="pbCCvc">Security code</label><input class="input num" id="pbCCvc" inputmode="numeric" autocomplete="off" placeholder="123" maxlength="4"><span class="pb-err" id="pbCCvcE"></span></div></div>
      </div>
    </div>
    <div class="modal-foot"><span class="small pb-lockline">${ic('lock')}Demo checkout</span><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn merlot" id="pbPayGo"><span>Pay</span></button></div>
  </form>
  <div class="pb-done" id="pbDone" hidden>
    <div class="pb-check" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29"/><path d="m19 33 9 9 17-19"/></svg></div>
    <h2 class="pb-mt">Payment received</h2>
    <p class="muted" id="pbDoneMsg"></p>
    <div class="row pb-done-act"><button type="button" class="btn ghost" id="pbDoneRc">${ic('receipt')}View receipt</button><button type="button" class="btn" data-close>Done</button></div>
  </div>
</dialog>`;
  function luhn(n) { let s = 0, alt = false; for (let i = n.length - 1; i >= 0; i--) { let d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } s += d; alt = !alt; } return s % 10 === 0; }
  const brandOf = n => /^4/.test(n) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : /^3[47]/.test(n) ? 'Amex' : /^6/.test(n) ? 'Discover' : '';
  function build() {
    if (dlg) return; document.body.insertAdjacentHTML('beforeend', html); dlg = $('#pbPay');
    const f = dlg.querySelector('form');
    dlg.addEventListener('change', e => {
      if (e.target.name === 'pbMode') { mode = e.target.value; amounts(); }
      if (e.target.name === 'pbCard') { card = e.target.value; $('#pbNewCard').hidden = card !== 'new'; if (card === 'new') $('#pbCName').focus(); }
    });
    const num = $('#pbCNum'), exp = $('#pbCExp'), cvc = $('#pbCCvc');
    num.addEventListener('input', () => { const d = num.value.replace(/\D/g, '').slice(0, 19); num.value = d.replace(/(.{4})/g, '$1 ').trim(); const b = brandOf(d); $('#pbBrand').textContent = b; $('#pbBrand').dataset.b = b.toLowerCase(); });
    exp.addEventListener('input', e => { let d = exp.value.replace(/\D/g, '').slice(0, 4); if (d.length === 1 && +d > 1) d = '0' + d; exp.value = d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d + (d.length === 2 && e.inputType !== 'deleteContentBackward' ? ' / ' : ''); });
    cvc.addEventListener('input', () => cvc.value = cvc.value.replace(/\D/g, '').slice(0, 4));
    $('#pbNewCard').addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') { e.target.removeAttribute('aria-invalid'); const m = $('#' + e.target.id + 'E'); if (m) m.textContent = ''; } });
    f.addEventListener('submit', e => { e.preventDefault(); submit(); });
    $('#pbDoneRc').onclick = () => { dlg.close(); RECEIPT.open(dlg._rec); };
    dlg.addEventListener('close', () => { if (dlg._paid && cfg.after) cfg.after(); dlg._paid = false; });
  }
  function amounts() {
    const half = Math.ceil(cfg.amount / 2), now = mode === 'split' && cfg.split ? half : cfg.amount;
    $('#pbFullAmt').textContent = M(cfg.amount) + ' today';
    $('#pbSplitAmt').textContent = `${M(half)} now, ${M(cfg.amount - half)} later`;
    $('#pbPayGo span').textContent = 'Pay ' + M(now); return now;
  }
  function err(id, msg) { const i = $('#' + id), e = $('#' + id + 'E'); i.setAttribute('aria-invalid', msg ? 'true' : 'false'); e.textContent = msg || ''; return !msg; }
  function validate() {
    const d = $('#pbCNum').value.replace(/\D/g, ''), [mm, yy] = $('#pbCExp').value.split('/').map(s => +s.trim());
    const now = new Date(), expOk = mm >= 1 && mm <= 12 && yy >= 0 && new Date(2000 + yy, mm, 0, 23, 59) >= now;
    const ok = [err('pbCName', $('#pbCName').value.trim().length < 2 ? 'Add the name on the card.' : ''),
      err('pbCNum', d.length < 13 ? 'Enter the full card number.' : !luhn(d) ? 'That number doesn’t check out. Try 4242 4242 4242 4242.' : ''),
      err('pbCExp', !$('#pbCExp').value ? 'Add the expiry date.' : !expOk ? 'Use a future month and year, like 08 / 29.' : ''),
      err('pbCCvc', $('#pbCCvc').value.length < 3 ? 'Three or four digits.' : '')];
    const bad = dlg.querySelector('[aria-invalid="true"]'); if (bad) bad.focus();
    return ok.every(Boolean) ? `${brandOf(d) || 'Card'} •• ${d.slice(-4)}` : null;
  }
  function submit() {
    const method = card === 'new' ? validate() : SAVED_CARD; if (!method) return;
    const amt = amounts(), go = $('#pbPayGo'); go.disabled = true; go.classList.add('is-busy'); go.querySelector('span').textContent = 'Processing';
    setTimeout(() => {
      const rec = cfg.onPaid({ amount: amt, method, split: amt < cfg.amount });
      dlg._rec = { ...rec, lines: cfg.lines ? cfg.lines(amt) : [[rec.what, amt]] }; dlg._paid = true;
      dlg.querySelector('form').hidden = true; const done = $('#pbDone'); done.hidden = false;
      $('#pbDoneMsg').textContent = `${M(amt)} to ${rec.payee} with ${method}.` + (amt < cfg.amount ? ` The other ${M(cfg.amount - amt)} stays on your schedule.` : '');
      done.querySelector('.btn[data-close]').focus(); go.disabled = false; go.classList.remove('is-busy');
      live(`Payment of ${M(amt)} received`);
    }, RM.matches ? 50 : 900);
  }
  function open(c) {
    build(); cfg = c; mode = 'full'; card = 'saved';
    dlg.querySelector('form').hidden = false; $('#pbDone').hidden = true; dlg.querySelector('form').reset();
    $('#pbNewCard').hidden = true; $$('.pb-err', dlg).forEach(e => e.textContent = ''); $$('[aria-invalid]', dlg).forEach(e => e.removeAttribute('aria-invalid')); $('#pbBrand').textContent = '';
    $('#pbPayT').textContent = c.title; $('#pbPaySub').textContent = c.sub || '';
    $('#pbPayDue').textContent = M(c.amount); $('#pbPayTo').textContent = c.payee; $('#pbPayWhen').textContent = c.when || '';
    $('#pbPayIc').innerHTML = ic(c.icon || 'card'); $('#pbSplitFs').hidden = !c.split;
    amounts(); dlg.showModal();
  }
  return { open };
})();

const RECEIPT = (() => {
  let dlg;
  function open(r) {
    if (!dlg) {
      document.body.insertAdjacentHTML('beforeend', `<dialog class="modal pb-receipt" id="pbReceipt" aria-labelledby="pbRcT"><div class="modal-head"><div class="pb-rc-brand"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#1b2a24"/><circle cx="16.5" cy="20" r="7.2" fill="none" stroke="#f0dfb4" stroke-width="1.6"/><circle cx="23.5" cy="20" r="7.2" fill="none" stroke="#a9b6ec" stroke-width="1.6"/></svg><div><h2 class="pb-mt" id="pbRcT">Receipt</h2><span class="small">Linen &amp; Lark client portal</span></div></div><button class="x" data-close aria-label="Close">${ic('x')}</button></div><div class="modal-body" id="pbRcBody"></div><div class="modal-foot"><button class="btn ghost" data-close>Close</button><button class="btn" id="pbRcPrint">${ic('download')}Print or save PDF</button></div></dialog>`);
      dlg = $('#pbReceipt');
      $('#pbRcPrint').onclick = () => { document.body.classList.add('pb-print'); window.print(); };
      addEventListener('afterprint', () => document.body.classList.remove('pb-print'));
    }
    const c = LL.get('couple'), lines = r.lines || [[r.what, r.amount]];
    $('#pbRcBody').innerHTML = `<div class="pb-rc-top"><div><span class="small">Paid to</span><b>${esc(r.payee)}</b></div><div><span class="small">Amount</span><b class="num pb-rc-amt">${MC(r.amount)}</b></div></div>
      <dl class="pb-rc-meta"><div><dt>Receipt</dt><dd class="num">${esc(String(r.id).replace(/^P-/, 'R-'))}</dd></div><div><dt>Date</dt><dd>${LL.date(r.date, { month: 'long', day: 'numeric', year: 'numeric' })}</dd></div><div><dt>Method</dt><dd>${esc(r.method)}</dd></div><div><dt>Paid by</dt><dd>${esc(c.p1)} &amp; ${esc(c.p2)}</dd></div></dl>
      <table class="pb-rc-lines"><thead><tr><th scope="col">Item</th><th scope="col">Amount</th></tr></thead><tbody>${lines.map(([l, a]) => `<tr><td>${esc(l)}</td><td class="num">${MC(a)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total paid</th><td class="num">${MC(r.amount)}</td></tr></tfoot></table>
      <p class="small">Demo receipt for a design concept. No money moved.</p>`;
    dlg.showModal();
  }
  return { open };
})();

/* ---------- generic pointer drag (mouse anywhere on the item, touch via .pb-handle) ---------- */
let justDragged = false;
document.addEventListener('click', e => { if (justDragged) { e.stopPropagation(); e.preventDefault(); justDragged = false; } }, true);
function draggable(root, sel, o) {
  root.addEventListener('pointerdown', e => {
    const item = e.target.closest(sel); if (!item || !root.contains(item) || e.button !== 0) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.pb-handle')) return;
    if (e.target.closest('select,input,a,[data-nodrag]')) return;
    const r = item.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, ox = sx - r.left, oy = sy - r.top;
    let ghost = null, over = null;
    if (e.pointerType !== 'mouse') e.preventDefault();
    const move = ev => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        ghost = o.ghost ? o.ghost(item) : item.cloneNode(true); ghost.classList.add('pb-ghost'); ghost.removeAttribute('id');
        ghost.style.width = (o.ghost ? '' : r.width + 'px'); document.body.append(ghost);
        item.classList.add('is-dragging'); document.body.classList.add('pb-dragging'); o.start && o.start(item);
      }
      ev.preventDefault();
      const gx = o.ghost ? ev.clientX - 20 : ev.clientX - ox, gy = o.ghost ? ev.clientY - 20 : ev.clientY - oy;
      ghost.style.transform = `translate(${gx}px,${gy}px) rotate(-2deg)`;
      const el = document.elementFromPoint(ev.clientX, ev.clientY), t = el && el.closest(o.target);
      if (t !== over) { if (over) over.classList.remove('is-over', 'is-full'); over = t; if (t) t.classList.add(o.can && !o.can(item, t) ? 'is-full' : 'is-over'); }
      if (ev.clientY < 60) scrollBy(0, -12); else if (ev.clientY > innerHeight - 60) scrollBy(0, 12);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!ghost) return;
      ghost.remove(); item.classList.remove('is-dragging'); document.body.classList.remove('pb-dragging');
      if (over) over.classList.remove('is-over', 'is-full');
      justDragged = true; setTimeout(() => justDragged = false, 0);
      o.drop(item, over);
    };
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}

/* =====================================================================
   VENDORS
   ===================================================================== */
const SEEDLOG = {
  v1: [['2026-11-18', 'Deposit paid, $9,250'], ['2026-11-18', 'Contract signed by Maya'], ['2026-11-08', 'Toured the ranch and glass barn with Simone']],
  v2: [['2026-11-21', 'Retainer paid, $2,040'], ['2026-11-21', 'Contract signed by Theo'], ['2026-11-12', 'Video call with June']],
  v3: [['2026-12-15', 'Tasting held for January 8'], ['2026-12-10', 'Proposal received, $96 per guest'], ['2026-12-02', 'Simone shared three caterers']],
  v4: [['2026-11-28', 'Deposit paid, $1,550'], ['2026-11-28', 'Contract signed'], ['2026-11-24', 'Listened to the live set Simone sent']],
  v5: [['2026-12-16', 'Proposal v2 with the meadow aisle'], ['2026-12-05', 'Proposal v1 received']],
  v6: [['2026-12-09', 'Save-the-dates mailed'], ['2026-12-03', 'Paid in full, $1,600'], ['2026-11-30', 'Proofs approved']],
  v7: [['2026-12-12', 'Tasting booked for February 6'], ['2026-12-11', 'Added to your shortlist']],
  v8: [['2026-12-13', 'Added to your shortlist']],
  v9: [['2026-12-08', 'Proposal received for farm tables, linens and lounge']],
  v10: [['2026-12-14', 'Quote requested for two 24-seat shuttles']]
};
const VST = { booked: ['ok', 'check-c', 'Booked'], proposal: ['lark', 'doc', 'Proposal'], shortlist: ['', 'star', 'Shortlist'] };
const VCT = { signed: ['ok', 'contract', 'Contract signed'], pending: ['warn', 'contract', 'Contract to sign'], none: ['', 'contract', 'No contract yet'] };
const chipOf = ([c, i, t]) => `<span class="chip ${c}">${ic(i)}${t}</span>`;

function initVendors() {
  syncCaterer();
  const root = $('#pbVendors'), list = $('#pbVList'), board = $('#pbVBoard');
  let filter = 'all', view = localStorage.getItem('pb:vview') === 'board' ? 'board' : 'cards';
  const nextDue = v => v.dueAmt > 0 && v.due ? v : null;

  function summary() {
    const vs = LL.get('vendors'), live = vs.filter(v => v.status !== 'shortlist');
    tween($('#vsBooked'), vs.filter(v => v.status === 'booked').length); $('#vsBookedOf').textContent = `of ${vs.length} vendors`;
    tm($('#vsCommitted'), sum(live, v => v.total)); tm($('#vsPaid'), sum(vs, v => v.paid));
    const c = sum(live, v => v.total), p = sum(vs, v => v.paid); $('#vsPaidBar').style.setProperty('--w', (c ? p / c * 100 : 0) + '%');
    $('#vsPaidPct').textContent = c ? Math.round(p / c * 100) + '% of committed' : '';
    const soon = vs.filter(v => v.dueAmt > 0 && ['soon', 'overdue'].includes(LL.dueStatus(v.due)));
    tm($('#vsDue'), sum(soon, v => v.dueAmt));
    $('#vsDueWho').textContent = soon.length ? soon.map(v => v.name).join(', ') : 'Nothing due this month';
    $('#vsDueCard').classList.toggle('is-hot', soon.length > 0);
  }
  function money(v) {
    const pct = v.total ? Math.min(100, v.paid / v.total * 100) : 0;
    return `<div class="pb-money"><div class="pb-money-top"><span><b class="num">${M(v.paid)}</b> paid</span><span class="num muted">of ${M(v.total)}</span></div><div class="pb-mbar"><i style="--w:${pct}%"></i></div></div>`;
  }
  function due(v) {
    if (v.status === 'shortlist') return `<div class="pb-due is-none">${ic('info')}<span>Estimate only until you book</span></div>`;
    if (!nextDue(v)) return `<div class="pb-due is-paid">${ic('check-c')}<span>${v.paid >= v.total ? 'Paid in full' : 'Nothing due right now'}</span></div>`;
    const s = LL.dueStatus(v.due);
    return `<div class="pb-due is-${s}"><div><span class="small">${v.paid ? 'Next payment' : 'Deposit'}</span><b class="num">${M(v.dueAmt)}</b><span class="small">${dueLine(v.due)}</span></div>${dueChip(s)}</div>`;
  }
  function actions(v, compact) {
    const a = [];
    if (v.contract === 'pending') a.push(`<button class="btn sm lark" data-act="sign" data-id="${v.id}">${ic('contract')}Sign contract</button>`);
    if (nextDue(v) && v.status !== 'shortlist') a.push(`<button class="btn sm ${v.contract !== 'pending' && ['soon', 'overdue'].includes(LL.dueStatus(v.due)) ? 'merlot' : 'ghost'}" data-act="pay" data-id="${v.id}">${ic('card')}${v.paid ? 'Pay ' + M(v.dueAmt) : 'Pay deposit'}</button>`);
    if (!compact) a.push(`<button class="btn sm ghost" data-act="details" data-id="${v.id}">Details</button>`);
    return a.join('');
  }
  function card(v) {
    return `<article class="pb-vcard" data-id="${v.id}" data-status="${v.status}">
      <header class="pb-vh"><span class="ibox ${CAT_TONE[v.cat] || ''}">${ic(vIcon(v))}</span><div class="pb-vn"><h3>${esc(v.name)}</h3><span class="small">${esc(v.type)}</span></div>
        <button class="pb-icbtn" data-act="details" data-id="${v.id}" aria-label="Details for ${esc(v.name)}">${ic('chev')}</button></header>
      <div class="pb-chips">${chipOf(VST[v.status])}${chipOf(VCT[v.contract])}</div>
      ${money(v)}${due(v)}
      ${v.note ? `<p class="pb-vnote">${esc(v.note)}</p>` : ''}
      <div class="pb-vcontact"><span class="pb-av sm" aria-hidden="true">${esc(initials(v.contact))}</span><span class="pb-cn">${esc(v.contact)}</span>
        <a class="pb-icbtn" href="tel:${v.phone.replace(/\D/g, '')}" aria-label="Call ${esc(v.contact)}, ${esc(v.phone)}">${ic('phone')}</a><a class="pb-icbtn" href="mailto:${esc(v.email)}" aria-label="Email ${esc(v.contact)}">${ic('mail')}</a></div>
      <div class="pb-vact">${actions(v)}</div>
    </article>`;
  }
  function bcard(v) {
    return `<article class="pb-bcard" data-id="${v.id}" tabindex="-1">
      <div class="pb-bh"><span class="pb-handle" aria-hidden="true">${ic('drag')}</span><span class="ibox xs ${CAT_TONE[v.cat] || ''}">${ic(vIcon(v))}</span><div class="pb-vn"><b>${esc(v.name)}</b><span class="small">${esc(v.type)}</span></div>
      <button class="pb-icbtn" data-act="move" data-id="${v.id}" aria-haspopup="menu" aria-label="Move ${esc(v.name)} to another stage">${ic('dots')}</button></div>
      <div class="pb-bm"><span class="num"><b>${M(v.total)}</b></span>${chipOf(VCT[v.contract])}</div>
      ${v.paid ? `<div class="pb-mbar thin"><i style="--w:${Math.min(100, v.paid / v.total * 100)}%"></i></div>` : ''}
      <div class="pb-bfoot">${nextDue(v) && v.status !== 'shortlist' ? `<span class="small">${M(v.dueAmt)} due ${LL.date(v.due, { month: 'short', day: 'numeric' })}</span>${dueChip(LL.dueStatus(v.due))}` : `<span class="small">${v.status === 'shortlist' ? 'Estimate' : v.paid >= v.total ? 'Paid in full' : 'Nothing due'}</span>`}</div>
      <button class="pb-blink" data-act="details" data-id="${v.id}">View details</button>
    </article>`;
  }
  function render() {
    summary();
    const vs = LL.get('vendors');
    $$('#pbVFilter button').forEach(b => { const f = b.dataset.f; b.setAttribute('aria-pressed', f === filter); b.querySelector('.n').textContent = f === 'all' ? vs.length : vs.filter(v => v.status === f).length; });
    $$('#pbVView button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
    $('#pbVFilter').hidden = view === 'board';
    list.hidden = view !== 'cards'; board.hidden = view !== 'board'; $('.pb-boardhint').hidden = view !== 'board';
    if (view === 'cards') {
      const shown = vs.filter(v => filter === 'all' || v.status === filter);
      list.innerHTML = shown.length ? shown.map(card).join('') : `<div class="empty pb-empty">${ic('venue')}<b>No vendors here yet</b><p>When you ${filter === 'shortlist' ? 'save a vendor to consider' : filter === 'proposal' ? 'get a proposal' : 'book a vendor'}, it shows up in this list.</p><button class="btn sm ghost" data-open="pbAddV">${ic('plus')}Add a vendor</button></div>`;
    } else {
      board.innerHTML = ['shortlist', 'proposal', 'booked'].map(s => { const c = vs.filter(v => v.status === s); return `<section class="pb-col" data-col="${s}" aria-label="${VST[s][2]}"><header><span class="pb-coldot ${s}"></span><h3>${VST[s][2]}</h3><span class="pb-cnt">${c.length}</span><span class="small num pb-colsum">${M(sum(c, v => v.total))}</span></header><div class="pb-colbody">${c.map(bcard).join('') || `<p class="pb-coldrop">Drop a vendor here</p>`}</div></section>`; }).join('');
    }
  }
  function moveTo(id, status) {
    let v0, from;
    LL.update('vendors', vs => { const v = vs.find(x => x.id === id); from = v.status; v.status = status; if (status === 'booked' && v.contract === 'none') v.contract = 'pending'; if (status === 'shortlist' && v.contract === 'pending') v.contract = 'none'; v0 = v; });
    if (from === status) return;
    logV(id, `Moved from ${VST[from][2].toLowerCase()} to ${VST[status][2].toLowerCase()}`);
    toast(`${v0.name} moved to ${VST[status][2]}`, 'check'); live(`${v0.name} moved to ${VST[status][2]}`);
  }
  function sign(id) {
    let v0;
    LL.update('vendors', vs => { const v = vs.find(x => x.id === id); v.contract = 'signed'; v.status = 'booked'; if (!v.due && v.paid < v.total) { v.dueAmt = Math.round(v.total * .3); v.due = addDays(todayISO(), 14); } v0 = v; });
    const key = v0.name.split(/[\s&]/)[0].toLowerCase();
    LL.update('documents', ds => { (ds || []).forEach(d => { if (d.type === 'proposal' && d.name.toLowerCase().startsWith(key)) d.signed = true; }); });
    logV(id, 'Contract signed in the portal');
    const el = $(`.pb-vcard[data-id="${id}"]`); if (el) el.classList.add('is-flip');
    toast(`Contract signed with ${v0.name}`, 'contract');
  }
  function pay(id) {
    const v = LL.get('vendors').find(x => x.id === id);
    PAY.open({ title: v.paid ? 'Make a payment' : 'Pay deposit', sub: `${v.type} for ${LL.get('couple').short}`, payee: v.name, icon: vIcon(v), amount: v.dueAmt, split: true,
      when: `Due ${dueLine(v.due)}`,
      lines: a => [[`${v.type}, ${v.paid ? 'scheduled payment' : 'deposit to hold your date'}`, a]],
      onPaid: ({ amount, method }) => payVendor(id, amount, method), after: () => { render(); if (sheet.open) details(id); } });
  }

  /* details drawer */
  const sheet = $('#pbVSheet');
  function details(id) {
    const v = LL.get('vendors').find(x => x.id === id); if (!v) return;
    const log = [...((LL.get('vlog') || {})[id] || []), ...(SEEDLOG[id] || [])];
    sheet.dataset.id = id;
    $('#pbVSheetBody').innerHTML = `
      <div class="pb-sh-hero"><span class="ibox lg ${CAT_TONE[v.cat] || ''}">${ic(vIcon(v))}</span><div><h2 class="pb-mt" id="pbVSheetT">${esc(v.name)}</h2><span class="muted">${esc(v.type)}</span></div></div>
      <div class="pb-chips">${chipOf(VST[v.status])}${chipOf(VCT[v.contract])}</div>
      <div class="pb-sh-money"><div><span class="small">Total</span><b class="num">${M(v.total)}</b></div><div><span class="small">Paid</span><b class="num">${M(v.paid)}</b></div><div><span class="small">Left to pay</span><b class="num">${M(v.total - v.paid)}</b></div></div>
      <div class="pb-mbar"><i style="--w:${v.total ? Math.min(100, v.paid / v.total * 100) : 0}%"></i></div>
      ${due(v)}
      <div class="pb-vact">${actions(v, true)}</div>
      <section class="pb-sh-sec"><h3>Your contact</h3><div class="pb-sh-contact"><span class="pb-av" aria-hidden="true">${esc(initials(v.contact))}</span><div><b>${esc(v.contact)}</b><a href="tel:${v.phone.replace(/\D/g, '')}">${ic('phone')}${esc(v.phone)}</a><a href="mailto:${esc(v.email)}">${ic('mail')}${esc(v.email)}</a></div></div></section>
      ${v.note ? `<section class="pb-sh-sec"><h3>Notes</h3><p>${esc(v.note)}</p></section>` : ''}
      <section class="pb-sh-sec"><h3>Activity</h3>${log.length ? `<ol class="pb-log">${log.map(([d, t]) => `<li><time datetime="${d}">${LL.date(d, { month: 'short', day: 'numeric' })}</time><span>${esc(t)}</span></li>`).join('')}</ol>` : '<p class="muted">Nothing yet.</p>'}</section>`;
    if (!sheet.open) sheet.showModal();
  }

  /* move menu (popover) */
  const menu = $('#pbMoveMenu');
  function openMove(btn) {
    const id = btn.dataset.id, v = LL.get('vendors').find(x => x.id === id);
    menu.dataset.id = id;
    menu.innerHTML = `<p class="small">Move ${esc(v.name)} to</p>` + ['shortlist', 'proposal', 'booked'].map(s => `<button role="menuitem" data-to="${s}" ${s === v.status ? 'aria-current="true"' : ''}>${ic(VST[s][1])}${VST[s][2]}${s === v.status ? ic('check', 'ic pb-cur') : ''}</button>`).join('');
    menu.showPopover(); const r = btn.getBoundingClientRect(), w = menu.offsetWidth;
    menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px'; menu.style.top = Math.min(innerHeight - menu.offsetHeight - 8, r.bottom + 6) + 'px';
    menu._btn = btn; menu.querySelector('button:not([aria-current])').focus();
  }
  menu.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (!b) return; const id = menu.dataset.id; menu.hidePopover(); moveTo(id, b.dataset.to); setTimeout(() => { const c = $(`.pb-bcard[data-id="${id}"] [data-act="move"]`); c && c.focus(); }); });
  menu.addEventListener('keydown', e => { const bs = $$('button', menu), i = bs.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); } });
  menu.addEventListener('toggle', e => { if (e.newState === 'closed' && menu._btn && menu.contains(document.activeElement)) menu._btn.focus(); });

  root.addEventListener('click', e => {
    const f = e.target.closest('#pbVFilter button'); if (f) { filter = f.dataset.f; render(); return; }
    const w = e.target.closest('#pbVView button'); if (w) { view = w.dataset.view; localStorage.setItem('pb:vview', view); render(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const id = a.dataset.id, act = a.dataset.act;
    if (act === 'sign') sign(id); if (act === 'pay') pay(id); if (act === 'details') details(id); if (act === 'move') openMove(a);
  });
  sheet.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (!a) return; if (a.dataset.act === 'sign') { sign(a.dataset.id); details(a.dataset.id); } if (a.dataset.act === 'pay') pay(a.dataset.id); });
  draggable(board, '.pb-bcard', {
    target: '.pb-col', drop: (item, col) => { if (col) moveTo(item.dataset.id, col.dataset.col); }
  });

  /* add vendor */
  const addF = $('#pbAddVForm');
  addF.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#avName').value.trim(), total = +$('#avTotal').value.replace(/[^\d.]/g, '');
    $('#avName').setAttribute('aria-invalid', !name); $('#avNameE').textContent = name ? '' : 'Give the vendor a name.';
    if (!name) { $('#avName').focus(); return; }
    const [type, cat] = $('#avType').value.split('|'), status = addF.querySelector('[name=avStatus]:checked').value;
    const id = 'v' + Date.now().toString(36);
    LL.update('vendors', vs => { vs.push({ id, cat, type, name, contact: $('#avContact').value.trim() || 'Not set', phone: $('#avPhone').value.trim() || '', email: $('#avEmail').value.trim() || '', status, contract: status === 'booked' ? 'pending' : 'none', total: total || 0, paid: 0, due: null, dueAmt: 0, note: $('#avNote').value.trim() }); });
    logV(id, 'Added to your vendor team'); UI.closeModal('pbAddV'); addF.reset(); filter = 'all'; render();
    toast(`${name} added`, 'plus');
    setTimeout(() => { const c = $(`[data-id="${id}"]`); if (c) { c.scrollIntoView({ block: 'center', behavior: RM.matches ? 'auto' : 'smooth' }); c.classList.add('is-new'); } }, 60);
  });

  LL.on('vendors', render); render();
}

/* =====================================================================
   GUESTS + SEATING
   ===================================================================== */
const GROUP_C = { 'Maya’s family': '#5566c4', 'Theo’s family': '#a8604c', 'College friends': '#56705a', 'Work friends': '#b08a3e', 'Family friends': '#6b2233' };
const gColor = g => GROUP_C[g] || '#66736d';
const RSVP = { yes: ['ok', 'Attending'], pending: ['warn', 'Waiting'], no: ['err', 'Declined'] };
const MEALS = { beef: 'Beef', fish: 'Fish', veg: 'Vegetarian', kids: 'Kids' };
const avHue = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

function initGuests() {
  syncCaterer();
  const tabs = $$('#pbGTabs [role=tab]');
  function showTab(name, focus) {
    tabs.forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; if (on && focus) t.focus(); });
    window.history.replaceState(null, '', name === 'seat' ? '#seating' : location.pathname);
    if (name === 'seat') seat.render();
  }
  tabs.forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));
  $('#pbGTabs').addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'); showTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.tab, true); });

  /* ---- guest list ---- */
  const st = { q: '', side: '', group: '', rsvp: '', sort: 'name', dir: 1, sel: new Set() };
  const tbody = $('#pbGBody');
  let selfWrite = false;
  const tName = id => id ? (LL.get('tables').find(t => t.id === id) || {}).name : '';

  function stats() {
    const gs = LL.get('guests'), h = heads(gs);
    tween($('#gsInvited'), h.invited); $('#gsInvitedSub').textContent = `${gs.length} invitations, ${h.invited - gs.length} plus-ones`;
    tween($('#gsYes'), h.confirmed); $('#gsYesSub').textContent = `of ${h.target} you’re planning for`;
    $('#gsYesRing').style.setProperty('--p', Math.min(100, Math.round(h.confirmed / h.target * 100)));
    tween($('#gsPending'), h.pending); $('#gsPendingSub').textContent = `${gs.filter(g => g.rsvp === 'pending').length} households to nudge`;
    tween($('#gsNo'), h.declined); $('#gsNoSub').textContent = h.declined ? 'Seats freed for your B list' : 'No one has declined';
    const m = meals(gs), tot = sum(Object.values(m)) || 1;
    $('#gsMeals').innerHTML = Object.entries(MEAL).map(([k, [n, c]]) => `<div class="pb-hbar"><span>${n}</span><div class="pb-hb"><i style="--w:${m[k] / tot * 100}%;--c:${c}"></i></div><b class="num">${m[k]}</b></div>`).join('');
    const diets = gs.filter(g => g.rsvp === 'yes' && g.diet);
    $('#gsDiet').innerHTML = diets.length ? diets.map(g => `<li><span class="pb-av xs" style="--h:${avHue(g.name)}" aria-hidden="true">${initials(g.name)}</span><span>${esc(g.name)}</span><span class="chip blush">${esc(g.diet)}</span></li>`).join('') : `<li class="muted">No dietary needs from attending guests yet.</li>`;
    $('#gsDietN').textContent = diets.length;
    const pendN = gs.filter(g => g.rsvp === 'pending').length; $('#gsCount').textContent = '';
    $('#pbGTabs [data-tab=list] .n').textContent = gs.length;
    $('#pbGTabs [data-tab=seat] .n').textContent = gs.filter(g => g.rsvp === 'yes' && !g.table).length || '';
  }
  function filtered() {
    const q = st.q.toLowerCase();
    return LL.get('guests').filter(g => (!q || (g.name + ' ' + g.email + ' ' + g.diet).toLowerCase().includes(q)) && (!st.side || g.side === st.side) && (!st.group || g.group === st.group) && (!st.rsvp || g.rsvp === st.rsvp))
      .sort((a, b) => { const k = st.sort, av = k === 'table' ? (a.table || 'Z') : String(a[k]), bv = k === 'table' ? (b.table || 'Z') : String(b[k]); return av.localeCompare(bv) * st.dir || a.name.localeCompare(b.name); });
  }
  const opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
  function row(g) {
    return `<tr data-id="${g.id}" data-rsvp="${g.rsvp}" class="${st.sel.has(g.id) ? 'is-sel' : ''}">
      <td class="c-sel"><input type="checkbox" class="pb-cb" ${st.sel.has(g.id) ? 'checked' : ''} aria-label="Select ${esc(g.name)}"></td>
      <td class="c-name"><span class="pb-av" style="--h:${avHue(g.name)}" aria-hidden="true">${initials(g.name)}</span><div><b>${esc(g.name)}</b><span class="small">${esc(g.email)}</span></div></td>
      <td class="c-side" data-l="Side"><span class="pb-side ${g.side === 'Maya' ? 'm' : 't'}">${g.side}</span></td>
      <td class="c-group" data-l="Group"><span class="pb-gdot" style="--c:${gColor(g.group)}"></span>${esc(g.group)}</td>
      <td class="c-rsvp" data-l="RSVP"><select class="pb-sel rsvp" data-f="rsvp" aria-label="RSVP for ${esc(g.name)}">${opt('yes', 'Attending', g.rsvp)}${opt('pending', 'Waiting', g.rsvp)}${opt('no', 'Declined', g.rsvp)}</select></td>
      <td class="c-plus" data-l="Plus-one"><label class="switch pb-switch"><input type="checkbox" data-f="plusOne" ${g.plusOne ? 'checked' : ''}><i></i><span class="sr-only">Plus-one for ${esc(g.name)}</span></label></td>
      <td class="c-meal" data-l="Meal"><select class="pb-sel" data-f="meal" aria-label="Meal for ${esc(g.name)}">${Object.entries(MEALS).map(([k, t]) => opt(k, t, g.meal)).join('')}</select></td>
      <td class="c-diet" data-l="Dietary"><input class="pb-inline" data-f="diet" value="${esc(g.diet)}" placeholder="None" aria-label="Dietary needs for ${esc(g.name)}"></td>
      <td class="c-table" data-l="Table">${g.table ? `<button class="pb-tlink" data-goto="${g.table}">${ic('table')}${esc(tName(g.table))}</button>` : g.rsvp === 'yes' ? `<button class="pb-tlink is-none" data-goto="">Not seated</button>` : '<span class="faint">–</span>'}</td>
    </tr>`;
  }
  function renderList() {
    const rows = filtered(), all = LL.get('guests').length;
    tbody.innerHTML = rows.map(row).join('');
    $('#pbGEmpty').hidden = rows.length > 0; $('#pbGTable').hidden = !rows.length;
    $('#gsShowing').textContent = rows.length === all ? `${all} guests` : `Showing ${rows.length} of ${all}`;
    $$('#pbGTable th[data-sort]').forEach(th => th.setAttribute('aria-sort', th.dataset.sort === st.sort ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'));
    $$('#pbRsvpSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === st.rsvp));
    bulk();
  }
  function bulk() {
    const n = st.sel.size, bar = $('#pbBulk'); bar.hidden = !n; $('#pbBulkN').textContent = `${n} selected`;
    const vis = filtered().map(g => g.id), all = $('#pbSelAll');
    all.checked = vis.length > 0 && vis.every(id => st.sel.has(id)); all.indeterminate = !all.checked && vis.some(id => st.sel.has(id));
  }
  function setField(id, f, val) {
    let note = '';
    selfWrite = true;
    LL.update('guests', gs => {
      const g = gs.find(x => x.id === id); g[f] = val;
      if (g.table && (f === 'rsvp' && val !== 'yes')) { note = `${g.name} was taken off ${tName(g.table)} since they’re no longer attending.`; g.table = null; }
      if (g.table && f === 'plusOne' && val) {
        const t = LL.get('tables').find(x => x.id === g.table), used = sum(gs.filter(x => x.table === g.table), x => 1 + (x.plusOne ? 1 : 0));
        if (used > t.seats) { note = `${t.name} is full, so ${g.name} and their plus-one need a new table.`; g.table = null; }
      }
    });
    selfWrite = false;
    syncCaterer(); stats();
    const tr = tbody.querySelector(`tr[data-id="${id}"]`); if (tr) { tr.dataset.rsvp = LL.get('guests').find(x => x.id === id).rsvp; if (f !== 'diet') { const nt = row(LL.get('guests').find(x => x.id === id)); const tmp = document.createElement('tbody'); tmp.innerHTML = nt; tr.querySelector('.c-table').replaceWith(tmp.querySelector('.c-table')); } }
    if (note) toast(note, 'info'); else if (f !== 'diet') live('Saved');
    if (f === 'rsvp') { const g = LL.get('guests').find(x => x.id === id), h = heads(); toast(`${g.name}: ${RSVP[val][1].toLowerCase()}. Headcount is now ${h.confirmed}.`, val === 'yes' ? 'check' : 'info'); }
  }
  tbody.addEventListener('change', e => {
    const tr = e.target.closest('tr'); if (!tr) return; const id = tr.dataset.id;
    if (e.target.classList.contains('pb-cb')) { e.target.checked ? st.sel.add(id) : st.sel.delete(id); tr.classList.toggle('is-sel', e.target.checked); bulk(); return; }
    const f = e.target.dataset.f; if (!f) return;
    setField(id, f, e.target.type === 'checkbox' ? e.target.checked : f === 'diet' ? e.target.value.trim() : e.target.value);
  });
  tbody.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.f === 'diet') e.target.blur(); });
  tbody.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (!b) return; showTab('seat'); if (b.dataset.goto) setTimeout(() => { const t = $(`.pb-tbl[data-t="${b.dataset.goto}"] .pb-top`); if (t) { t.focus(); t.closest('.pb-tbl').classList.add('is-ping'); } }, 50); });
  $('#pbSelAll').addEventListener('change', e => { filtered().forEach(g => e.target.checked ? st.sel.add(g.id) : st.sel.delete(g.id)); renderList(); });
  $('#pbGSearch').addEventListener('input', e => { st.q = e.target.value; renderList(); });
  $('#pbGSide').addEventListener('change', e => { st.side = e.target.value; renderList(); });
  $('#pbGGroup').addEventListener('change', e => { st.group = e.target.value; renderList(); });
  $('#pbRsvpSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.rsvp = b.dataset.r; renderList(); });
  $$('#pbGTable th[data-sort] button').forEach(b => b.addEventListener('click', () => { const k = b.parentElement.dataset.sort; st.dir = st.sort === k ? -st.dir : 1; st.sort = k; renderList(); }));
  $('#pbBulkClear').onclick = () => { st.sel.clear(); renderList(); };
  $('#pbBulkRemind').onclick = () => {
    const gs = LL.get('guests').filter(g => st.sel.has(g.id)), pend = gs.filter(g => g.rsvp === 'pending');
    if (!pend.length) { toast('Everyone you picked has already replied', 'info'); return; }
    toast(`RSVP reminder sent to ${pend.length} guest${pend.length > 1 ? 's' : ''}${gs.length > pend.length ? `, skipped ${gs.length - pend.length} who replied` : ''}`, 'send');
    st.sel.clear(); renderList();
  };
  $('#pbBulkYes').onclick = () => { const ids = [...st.sel]; selfWrite = true; LL.update('guests', gs => gs.forEach(g => { if (ids.includes(g.id)) g.rsvp = 'yes'; })); selfWrite = false; syncCaterer(); toast(`${ids.length} marked attending`, 'check'); st.sel.clear(); stats(); renderList(); };
  const groups = [...new Set(LL.get('guests').map(g => g.group))];
  $('#pbGGroup').insertAdjacentHTML('beforeend', groups.map(g => `<option>${esc(g)}</option>`).join(''));
  $('#agGroup').innerHTML = groups.map(g => `<option>${esc(g)}</option>`).join('');
  $('#pbAddGForm').addEventListener('submit', e => {
    e.preventDefault(); const name = $('#agName').value.trim(), email = $('#agEmail').value.trim();
    const bad = !name ? ['agName', 'Add their name.'] : email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? ['agEmail', 'That email looks incomplete.'] : null;
    $$('#pbAddGForm .pb-err').forEach(x => x.textContent = ''); $$('#pbAddGForm [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    if (bad) { $('#' + bad[0]).setAttribute('aria-invalid', 'true'); $('#' + bad[0] + 'E').textContent = bad[1]; $('#' + bad[0]).focus(); return; }
    const f = e.target, id = 'g' + Date.now().toString(36);
    selfWrite = true;
    LL.update('guests', gs => { gs.unshift({ id, name, email, side: f.querySelector('[name=agSide]:checked').value, group: $('#agGroup').value, rsvp: $('#agRsvp').value, plusOne: $('#agPlus').checked, meal: $('#agMeal').value, diet: $('#agDiet').value.trim(), table: null }); });
    selfWrite = false; syncCaterer();
    UI.closeModal('pbAddG'); f.reset(); st.q = ''; $('#pbGSearch').value = ''; stats(); renderList(); toast(`${name} added to your guest list`, 'plus');
    const tr = tbody.querySelector(`tr[data-id="${id}"]`); if (tr) tr.classList.add('is-new');
  });

  /* ---- seating ---- */
  const seat = (() => {
    const plan = $('#pbPlan'), listEl = $('#pbUnseated');
    let sel = null, q = '', clearArm = 0;
    const POS = { T1: [15, 26], T2: [15, 59], T3: [85, 26], T4: [85, 59], T5: [20, 86], T6: [40, 86], T7: [60, 86], T8: [80, 86] };
    const need = g => 1 + (g.plusOne ? 1 : 0);
    const used = (gs, tid, except) => sum(gs.filter(g => g.table === tid && g.id !== except), need);
    function seatsOf(gs, t) { const out = []; gs.filter(g => g.table === t.id).forEach(g => { out.push({ g, plus: false }); if (g.plusOne) out.push({ g, plus: true }); }); return out; }
    function tableHTML(t, gs) {
      if (t.shape !== 'round') return `<div class="pb-tbl sweet" data-t="${t.id}" data-nodrop style="--x:50;--y:10"><div class="pb-sw"><span class="pb-seat couple" title="Maya">M</span><span class="pb-swt"><b>Sweetheart</b><small>Just the two of you</small></span><span class="pb-seat couple" title="Theo">T</span></div></div>`;
      const occ = seatsOf(gs, t), n = occ.length, [x, y] = POS[t.id] || [50, 50];
      const s = sel && gs.find(g => g.id === sel), room = s ? t.seats - used(gs, t.id, s.id) >= need(s) : true;
      const seats = Array.from({ length: t.seats }, (_, i) => {
        const a = i * 360 / t.seats - 90, o = occ[i];
        if (!o) return `<span class="pb-seat empty" style="--a:${a}deg" aria-hidden="true"></span>`;
        const lab = o.plus ? `Guest of ${o.g.name}` : o.g.name;
        return `<button class="pb-seat taken${o.plus ? ' plus' : ''}${sel === o.g.id ? ' is-sel' : ''}" data-g="${o.g.id}" style="--a:${a}deg;--c:${gColor(o.g.group)}" aria-label="${esc(lab)}, ${t.name}. Select to move" title="${esc(lab)}">${o.plus ? '+1' : initials(o.g.name)}</button>`;
      }).join('');
      return `<div class="pb-tbl${n >= t.seats ? ' is-full-t' : ''}${sel ? (room ? ' can-drop' : ' no-room') : ''}" data-t="${t.id}" style="--x:${x};--y:${y};--fill:${n / t.seats * 100}">
        <button class="pb-top" data-t="${t.id}" aria-label="${t.name}, ${n} of ${t.seats} seats taken.${sel ? (room ? ' Seat selected guest here.' : ' Not enough room for the selected guest.') : ' Open table details.'}"><b>${t.name.replace('Table ', '')}</b><small class="num">${n}/${t.seats}</small></button>${seats}</div>`;
    }
    function render() {
      const gs = LL.get('guests'), tables = LL.get('tables'), focusKey = document.activeElement && (document.activeElement.dataset.g ? 'g:' + document.activeElement.dataset.g : document.activeElement.classList.contains('pb-top') ? 't:' + document.activeElement.dataset.t : '');
      plan.innerHTML = `<div class="pb-floor" aria-hidden="true"><span>Dance floor</span></div><div class="pb-stage" aria-hidden="true">${ic('music')}Band</div><div class="pb-lbl bar" aria-hidden="true">${ic('glass')}Bar</div><div class="pb-lbl door" aria-hidden="true">${ic('arrow')}Barn doors</div>` + tables.map(t => tableHTML(t, gs)).join('');
      // sidebar
      const yes = gs.filter(g => g.rsvp === 'yes'), un = yes.filter(g => !g.table), shown = un.filter(g => !q || g.name.toLowerCase().includes(q));
      const byG = {}; shown.forEach(g => (byG[g.group] = byG[g.group] || []).push(g));
      listEl.innerHTML = un.length ? (Object.keys(byG).length ? Object.entries(byG).map(([grp, arr]) => `<li class="pb-ugrp"><span class="pb-gdot" style="--c:${gColor(grp)}"></span>${esc(grp)}<span class="num">${arr.length}</span></li>` + arr.map(g => `<li><button class="pb-gchip${sel === g.id ? ' is-sel' : ''}" data-g="${g.id}" aria-pressed="${sel === g.id}" style="--c:${gColor(g.group)}"><span class="pb-handle" aria-hidden="true">${ic('drag')}</span><span class="pb-av xs" style="--h:${avHue(g.name)}" aria-hidden="true">${initials(g.name)}</span><span class="nm">${esc(g.name)}</span>${g.plusOne ? '<span class="pb-p1" aria-label="plus one">+1</span>' : ''}</button></li>`).join('')).join('') : `<li class="muted pb-unone">No one matches “${esc(q)}”.</li>`)
        : `<li class="pb-alldone">${ic('check-c')}<b>Everyone attending has a seat</b><span class="small">New yes RSVPs will show up here.</span></li>`;
      const seatedHC = sum(yes.filter(g => g.table), need), tot = sum(yes, need), unHC = tot - seatedHC;
      tween($('#ssSeated'), seatedHC); $('#ssOf').textContent = `of ${tot} attending seated`;
      $('#ssBar').style.setProperty('--w', (tot ? seatedHC / tot * 100 : 0) + '%');
      $('#ssUn').textContent = un.length ? `${un.length} to seat (${unHC} seats)` : 'All seated';
      const pend = gs.filter(g => g.rsvp === 'pending').length, no = gs.filter(g => g.rsvp === 'no').length;
      $('#ssWhy').innerHTML = `${ic('info')}<span>Only guests who said yes can be seated. ${pend} waiting and ${no} declined ${pend + no === 1 ? 'isn’t' : 'aren’t'} shown. <a href="#" data-gotolist>Update RSVPs</a></span>`;
      $('#pbAuto').disabled = !un.length;
      // selection bar
      const s = sel && gs.find(g => g.id === sel), bar = $('#pbSelBar');
      bar.hidden = !s;
      if (s) $('#pbSelTxt').innerHTML = `<b>${esc(s.name)}${s.plusOne ? ' +1' : ''}</b> ${s.table ? `is at ${esc(tName(s.table))}. Pick another table, or take them off.` : `needs ${need(s)} seat${need(s) > 1 ? 's' : ''}. Pick a table.`}`;
      $('#pbUnseat').hidden = !(s && s.table);
      plan.classList.toggle('has-sel', !!s);
      if (focusKey) { const [k, v] = focusKey.split(':'); const el = k === 'g' ? $(`[data-g="${v}"]`, k === 'g' && listEl.querySelector(`[data-g="${v}"]`) ? listEl : plan) : $(`.pb-top[data-t="${v}"]`, plan); if (el && document.activeElement === document.body) el.focus({ preventScroll: true }); }
    }
    function flash() { const s = $('#pbSaved'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); $('#pbSavedT').textContent = 'Saved just now'; }
    function assign(gid, tid, quiet) {
      const gs = LL.get('guests'), g = gs.find(x => x.id === gid); if (!g || g.rsvp !== 'yes') return false;
      if (tid) {
        const t = LL.get('tables').find(x => x.id === tid); if (!t || t.shape !== 'round') { toast('The sweetheart table is just for the two of you', 'heart'); return false; }
        if (g.table === tid) { sel = null; render(); return true; }
        const free = t.seats - used(gs, tid, gid);
        if (free < need(g)) { toast(free ? `${t.name} has ${free} open seat, ${g.name} needs ${need(g)}` : `${t.name} is full`, 'alert'); shake($(`.pb-tbl[data-t="${tid}"]`)); live(`${t.name} doesn’t have room`); return false; }
        g.table = tid; LL.set('guests', gs); sel = null; render(); flash();
        const el = $(`.pb-tbl[data-t="${tid}"]`); if (el) { el.classList.add('is-ping'); $$(`[data-g="${gid}"]`, el).forEach(s => s.classList.add('is-in')); }
        if (!quiet) live(`${g.name} seated at ${t.name}`);
      } else { const from = tName(g.table); g.table = null; LL.set('guests', gs); sel = null; render(); flash(); live(`${g.name} taken off ${from}`); toast(`${g.name} is back in the to-seat list`, 'info'); }
      stats(); return true;
    }
    function select(gid) { sel = sel === gid ? null : gid; render(); if (sel) { const g = LL.get('guests').find(x => x.id === sel); live(`${g.name} selected. Choose a table.`); } }
    function auto() {
      const gs = LL.get('guests'), tables = LL.get('tables').filter(t => t.shape === 'round');
      const un = gs.filter(g => g.rsvp === 'yes' && !g.table); const byG = {}; un.forEach(g => (byG[g.group] = byG[g.group] || []).push(g));
      let placed = 0, left = 0;
      Object.values(byG).sort((a, b) => sum(b, need) - sum(a, need)).forEach(arr => {
        arr.sort((a, b) => need(b) - need(a)).forEach(g => {
          const free = t => t.seats - used(gs, t.id);
          const same = tables.filter(t => free(t) >= need(g) && gs.some(x => x.table === t.id && x.group === g.group)).sort((a, b) => free(a) - free(b));
          const empty = tables.filter(t => free(t) >= need(g)).sort((a, b) => free(b) - free(a));
          const t = same[0] || empty[0]; if (t) { g.table = t.id; placed++; } else left++;
        });
      });
      LL.set('guests', gs); render(); flash(); stats();
      $$('.pb-seat.taken', plan).forEach((s, i) => { s.style.setProperty('--d', (i % 16) * 25 + 'ms'); s.classList.add('is-in'); });
      toast(left ? `Seated ${placed} by group, ${left} need a table with more room` : `Seated ${placed} guests, grouped by who they know`, 'spark');
    }
    function tableSheet(tid) {
      const t = LL.get('tables').find(x => x.id === tid), gs = LL.get('guests'), occ = gs.filter(g => g.table === tid), d = $('#pbTSheet');
      d.dataset.t = tid; $('#pbTSheetT').textContent = t.name;
      $('#pbTSheetSub').textContent = `${sum(occ, need)} of ${t.seats} seats taken`;
      $('#pbTSheetBody').innerHTML = occ.length ? `<ul class="pb-tlist">${occ.map(g => `<li><span class="pb-av xs" style="--h:${avHue(g.name)}" aria-hidden="true">${initials(g.name)}</span><div><b>${esc(g.name)}${g.plusOne ? ' <span class="pb-p1">+1</span>' : ''}</b><span class="small"><span class="pb-gdot" style="--c:${gColor(g.group)}"></span>${esc(g.group)}, ${MEALS[g.meal].toLowerCase()}${g.diet ? ', ' + esc(g.diet.toLowerCase()) : ''}</span></div><button class="btn sm ghost" data-rm="${g.id}">${ic('x')}Remove</button></li>`).join('')}</ul>`
        : `<div class="empty">${ic('table')}<p>No one here yet. Select a guest, then this table, or drag them over.</p></div>`;
      if (!d.open) d.showModal();
    }
    plan.addEventListener('click', e => {
      const sb = e.target.closest('.pb-seat.taken'); if (sb) { select(sb.dataset.g); return; }
      const tb = e.target.closest('.pb-top'); if (tb) { if (sel) assign(sel, tb.dataset.t); else tableSheet(tb.dataset.t); return; }
      if (e.target.closest('.sweet') && sel) assign(sel, 'T0');
    });
    listEl.addEventListener('click', e => { const c = e.target.closest('.pb-gchip'); if (c) select(c.dataset.g); });
    $('#pbSeatWrap').addEventListener('click', e => { if (e.target.closest('[data-gotolist]')) { e.preventDefault(); showTab('list', true); } });
    $('#pbSelCancel').onclick = () => { sel = null; render(); };
    $('#pbUnseat').onclick = () => sel && assign(sel, null);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sel && !$('dialog[open]')) { sel = null; render(); } });
    $('#pbUSearch').addEventListener('input', e => { q = e.target.value.toLowerCase(); render(); });
    $('#pbAuto').onclick = auto;
    $('#pbClear').onclick = () => {
      const b = $('#pbClear');
      if (Date.now() - clearArm > 3000) { clearArm = Date.now(); b.classList.add('is-armed'); b.lastChild.textContent = 'Tap again to clear'; setTimeout(() => { b.classList.remove('is-armed'); b.lastChild.textContent = 'Clear tables'; }, 3000); return; }
      clearArm = 0; LL.update('guests', gs => gs.forEach(g => g.table = null)); sel = null; render(); flash(); stats(); b.classList.remove('is-armed'); b.lastChild.textContent = 'Clear tables'; toast('All tables cleared', 'info');
    };
    $('#pbTSheet').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; assign(b.dataset.rm, null); tableSheet($('#pbTSheet').dataset.t); });
    const ghost = item => { const g = LL.get('guests').find(x => x.id === item.dataset.g), el = document.createElement('div'); el.className = 'pb-dragchip'; el.style.setProperty('--c', gColor(g.group)); el.innerHTML = `<span class="pb-av xs" style="--h:${avHue(g.name)}">${initials(g.name)}</span>${esc(g.name)}${g.plusOne ? '<span class="pb-p1">+1</span>' : ''}`; return el; };
    const can = (item, t) => { if (t.classList.contains('pb-uside')) return true; if (t.hasAttribute('data-nodrop')) return false; const gs = LL.get('guests'), g = gs.find(x => x.id === item.dataset.g), tb = LL.get('tables').find(x => x.id === t.dataset.t); return tb.seats - used(gs, tb.id, g.id) >= need(g); };
    const drop = (item, t) => { if (!t) return; if (t.classList.contains('pb-uside')) { const g = LL.get('guests').find(x => x.id === item.dataset.g); if (g.table) assign(g.id, null); return; } assign(item.dataset.g, t.hasAttribute('data-nodrop') ? 'T0' : t.dataset.t); };
    const startDrag = item => { sel = null; $$('.pb-tbl[data-t]', plan).forEach(t => { if (t.hasAttribute('data-nodrop')) return; t.classList.toggle('drop-ok', can(item, t)); }); };
    const opts = { target: '.pb-tbl, .pb-uside', ghost, can, drop, start: startDrag };
    draggable(listEl, '.pb-gchip', opts);
    draggable(plan, '.pb-seat.taken', opts);
    document.addEventListener('pointerup', () => $$('.drop-ok', plan).forEach(t => t.classList.remove('drop-ok')));
    return { render };
  })();

  LL.on('guests', () => { if (selfWrite) return; stats(); renderList(); if (!$('#pbSeatWrap').hidden) seat.render(); });
  stats(); renderList();
  showTab(location.hash === '#seating' ? 'seat' : 'list');
}

/* =====================================================================
   CATERING
   ===================================================================== */
function initCatering() {
  syncCaterer();
  let basis = 'projected';
  function headcount() {
    const h = heads(), cat = LL.get('catering');
    tween($('#ccYes'), h.confirmed); $('#ccTarget').textContent = h.target;
    $('#ccRing').style.setProperty('--p', Math.min(100, Math.round(h.confirmed / h.target * 100)));
    $('#ccProj').textContent = h.projected; $('#ccProjWhy').textContent = h.declined ? `${h.target} planned, less ${h.declined} who declined` : `Everyone not declined, up to ${h.target}`;
    $('#ccPend').textContent = h.pending;
    const m = meals(), tot = sum(Object.values(m)) || 1;
    $('#ccMeals').innerHTML = `<div class="pb-stack" role="img" aria-label="${Object.entries(m).map(([k, v]) => `${v} ${MEAL[k][0]}`).join(', ')}">${Object.entries(m).map(([k, v]) => `<i style="--w:${v / tot * 100}%;--c:${MEAL[k][1]}"></i>`).join('')}</div><ul class="pb-legend">${Object.entries(m).map(([k, v]) => `<li><span class="pb-gdot" style="--c:${MEAL[k][1]}"></span>${MEAL[k][0]}<b class="num">${v}</b></li>`).join('')}</ul>`;
    const vegMain = cat.courses.find(c => c.id === 'c3').chosen.some(o => /vegetarian/i.test(o));
    $('#ccVegNote').hidden = !(m.veg && !vegMain);
    $('#ccVegN').textContent = m.veg;
    const diets = LL.get('guests').filter(g => g.rsvp === 'yes' && g.diet), byD = {};
    diets.forEach(g => (byD[g.diet] = byD[g.diet] || []).push(g.name));
    $('#ccDiet').innerHTML = diets.length ? Object.entries(byD).map(([d, ns]) => `<li><span class="chip blush">${esc(d)}<b class="num">${ns.length}</b></span><span class="small">${ns.map(esc).join(', ')}</span></li>`).join('') : '<li class="muted">No dietary needs from attending guests yet.</li>';
    estimate();
  }
  function estimate() {
    const h = heads(), cat = LL.get('catering'), n = basis === 'confirmed' ? h.confirmed : basis === 'target' ? h.target : h.projected, c = cost(n, cat);
    $$('#ccBasis button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.b === basis); b.querySelector('.n').textContent = b.dataset.b === 'confirmed' ? h.confirmed : b.dataset.b === 'target' ? h.target : h.projected; });
    $('#ccLineFood').textContent = `${cat.style} dinner, ${M(cat.perGuest)} × ${n} guests`;
    tm($('#ccFood'), c.food); tm($('#ccSvc'), c.service); tm($('#ccTax'), c.tax); tm($('#ccTotal'), c.total);
    $('#ccPer').textContent = MC(c.total / Math.max(n, 1)) + ' per guest, all in';
    const t = LL.get('budget').find(b => b.id === 'catering').target, d = c.total - t;
    $('#ccVsT').innerHTML = `${ic(d > 0 ? 'alert' : 'check-c')}<span>${d > 0 ? `${M(d)} over` : `${M(-d)} under`} your ${M(t)} catering target</span>`;
    $('#ccVsT').className = 'pb-vs ' + (d > 0 ? 'over' : 'under');
    const all = [['confirmed', h.confirmed], ['projected', h.projected], ['target', h.target]];
    $('#ccCompare').innerHTML = all.map(([k, v]) => `<div class="${k === basis ? 'on' : ''}"><span class="small">${k === 'confirmed' ? 'Confirmed now' : k === 'projected' ? 'Projected' : 'At your target'}</span><b class="num">${M(cost(v, cat).total)}</b></div>`).join('');
  }
  function menu() {
    const cat = LL.get('catering');
    $('#ccMenu').innerHTML = cat.courses.map(c => `<fieldset class="pb-course${c.chosen.length === c.pick ? ' is-done' : ''}" data-c="${c.id}">
      <legend><span class="pb-cname">${esc(c.course)}</span><span class="pb-pick" aria-live="polite"><b class="num">${c.chosen.length}</b> of ${c.pick} chosen</span></legend>
      <div class="pb-opts">${c.options.map((o, i) => { const on = c.chosen.includes(o), id = `${c.id}o${i}`; return `<div class="pb-opt"><input type="${c.pick === 1 ? 'radio' : 'checkbox'}" name="${c.id}" id="${id}" value="${esc(o)}" ${on ? 'checked' : ''}><label for="${id}"><span class="pb-tick" aria-hidden="true">${ic('check')}</span><span>${esc(o.replace(/ \(vegetarian\)/i, ''))}${/vegetarian/i.test(o) ? '<small>Vegetarian</small>' : ''}</span></label></div>`; }).join('')}</div>
      <p class="pb-limit small" hidden>You can pick ${c.pick}. Unselect one first.</p>
    </fieldset>`).join('');
    const open = cat.courses.filter(c => c.chosen.length < c.pick);
    $('#ccMenuState').innerHTML = open.length ? `${ic('info')}${open.map(c => c.course).join(' and ')} still open` : `${ic('check-c')}Every course is chosen`;
    $('#ccMenuState').className = 'pb-mstate ' + (open.length ? 'open' : 'done');
  }
  $('#ccMenu').addEventListener('change', e => {
    const fs = e.target.closest('fieldset'), cid = fs.dataset.c, val = e.target.value;
    const cat = LL.get('catering'), c = cat.courses.find(x => x.id === cid);
    if (c.pick === 1) c.chosen = [val];
    else if (e.target.checked) { if (c.chosen.length >= c.pick) { e.target.checked = false; const l = fs.querySelector('.pb-limit'); l.hidden = false; shake(fs.querySelector('legend .pb-pick')); clearTimeout(l._t); l._t = setTimeout(() => l.hidden = true, 3200); live(l.textContent); return; } c.chosen.push(val); }
    else c.chosen = c.chosen.filter(x => x !== val);
    LL.set('catering', cat); const fid = e.target.id; menu(); headcount(); const n = $('#' + fid); n && n.focus();
  });
  $('#ccBasis').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; basis = b.dataset.b; estimate(); });
  // tasting
  const cat0 = LL.get('catering');
  $('#ccTDate').value = cat0.tasting.date || ''; $('#ccTNotes').value = cat0.tasting.notes || '';
  const tWhen = () => { const d = $('#ccTDate').value; $('#ccTWhen').textContent = d ? `${LL.date(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${LL.daysUntil(d) >= 0 ? dueWhen(d) : 'done'}` : 'Pick a date'; };
  tWhen(); $('#ccTDate').addEventListener('input', tWhen);
  $('#ccTForm').addEventListener('submit', e => {
    e.preventDefault(); const date = $('#ccTDate').value, notes = $('#ccTNotes').value.trim();
    LL.update('catering', c => { c.tasting = { date, notes }; });
    if (date) LL.update('events', ev => { (ev || []).forEach(x => { if (x.type === 'tasting' && /smoke/i.test(x.title)) x.date = date; }); });
    $('#ccTSaved').textContent = 'Saved'; setTimeout(() => $('#ccTSaved').textContent = '', 2500); toast('Tasting notes saved', 'check');
  });
  $('#ccSend').addEventListener('click', () => {
    const cat = LL.get('catering'), h = heads(), m = meals(), c = LL.get('couple');
    const open = cat.courses.filter(x => x.chosen.length < x.pick);
    const text = `Hi Simone! Here are our menu picks for ${cat.vendor}. ` + cat.courses.filter(x => x.chosen.length).map(x => `${x.course}: ${x.chosen.join(', ')}.`).join(' ') +
      ` We have ${h.confirmed} confirmed so far (${m.beef} beef, ${m.fish} fish, ${m.veg} vegetarian, ${m.kids} kids).` + (open.length ? ` Still deciding on ${open.map(x => x.course.toLowerCase()).join(' and ')}.` : '');
    LL.update('messages', ms => { ms.push({ id: 'm' + Date.now().toString(36), from: c.p1, role: 'couple', t: new Date().toISOString().slice(0, 19), text }); });
    const b = $('#ccSend'); b.classList.add('is-sent'); b.innerHTML = `${ic('check')}Sent to Simone`; setTimeout(() => { b.classList.remove('is-sent'); b.innerHTML = `${ic('send')}Send final selections to Simone`; }, 3500);
    toast('Your selections are in Messages for Simone', 'send');
  });
  $('#ccVendor').textContent = cat0.vendor; $('#ccStyle').textContent = cat0.style;
  LL.on('guests', () => { syncCaterer(); headcount(); });
  menu(); headcount();
}

/* =====================================================================
   BUDGET
   ===================================================================== */
const DONUT_C = ['#1b2a24', '#5566c4', '#6b2233', '#56705a', '#c9ac6e', '#a8604c', '#9fb39b', '#8b97dc', '#e3b8ab', '#3a4a43', '#cbd7ee', '#d9c79a'];
function budgetRows() {
  const B = LL.get('budget'), vs = LL.get('vendors'), inv = LL.get('invoices');
  return B.map((c, i) => {
    let items, committed, paid;
    if (c.id === 'planner') { items = inv.map(x => ({ kind: 'inv', ...x })); committed = sum(inv, x => x.amount); paid = sum(inv.filter(x => x.status === 'paid'), x => x.amount); }
    else { items = vs.filter(v => v.cat === c.id).map(v => ({ kind: 'v', ...v })); committed = sum(items.filter(v => v.status !== 'shortlist'), v => v.total); paid = sum(items, v => v.paid); }
    const diff = c.target - committed, state = !committed ? 'open' : Math.abs(diff) <= c.target * .03 ? 'on' : diff < 0 ? 'over' : 'under';
    return { ...c, color: DONUT_C[i % DONUT_C.length], items, committed, paid, remaining: diff, state };
  });
}
function initBudget() {
  syncCaterer();
  const couple = LL.get('couple'); let open = new Set(), hover = null, editing = null;
  // export button in the topbar
  $('.topbar .tools').insertAdjacentHTML('afterbegin', `<button class="btn ghost sm" id="bgCsv">${ic('download')}Export CSV</button>`);
  function arc(r, a0, a1) { const p = a => [150 + r * Math.sin(a * Math.PI / 180), 150 - r * Math.cos(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; }
  function donut(rows) {
    const T = sum(rows, r => r.target) || 1, G = 1.4; let a = 0;
    const segs = rows.map((r, i) => {
      const span = r.target / T * 360, a0 = a + G / 2, a1 = a + span - G / 2, mid = a + span / 2; a += span;
      const fill = r.target ? Math.min(1, r.committed / r.target) : 0, a2 = a0 + (a1 - a0) * fill;
      const lp = [150 + 118 * Math.sin(mid * Math.PI / 180), 150 - 118 * Math.cos(mid * Math.PI / 180)], pct = Math.round(r.target / T * 100);
      const light = ['#c9ac6e', '#9fb39b', '#e3b8ab', '#cbd7ee', '#d9c79a', '#8b97dc'].includes(r.color);
      return `<g class="pb-seg${hover === r.id ? ' on' : ''}" data-cat="${r.id}" tabindex="0" role="button" aria-label="${esc(r.name)}: target ${M(r.target)}, committed ${M(r.committed)}" style="--d:${i * 50}ms">
        <path class="o" d="${arc(118, a0, a1)}" stroke="${r.color}" pathLength="100"/>
        ${a1 - a0 > 1 ? `<path class="t" d="${arc(91, a0, a1)}"/>` : ''}
        ${fill > 0 && a2 - a0 > .3 ? `<path class="i${r.committed > r.target ? ' over' : ''}" d="${arc(91, a0, a2)}" stroke="${r.committed > r.target ? '' : r.color}" pathLength="100"/>` : ''}
        ${pct >= 5 ? `<text x="${lp[0].toFixed(1)}" y="${lp[1].toFixed(1)}" class="${light ? 'dk' : ''}">${pct}%</text>` : ''}</g>`;
    }).join('');
    return `<svg viewBox="0 0 300 300" class="pb-donut-svg" role="group" aria-label="Budget by category">${segs}</svg>`;
  }
  function center(rows) {
    const r = hover && rows.find(x => x.id === hover), el = $('#bgCenter');
    if (r) { el.innerHTML = `<span class="small">${esc(r.name)}</span><b class="num">${M(r.committed)}</b><span class="small">of ${M(r.target)} target</span>`; return; }
    const c = sum(rows, x => x.committed);
    el.innerHTML = `<span class="small">Committed</span><b class="num" id="bgCNum">${M(c)}</b><span class="small">of ${M(couple.budget)}</span>`;
  }
  function insights(rows) {
    const out = [], h = heads(), cat = rows.find(r => r.id === 'catering');
    if (cat) { const d = (cat.committed - cat.target) / cat.target * 100; out.push([d > 0 ? 'warn' : 'ok', 'plate', `Catering is tracking ${Math.abs(Math.round(d))}% ${d > 0 ? 'over' : 'under'} target`, `Based on ${h.projected} guests at ${M(LL.get('catering').perGuest)} each with service and tax. It moves with your RSVPs.`]); }
    rows.forEach(r => { const prop = r.items.filter(v => v.kind === 'v' && v.status === 'proposal'); if (prop.length && r.committed > r.target) out.push(['err', r.icon, `${r.name.split(' ')[0]} ${prop.length > 1 ? 'proposals are' : 'proposal is'} ${M(r.committed - r.target)} over target`, `${prop.map(v => v.name).join(' and ')} ${prop.length > 1 ? 'are' : 'is'} still a proposal, so there’s room to adjust before you sign.`]); });
    const openC = rows.filter(r => r.state === 'open'), committed = sum(rows, r => r.committed), left = couple.budget - committed;
    if (openC.length) out.push([left < sum(openC, r => r.target) ? 'warn' : 'ok', 'wallet', `${M(Math.max(0, left))} left for ${openC.length} open categor${openC.length > 1 ? 'ies' : 'y'}`, `${openC.map(r => r.name).join(', ')} still need booking. Their targets add up to ${M(sum(openC, r => r.target))}.`]);
    const vs = LL.get('vendors').filter(v => v.dueAmt > 0 && v.due && v.status !== 'shortlist'), inv = LL.get('invoices').filter(i => i.status !== 'paid');
    const nx = [...vs.map(v => [v.due, v.dueAmt, v.name]), ...inv.map(i => [i.due, i.amount, 'Linen & Lark'])].sort((a, b) => a[0].localeCompare(b[0]))[0];
    if (nx) out.push(['lark', 'cal', `Next payment: ${M(nx[1])} on ${LL.date(nx[0], { month: 'short', day: 'numeric' })}`, `To ${nx[2]}, ${dueWhen(nx[0])}. <a href="app-payments.html">See your payment schedule</a>`]);
    $('#bgInsights').innerHTML = out.slice(0, 4).map(([t, i, h1, p]) => `<article class="pb-ins ${t}"><span class="pb-ins-ic">${ic(i)}</span><div><h3>${esc(h1)}</h3><p>${p}</p></div></article>`).join('');
  }
  function stateChip(r) {
    return r.state === 'open' ? `<span class="chip">${ic('clock')}Not booked yet</span>` : r.state === 'on' ? `<span class="chip sage">${ic('check-c')}On target</span>` : r.state === 'over' ? `<span class="chip err">${ic('alert')}Over by ${M(-r.remaining)}</span>` : `<span class="chip ok">${ic('check-c')}Under by ${M(r.remaining)}</span>`;
  }
  function item(x) {
    if (x.kind === 'inv') return `<li><span class="pb-li-n"><b>${esc(x.label)}</b><span class="small">Invoice ${esc(x.id)}, due ${LL.date(x.due)}</span></span><span class="num">${M(x.amount)}</span>${dueChip(x.status === 'paid' ? 'paid' : LL.dueStatus(x.due))}</li>`;
    const s = x.status === 'shortlist' ? `<span class="chip">${ic('star')}Shortlist, not counted</span>` : x.dueAmt > 0 && x.due ? dueChip(LL.dueStatus(x.due)) : dueChip(x.paid >= x.total ? 'paid' : 'none');
    return `<li class="${x.status === 'shortlist' ? 'is-sl' : ''}"><span class="pb-li-n"><b>${esc(x.name)}</b><span class="small">${esc(x.type)}, ${M(x.paid)} paid${x.dueAmt && x.due ? `, ${M(x.dueAmt)} due ${LL.date(x.due, { month: 'short', day: 'numeric' })}` : ''}</span></span><span class="num">${M(x.total)}</span>${s}</li>`;
  }
  function rowsHTML(rows) {
    return rows.map(r => {
      const max = Math.max(r.target, r.committed) || 1, isOpen = open.has(r.id);
      return `<div class="pb-brow${isOpen ? ' is-open' : ''}${hover === r.id ? ' is-hot' : ''}" data-cat="${r.id}" style="--c:${r.color}">
        <div class="pb-brow-main">
          <button class="pb-bexp" aria-expanded="${isOpen}" aria-controls="bgi-${r.id}" data-exp="${r.id}"><span class="pb-swatch"></span>${ic(r.icon)}<span class="pb-bname">${esc(r.name)}</span><span class="pb-bn small">${r.items.length ? `${r.items.length} item${r.items.length > 1 ? 's' : ''}` : 'Nothing yet'}</span>${ic('chev-d', 'ic pb-chev')}</button>
          <div class="pb-bcell pb-btarget" data-l="Target">${editing === r.id ? `<form class="pb-tedit" data-cat="${r.id}"><label class="sr-only" for="te-${r.id}">Target for ${esc(r.name)}</label><span>$</span><input id="te-${r.id}" class="num" inputmode="numeric" value="${r.target}"><button class="pb-icbtn" aria-label="Save target">${ic('check')}</button></form>` : `<button class="pb-tbtn num" data-edit="${r.id}" aria-label="Edit target for ${esc(r.name)}, now ${M(r.target)}">${M(r.target)}${ic('edit')}</button>`}</div>
          <div class="pb-bcell" data-l="Committed"><span class="num">${M(r.committed)}</span></div>
          <div class="pb-bcell" data-l="Paid"><span class="num">${M(r.paid)}</span></div>
          <div class="pb-bcell" data-l="Remaining"><span class="num ${r.remaining < 0 ? 'neg' : ''}">${M(r.remaining)}</span></div>
          <div class="pb-bcell pb-bstate">${stateChip(r)}</div>
          <div class="pb-bprog" aria-hidden="true"><i class="c" style="--w:${Math.min(100, r.committed / max * 100)}%"></i><i class="p" style="--w:${Math.min(100, r.paid / max * 100)}%"></i>${r.committed > r.target ? `<b class="tg" style="--l:${r.target / max * 100}%"></b>` : ''}</div>
        </div>
        <div class="pb-bitems" id="bgi-${r.id}" ${isOpen ? '' : 'hidden'}>${r.items.length ? `<ul>${r.items.map(item).join('')}</ul>` : `<p class="muted small">${ic('info')}Nothing booked here yet. ${r.id === 'rings' || r.id === 'officiant' ? 'This one’s usually yours to handle.' : 'Ask Simone for three vetted options.'}</p>`}${r.id !== 'planner' ? `<a class="link small" href="app-vendors.html">Open vendors ${ic('arrow')}</a>` : `<a class="link small" href="app-payments.html">Open payments ${ic('arrow')}</a>`}</div>
      </div>`;
    }).join('');
  }
  function render() {
    const rows = budgetRows(), committed = sum(rows, r => r.committed), paid = sum(rows, r => r.paid), T = sum(rows, r => r.target);
    $('#bgDonut').innerHTML = donut(rows); center(rows);
    tm($('#bgCommitted'), committed); tm($('#bgPaid'), paid); tm($('#bgLeft'), couple.budget - committed);
    $('#bgLeftL').textContent = couple.budget - committed >= 0 ? 'Not yet committed' : 'Over your budget';
    $('#bgStack').innerHTML = `<i class="p" style="--w:${Math.min(100, paid / couple.budget * 100)}%"></i><i class="c" style="--w:${Math.min(100, (committed - paid) / couple.budget * 100)}%"></i>`;
    $('#bgPaidPct').textContent = Math.round(paid / couple.budget * 100) + '%'; $('#bgComPct').textContent = Math.round(committed / couple.budget * 100) + '%';
    const d = T - couple.budget, tn = $('#bgTargetNote');
    tn.hidden = d === 0;
    if (d) { const big = [...rows].sort((a, b) => b.target - a.target)[0], seedT = sum(LL.seed.budget, x => x.target), isSeed = rows.every(r => (LL.seed.budget.find(x => x.id === r.id) || {}).target === r.target);
      tn.innerHTML = `${ic('alert')}<div><b>Your targets add up to ${M(T)}</b>That’s ${M(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than your ${M(couple.budget)} budget. Edit any target below, or <button class="pb-linkbtn" id="bgBalance" data-cat="${big.id}" data-d="${d}">${d > 0 ? 'take' : 'give'} the ${M(Math.abs(d))} ${d > 0 ? 'from' : 'to'} ${esc(big.name)}</button>${isSeed ? '' : `, or <button class="pb-linkbtn" id="bgReset">reset to the suggested split</button>`}.</div>`; }
    $('#bgRows').innerHTML = rowsHTML(rows);
    $('#bgLegend').innerHTML = rows.map(r => `<li data-cat="${r.id}" class="${hover === r.id ? 'on' : ''}"><span class="pb-gdot" style="--c:${r.color}"></span>${esc(r.name)}<b class="num">${Math.round(r.target / T * 100)}%</b></li>`).join('');
    insights(rows); whatif();
  }
  function setHover(id) { if (hover === id) return; hover = id; const rows = budgetRows(); center(rows); $$('.pb-seg').forEach(s => s.classList.toggle('on', s.dataset.cat === id)); $$('#bgDonut svg').forEach(s => s.classList.toggle('has-on', !!id)); $$('.pb-brow').forEach(r => r.classList.toggle('is-hot', r.dataset.cat === id)); $$('#bgLegend li').forEach(l => l.classList.toggle('on', l.dataset.cat === id)); }
  const dn = $('#bgDonut');
  dn.addEventListener('pointerover', e => { const s = e.target.closest('.pb-seg'); setHover(s ? s.dataset.cat : null); });
  dn.addEventListener('pointerleave', () => setHover(null));
  dn.addEventListener('focusin', e => { const s = e.target.closest('.pb-seg'); if (s) setHover(s.dataset.cat); });
  dn.addEventListener('focusout', () => setHover(null));
  const goRow = id => { open.add(id); render(); const r = $(`.pb-brow[data-cat="${id}"]`); r && r.scrollIntoView({ block: 'center', behavior: RM.matches ? 'auto' : 'smooth' }); setTimeout(() => { const b = r && r.querySelector('.pb-bexp'); b && b.focus({ preventScroll: true }); }, 400); };
  dn.addEventListener('click', e => { const s = e.target.closest('.pb-seg'); if (s) goRow(s.dataset.cat); });
  dn.addEventListener('keydown', e => { const s = e.target.closest('.pb-seg'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goRow(s.dataset.cat); } });
  $('#bgLegend').addEventListener('pointerover', e => { const l = e.target.closest('li'); setHover(l ? l.dataset.cat : null); });
  $('#bgLegend').addEventListener('pointerleave', () => setHover(null));
  $('#bgRows').addEventListener('click', e => {
    const x = e.target.closest('[data-exp]'); if (x) { const id = x.dataset.exp; open.has(id) ? open.delete(id) : open.add(id); const row = x.closest('.pb-brow'), on = open.has(id); row.classList.toggle('is-open', on); x.setAttribute('aria-expanded', on); $('#bgi-' + id).hidden = !on; return; }
    const ed = e.target.closest('[data-edit]'); if (ed) { editing = ed.dataset.edit; render(); const i = $('#te-' + editing); i.focus(); i.select(); }
  });
  $('#bgRows').addEventListener('submit', e => { e.preventDefault(); saveTarget(e.target); });
  $('#bgRows').addEventListener('keydown', e => { if (e.key === 'Escape' && editing) { const id = editing; editing = null; render(); $(`[data-edit="${id}"]`).focus(); } });
  $('#bgRows').addEventListener('focusout', e => { const f = e.target.closest('.pb-tedit'); if (f && !f.contains(e.relatedTarget)) setTimeout(() => { if (editing === f.dataset.cat && document.body.contains(f)) saveTarget(f); }); });
  function saveTarget(f) {
    const id = f.dataset.cat, v = Math.max(0, Math.round(+f.querySelector('input').value.replace(/[^\d.]/g, '') || 0));
    let old = 0; LL.update('budget', B => { const c = B.find(x => x.id === id); old = c.target; c.target = v; c.pct = +(v / couple.budget * 100).toFixed(1); });
    editing = null; render(); const b = $(`[data-edit="${id}"]`); b && b.focus();
    if (v !== old) { const d = v - old; toast(`Target ${d > 0 ? 'raised' : 'lowered'} by ${M(Math.abs(d))}`, 'edit'); live(`Target saved. Targets now total ${M(sum(LL.get('budget'), x => x.target))}`); }
  }
  document.addEventListener('click', e => { const bb = e.target.closest('#bgBalance'); if (bb) { const id = bb.dataset.cat, d = +bb.dataset.d; LL.update('budget', B => { const c = B.find(x => x.id === id); c.target -= d; c.pct = +(c.target / couple.budget * 100).toFixed(1); }); toast('Targets now match your budget', 'check'); live('Targets balanced'); return; } if (e.target.closest('#bgReset')) { LL.update('budget', B => B.forEach(c => { const s = LL.seed.budget.find(x => x.id === c.id); c.target = s.target; c.pct = s.pct; })); render(); toast('Targets reset to the suggested split', 'repeat'); } });
  // what-if
  const sl = $('#bgWhat'), h0 = heads();
  sl.value = h0.projected;
  function whatif() {
    const n = +sl.value, rows = budgetRows(), catR = rows.find(r => r.id === 'catering'), now = heads().projected;
    const catC = cost(n), other = catR.committed - Math.round(cost(now).total), est = catC.total + other, base = sum(rows, r => r.committed) - catR.committed;
    $('#bgWN').textContent = n; sl.setAttribute('aria-valuetext', `${n} guests`);
    sl.style.setProperty('--fp', (n - sl.min) / (sl.max - sl.min) * 100 + '%');
    tm($('#bgWCat'), est); tm($('#bgWTot'), base + est);
    const d = est - catR.target; $('#bgWVs').textContent = `${M(Math.abs(d))} ${d > 0 ? 'over' : 'under'} the ${M(catR.target)} catering target`; $('#bgWVs').className = 'small ' + (d > 0 ? 'neg' : 'pos');
    const td = base + est - couple.budget; $('#bgWTotVs').textContent = td > 0 ? `${M(td)} over your budget` : `${M(-td)} still unassigned`; $('#bgWTotVs').className = 'small ' + (td > 0 ? 'neg' : 'pos');
    $('#bgWPer').textContent = MC(catC.total / Math.max(1, n));
    const mx = Math.max(est, catR.target) * 1.1; $('#bgWBarE').style.setProperty('--w', est / mx * 100 + '%'); $('#bgWBarT').style.setProperty('--l', catR.target / mx * 100 + '%');
    $('#bgWBarE').classList.toggle('over', est > catR.target);
    $('#bgWReset').hidden = n === now; $('#bgWNow').textContent = now;
  }
  sl.addEventListener('input', whatif);
  $('#bgWReset').onclick = () => { sl.value = heads().projected; whatif(); };
  // CSV
  $('#bgCsv').addEventListener('click', () => {
    const rows = budgetRows(), q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const st = r => r.state === 'open' ? 'Not booked yet' : r.state === 'on' ? 'On target' : r.state === 'over' ? `Over by ${-r.remaining}` : `Under by ${r.remaining}`;
    const lines = [['Linen & Lark budget', `${couple.p1} & ${couple.p2}`, `Wedding ${couple.date}`, `Budget ${couple.budget}`, `Exported ${todayISO()}`], [],
      ['Category', 'Target', 'Committed', 'Paid', 'Remaining', 'Status'], ...rows.map(r => [r.name, r.target, r.committed, r.paid, r.remaining, st(r)]),
      ['Total', sum(rows, r => r.target), sum(rows, r => r.committed), sum(rows, r => r.paid), sum(rows, r => r.remaining), ''], [],
      ['Line item', 'Category', 'Stage', 'Contract', 'Total', 'Paid', 'Next due date', 'Next due amount'],
      ...rows.flatMap(r => r.items.map(x => x.kind === 'inv' ? [x.label + ' (' + x.id + ')', r.name, x.status, 'signed', x.amount, x.status === 'paid' ? x.amount : 0, x.status === 'paid' ? '' : x.due, x.status === 'paid' ? 0 : x.amount] : [x.name, r.name, x.status, x.contract, x.total, x.paid, x.due || '', x.dueAmt || 0]))];
    const csv = lines.map(l => l.map(q).join(',')).join('\r\n'), url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `maya-theo-budget-${todayISO()}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Budget exported as CSV', 'download');
  });
  ['vendors', 'invoices', 'guests', 'budget'].forEach(k => LL.on(k, () => { if (k === 'guests') syncCaterer(); if (!editing) render(); }));
  render();
}

/* =====================================================================
   PAYMENTS
   ===================================================================== */
function initPayments() {
  syncCaterer();
  function upcoming() {
    const inv = LL.get('invoices').filter(i => i.status !== 'paid').map(i => ({ key: 'i:' + i.id, kind: 'inv', id: i.id, payee: 'Linen & Lark', what: i.label, amount: i.amount, due: i.due, icon: 'clipboard' }));
    const vs = LL.get('vendors').filter(v => v.dueAmt > 0 && v.due && v.status !== 'shortlist').map(v => ({ key: 'v:' + v.id, kind: 'v', id: v.id, payee: v.name, what: v.paid ? `${v.type} balance` : `${v.type} deposit`, amount: v.dueAmt, due: v.due, icon: vIcon(v), pending: v.contract === 'pending' }));
    return [...inv, ...vs].sort((a, b) => a.due.localeCompare(b.due));
  }
  function render() {
    const up = upcoming(), hist = history(), vs = LL.get('vendors'), inv = LL.get('invoices');
    const paid = sum(hist, h => h.amount);
    const remaining = sum(inv.filter(i => i.status !== 'paid'), i => i.amount) + sum(vs.filter(v => v.status !== 'shortlist'), v => Math.max(0, v.total - v.paid));
    tm($('#pySPaid'), paid); tm($('#pySLeft'), remaining);
    $('#pySBar').style.setProperty('--w', paid / (paid + remaining) * 100 + '%'); $('#pySPct').textContent = Math.round(paid / (paid + remaining) * 100) + '% of everything booked';
    const nx = up[0];
    if (nx) { tm($('#pySNext'), nx.amount); $('#pySNextTo').innerHTML = `${esc(nx.payee)}, ${LL.date(nx.due, { month: 'short', day: 'numeric' })} ${dueChip(LL.dueStatus(nx.due))}`; $('#pySNextBtn').hidden = false; $('#pySNextBtn').dataset.key = nx.key; }
    else { $('#pySNext').textContent = '$0'; $('#pySNextTo').textContent = 'You’re all paid up'; $('#pySNextBtn').hidden = true; }
    // milestone track
    const ms = inv, firstOpen = ms.findIndex(i => i.status !== 'paid'), total = sum(ms, i => i.amount), pd = sum(ms.filter(i => i.status === 'paid'), i => i.amount);
    $('#pyMsSum').innerHTML = `<b class="num">${M(pd)}</b> of <span class="num">${M(total)}</span> paid`;
    $('#pyTrack').style.setProperty('--prog', (firstOpen < 0 ? 100 : ms.length > 1 ? Math.max(0, (firstOpen - .5)) / (ms.length - 1) * 100 : 0) + '%');
    $('#pyTrack').innerHTML = `<div class="pb-rail" aria-hidden="true"><i></i></div><ol>${ms.map((i, k) => { const s = i.status === 'paid' ? 'paid' : LL.dueStatus(i.due), next = k === firstOpen; return `<li class="pb-ms is-${s}${next ? ' is-next' : ''}"><span class="pb-node" aria-hidden="true">${s === 'paid' ? ic('check') : k + 1}</span><div class="pb-ms-b"><span class="pb-ms-l">${esc(i.label)}</span><b class="num">${M(i.amount)}</b><span class="small">${s === 'paid' ? `Paid ${LL.date(i.paidOn || i.due, { month: 'short', day: 'numeric' })}` : `Due ${LL.date(i.due)}`}</span>${s === 'paid' ? `<button class="pb-linkbtn small" data-rc="${i.id}">${ic('receipt')}Receipt</button>` : next ? `<button class="btn sm merlot" data-pay="i:${i.id}">Pay ${M(i.amount)}</button>` : dueChip(s)}</div></li>`; }).join('')}</ol>`;
    // autopay
    const ap = !!(LL.get('settings') || {}).autopay; $('#pyAuto').checked = ap;
    const nInv = ms.find(i => i.status !== 'paid');
    $('#pyAutoState').innerHTML = ap ? (nInv ? `${ic('repeat')}<span>Next autopay: <b class="num">${M(nInv.amount)}</b> on ${LL.date(addDays(nInv.due, -3), { month: 'long', day: 'numeric' })}</span>` : `${ic('check-c')}<span>Nothing left for autopay to charge</span>`) : `${ic('info')}<span>Off. You’ll get a reminder 7 days before each due date.</span>`;
    $('#pyAutoCard').classList.toggle('is-on', ap);
    // upcoming list
    $('#pyUpN').textContent = up.length;
    $('#pyUp').innerHTML = up.length ? up.map(p => { const s = LL.dueStatus(p.due), d = new Date(p.due + 'T12:00:00'); return `<li class="pb-pay-row is-${s}"><span class="pb-date" aria-hidden="true"><small>${d.toLocaleDateString('en-US', { month: 'short' })}</small><b>${d.getDate()}</b><small>${d.getFullYear()}</small></span>
        <div class="pb-pr-main"><b>${esc(p.payee)}</b><span class="small">${esc(p.what)}${p.pending ? ', contract not signed yet' : ''}</span></div>
        <div class="pb-pr-amt"><b class="num">${M(p.amount)}</b><span class="small">${dueLine(p.due)}</span></div>
        <div class="pb-pr-st">${dueChip(s)}</div>
        <button class="btn sm ${s === 'overdue' || s === 'soon' ? 'merlot' : 'ghost'}" data-pay="${p.key}" aria-label="Pay ${M(p.amount)} to ${esc(p.payee)}">Pay</button></li>`; }).join('')
      : `<li class="empty">${ic('check-c')}<b>Nothing to pay right now</b><p>New deposits show up here as soon as you sign.</p></li>`;
    // history
    $('#pyHist').innerHTML = hist.length ? hist.map(h => `<li><span class="pb-hic">${ic('check')}</span><div class="pb-pr-main"><b>${esc(h.payee)}</b><span class="small">${esc(h.what)}</span></div><span class="small pb-hm">${esc(h.method)}</span><span class="small pb-hd">${LL.date(h.date)}</span><b class="num pb-ha">${M(h.amount)}</b><button class="pb-icbtn" data-rc="${esc(h.id)}" aria-label="Receipt for ${M(h.amount)} to ${esc(h.payee)}">${ic('receipt')}</button></li>`).join('') : `<li class="empty">No payments yet.</li>`;
  }
  function pay(key) {
    const p = upcoming().find(x => x.key === key); if (!p) return;
    PAY.open({ title: p.kind === 'inv' ? 'Pay your planner' : p.what.includes('deposit') ? 'Pay deposit' : 'Make a payment', sub: p.what, payee: p.payee, icon: p.icon, amount: p.amount, split: true,
      when: `Due ${dueLine(p.due)}`, lines: a => [[p.what + (a < p.amount ? ' (first half)' : ''), a]],
      onPaid: ({ amount, method }) => p.kind === 'inv' ? payInvoice(p.id, amount, method) : payVendor(p.id, amount, method), after: render });
  }
  $('#pyPage').addEventListener('click', e => {
    const p = e.target.closest('[data-pay]'); if (p) { pay(p.dataset.pay); return; }
    const r = e.target.closest('[data-rc]'); if (r) { const h = history().find(x => x.id === r.dataset.rc); if (h) RECEIPT.open(h); }
  });
  $('#pySNextBtn').addEventListener('click', e => pay(e.currentTarget.dataset.key));
  $('#pyAuto').addEventListener('change', e => { LL.update('settings', s => { s = s || {}; s.autopay = e.target.checked; return s; }); render(); toast(e.target.checked ? 'Autopay is on for planner payments' : 'Autopay is off', e.target.checked ? 'repeat' : 'info'); });
  ['vendors', 'invoices', 'settings'].forEach(k => LL.on(k, render));
  render();
}

const INIT = { 'app-vendors': initVendors, 'app-guests': initGuests, 'app-catering': initCatering, 'app-budget': initBudget, 'app-payments': initPayments };
if (INIT[page]) INIT[page]();
window.PB = { heads, cost, syncCaterer, budgetRows };
})();
