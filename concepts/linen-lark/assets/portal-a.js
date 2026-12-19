/* Linen & Lark — client portal A: login, overview, checklist, calendar, timeline, messages, documents.
   Built for the Flowstate13 concept. Reads and writes everything through LL so pages stay in sync. */
(() => {
const { $, $$, ic, toast } = UI;
const page = document.body.dataset.page;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dOf = s => new Date(s + 'T12:00:00');
const todayIso = () => isoOf(LL.today());
const couple = LL.get('couple');
const wed = dOf(couple.date);
const OWNER = { couple: 'You', planner: 'Simone', both: 'Both' };
const OWNER_IC = { couple: 'heart', planner: 'clipboard', both: 'users' };
const CAT = { basics: 'Basics', venue: 'Venue', vendors: 'Vendors', guests: 'Guests', design: 'Design', attire: 'Attire', logistics: 'Logistics', ceremony: 'Ceremony' };
const monthsOut = () => { const n = LL.today(); return Math.max(0, (wed.getFullYear() * 12 + wed.getMonth()) - (n.getFullYear() * 12 + n.getMonth())); };
const monthDate = m => new Date(wed.getFullYear(), wed.getMonth() - m, 1);
const monthName = (m, o = { month: 'long', year: 'numeric' }) => monthDate(m).toLocaleDateString('en-US', o);
const initials = n => n.replace(/&|\./g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

// number tween
function tween(el, to, fmt = n => Math.round(n).toLocaleString('en-US'), dur = 1000) {
  if (!el) return;
  const from = +el.dataset.v || 0; el.dataset.v = to;
  if (RM || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// payments due: planner invoices + vendor balances
function payments() {
  const inv = LL.get('invoices').map(i => ({ id: i.id, kind: 'invoice', label: i.label, payee: 'Linen & Lark', amount: i.amount, due: i.due, paid: i.status === 'paid' }));
  const ven = LL.get('vendors').filter(v => v.dueAmt > 0 && v.due).map(v => ({ id: v.id, kind: 'vendor', label: v.paid ? 'Final balance' : 'Deposit', payee: v.name, amount: v.dueAmt, due: v.due, paid: false }));
  return [...inv, ...ven].sort((a, b) => a.due.localeCompare(b.due));
}
const STATUS = { paid: ['ok', 'check-c', 'Paid'], overdue: ['err', 'alert', 'Overdue'], soon: ['warn', 'clock', 'Due soon'], upcoming: ['lark', 'cal', 'Upcoming'], none: ['', 'info', 'No date'] };
const statusChip = s => { const [c, i, t] = STATUS[s] || STATUS.none; return `<span class="chip ${c}">${ic(i)}${t}</span>`; };
const ckBox = (checked, label) => `<span class="ckb"><input type="checkbox" ${checked ? 'checked' : ''} aria-label="${esc(label)}"><span class="ckb-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5.5 12.5 4 4L18.5 7.5"/></svg></span></span>`;

/* ───────────────────────── LOGIN ───────────────────────── */
function initLogin() {
  const form = $('#loginForm'), email = $('#lgEmail'), pw = $('#lgPw'), btn = $('#lgSubmit');
  let magic = false;
  const setErr = (el, msg) => { const e = $('#' + el.getAttribute('aria-describedby')); e.textContent = msg; el.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
  $('#fillDemo').onclick = () => {
    email.value = 'maya@example.com'; pw.value = 'october16'; setErr(email, ''); setErr(pw, '');
    [email, pw].forEach(x => { x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); });
    btn.focus();
  };
  $('#pwEye').onclick = e => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); };
  $('#forgot').onclick = e => { e.preventDefault(); setMagic(true); toast('Use a magic link to get back in', 'spark'); };
  const setMagic = on => {
    magic = on; $('#pwField').hidden = on; $('#rememberRow').hidden = on;
    $('#magicToggle').setAttribute('aria-pressed', on);
    $('#magicToggle span').textContent = on ? 'Use a password instead' : 'Use a magic link instead';
    $('.lg-label', btn).textContent = on ? 'Email me a sign-in link' : 'Sign in';
    form.classList.toggle('is-magic', on); email.focus();
  };
  $('#magicToggle').onclick = () => setMagic(!magic);
  $('#sentBack').onclick = () => { $('#lgSent').hidden = true; form.hidden = false; $('.lg-demo').hidden = false; setMagic(false); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    const ev = email.value.trim();
    if (!ev) { setErr(email, 'Add the email you used with Linen & Lark.'); ok = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ev)) { setErr(email, 'That email looks incomplete. Check for a typo.'); ok = false; }
    else setErr(email, '');
    if (!magic) { if (!pw.value) { setErr(pw, 'Enter your password. In this demo, anything works.'); ok = false; } else setErr(pw, ''); }
    if (!ok) { form.querySelector('[aria-invalid=true]')?.focus(); return; }
    btn.classList.add('loading'); btn.disabled = true;
    $('.lg-label', btn).textContent = magic ? 'Sending link' : 'Signing you in';
    setTimeout(() => {
      if (magic) { btn.classList.remove('loading'); btn.disabled = false; $('#sentTo').textContent = ev; form.hidden = true; $('.lg-demo').hidden = true; $('#lgSent').hidden = false; $('#lgSent .btn').focus(); }
      else location.href = 'app.html';
    }, magic ? 900 : 1100);
  });
}

/* ───────────────────────── OVERVIEW ───────────────────────── */
function initOverview() {
  const h = new Date().getHours();
  const greet = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const days = LL.daysUntil(couple.date);
  const h1 = $('.topbar h1'); if (h1) h1.textContent = `${greet}, ${couple.short}`;
  const sub = $('.topbar .sub'); if (sub) sub.textContent = days > 0 ? `${days} days to go until ${couple.venue}` : `Your day at ${couple.venue}`;
  $('#heroDate').textContent = LL.date(couple.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  $('#heroWhere').textContent = `${couple.venue}, ${couple.city.replace(', TX', '')}`;
  $('#hsCer').textContent = couple.ceremony;
  tween($('#heroDays'), Math.max(0, days), undefined, 1400);
  tween($('#hsWeeks'), Math.max(0, Math.floor(days / 7)));

  const renderProgress = () => {
    const t = LL.get('tasks'), d = t.filter(x => x.done).length, p = t.length ? Math.round(d / t.length * 100) : 0;
    $('#ringFg').style.strokeDasharray = `${p} 100`;
    tween($('#ringPct'), p, n => Math.round(n) + '%');
    $('#ringCap').textContent = `${d} of ${t.length} tasks done`;
  };
  const renderTasks = () => {
    const mo = monthsOut();
    const t = LL.get('tasks').filter(x => !x.done && x.owner !== 'planner').sort((a, b) => b.month - a.month).slice(0, 3);
    const ul = $('#nextTasks');
    if (!t.length) { ul.innerHTML = `<li class="empty-s">${ic('check-c')}<span><b>You’re all caught up</b>Nothing open on your side. Enjoy it.</span></li>`; $('#nextFoot').textContent = ''; return; }
    ul.innerHTML = t.map(x => {
      const late = x.month > mo, now = x.month === mo;
      return `<li class="nt" data-id="${x.id}"><label>${ckBox(false, 'Mark done: ' + x.title)}<span class="nt-t"><span class="strike">${esc(x.title)}</span></span></label>
      <span class="nt-m ${late ? 'late' : now ? 'now' : ''}">${late ? ic('alert') + 'Overdue' : now ? 'This month' : 'By ' + monthName(x.month, { month: 'short' })}</span></li>`;
    }).join('');
    const open = LL.get('tasks').filter(x => !x.done && x.month === mo).length;
    $('#nextFoot').innerHTML = open ? `${open} open task${open > 1 ? 's' : ''} in ${monthName(mo, { month: 'long' })}, shared with Simone.` : 'This month is clear.';
  };
  $('#nextTasks').addEventListener('change', e => {
    const li = e.target.closest('.nt'); if (!li) return;
    li.classList.add('done');
    LL.update('tasks', ts => { const t = ts.find(x => x.id === li.dataset.id); if (t) t.done = true; });
    toast('Nice. One less thing.');
    setTimeout(() => { li.classList.add('out'); setTimeout(renderTasks, 380); }, 650);
  });

  const renderPay = () => {
    const p = payments().find(x => !x.paid), el = $('#nextPay');
    if (!p) { el.innerHTML = `<div class="empty-s">${ic('check-c')}<span><b>Everything is paid</b>Nothing due right now.</span></div>`; return; }
    const s = LL.dueStatus(p.due), d = LL.daysUntil(p.due);
    el.innerHTML = `<p class="pay-amt num"><span>$</span><b id="payAmt">0</b></p>
      <p class="pay-to"><b>${esc(p.payee)}</b><span>${esc(p.label)}</span></p>
      <div class="pay-row">${statusChip(s)}<span class="small">${d < 0 ? `${-d} days late` : d === 0 ? 'Due today' : `Due ${LL.date(p.due, { month: 'short', day: 'numeric' })}, in ${d} days`}</span></div>
      <a class="btn sm pay-btn" href="app-payments.html">${s === 'upcoming' ? 'See payment plan' : 'Review and pay'}${ic('arrow', 'ic go')}</a>`;
    tween($('#payAmt'), p.amount);
  };

  const renderBudget = () => {
    const v = LL.get('vendors'), inv = LL.get('invoices');
    const fee = inv.reduce((n, i) => n + i.amount, 0);
    // same definition as the Budget page: booked vendors + open proposals + the planning fee
    const booked = v.filter(x => x.status === 'booked').reduce((n, x) => n + x.total, 0) + fee;
    const paid = v.reduce((n, x) => n + (x.paid || 0), 0) + inv.filter(i => i.status === 'paid').reduce((n, i) => n + i.amount, 0);
    const pending = v.filter(x => x.status === 'proposal').reduce((n, x) => n + x.total, 0);
    const committed = booked + pending;
    const B = couple.budget, pc = n => Math.min(100, n / B * 100);
    const left = B - committed;
    $('#budgetSnap').innerHTML = `<p class="bs-big"><b class="num" id="bsCom">$0</b><span>committed of ${LL.money(B)}</span></p>
      <div class="bs-bar" role="img" aria-label="${LL.money(paid)} paid, ${LL.money(booked - paid)} booked and unpaid, ${LL.money(pending)} in open proposals">
        <i class="p" style="width:${pc(paid)}%"></i><i class="c" style="width:${pc(booked - paid)}%"></i><i class="o" style="width:${pc(pending)}%"></i></div>
      <ul class="bs-key"><li><i class="p"></i>Paid <b>${LL.money(paid)}</b></li><li><i class="c"></i>Booked <b>${LL.money(booked - paid)}</b></li><li><i class="o"></i>Proposals <b>${LL.money(pending)}</b></li></ul>
      <p class="bs-left ${left < 0 ? 'neg' : ''}">${left >= 0 ? `${LL.money(left)} not yet committed` : `${LL.money(-left)} over budget`}</p>`;
    tween($('#bsCom'), committed, n => LL.money(Math.round(n)));
  };

  const renderRsvp = () => {
    const g = LL.get('guests'), y = g.filter(x => x.rsvp === 'yes').length, p = g.filter(x => x.rsvp === 'pending').length, n = g.filter(x => x.rsvp === 'no').length;
    const head = LL.confirmedGuests(), tgt = couple.guestsTarget, tot = g.length || 1;
    const C = 2 * Math.PI * 34, seg = (k, off, cls) => `<circle r="34" cx="44" cy="44" class="${cls}" stroke-dasharray="${k / tot * C} ${C}" stroke-dashoffset="${-off / tot * C}"/>`;
    $('#rsvpSnap').innerHTML = `<div class="rs">
      <svg class="rs-donut" viewBox="0 0 88 88" role="img" aria-label="${y} yes, ${p} pending, ${n} declined"><circle r="34" cx="44" cy="44" class="bgc"/>${seg(y, 0, 'y')}${seg(p, y, 'p')}${seg(n, y + p, 'n')}</svg>
      <div class="rs-c"><b class="num" id="rsHead">0</b><span>confirmed</span></div>
      <ul class="rs-key"><li><i class="y"></i>Yes<b>${y}</b></li><li><i class="p"></i>Waiting<b>${p}</b></li><li><i class="n"></i>Declined<b>${n}</b></li></ul></div>
      <p class="small rs-foot">${head} of your ${tgt} seats confirmed so far, plus-ones included.</p>`;
    tween($('#rsHead'), head);
  };

  const TYPE_IC = { meeting: 'chat', tasting: 'plate', walkthrough: 'venue', fitting: 'dress', payment: 'card', milestone: 'star' };
  const renderEvents = () => {
    const t = todayIso(), ev = LL.get('events').filter(e => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
    $('#upEvents').innerHTML = ev.length ? ev.map(e => {
      const d = dOf(e.date), dd = LL.daysUntil(e.date);
      return `<li class="ev t-${e.type}"><span class="ev-d"><small>${d.toLocaleDateString('en-US', { month: 'short' })}</small><b>${d.getDate()}</b></span>
      <span class="ev-b"><b>${esc(e.title)}</b><small>${ic(TYPE_IC[e.type] || 'cal')}${esc(e.time)}${e.where ? ', ' + esc(e.where) : ''}</small></span>
      <span class="ev-in">${dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : `in ${dd} days`}</span></li>`;
    }).join('') : `<li class="empty-s">${ic('cal')}<span><b>Nothing scheduled</b><a href="app-calendar.html">Add an appointment</a></span></li>`;
  };

  const renderFocus = () => {
    const mo = monthsOut(), open = LL.get('tasks').filter(x => !x.done && x.month === mo);
    $('#focusMonth').textContent = `${monthName(mo, { month: 'long' })} focus`;
    const copy = {
      10: 'This month is about locking in the last big vendors. Once catering and florals are signed, most of your budget is spoken for and the rest of the year gets much lighter. Bring your questions to the January 8 tasting.',
      9: 'Guests start planning around you now. A room block and a simple website will save you dozens of texts later.'
    };
    $('#focusText').textContent = copy[mo] || 'One steady month at a time. Here is what matters most right now, and I am watching everything else.';
    $('#focusChips').innerHTML = open.length ? open.map(x => `<li>${ic(OWNER_IC[x.owner])}${esc(x.title)}</li>`).join('') : `<li>${ic('check-c')}Everything for this month is done</li>`;
  };

  const renderTeam = () => {
    const v = LL.get('vendors').filter(x => x.status !== 'shortlist');
    const order = { booked: 0, proposal: 1 };
    v.sort((a, b) => order[a.status] - order[b.status]);
    $('#teamCount').textContent = `${v.filter(x => x.status === 'booked').length} booked, ${v.filter(x => x.status === 'proposal').length} in proposal`;
    $('#team').innerHTML = v.map((x, i) => `<li class="tm ${x.status}" style="--i:${i}"><a href="app-vendors.html" title="${esc(x.name)}">
      <span class="tm-av c${i % 5}">${initials(x.name)}<i class="tm-dot" aria-hidden="true"></i></span>
      <span class="tm-t"><b>${esc(x.type)}</b><small>${esc(x.name)}</small></span>
      <span class="tm-s">${x.status === 'booked' ? (x.contract === 'signed' ? 'Booked' : 'Booking') : 'Proposal'}</span></a></li>`).join('');
  };

  const renderMsg = () => {
    const m = LL.get('messages'), last = [...m].reverse().find(x => x.role === 'planner');
    const unread = Math.max(0, m.filter(x => x.role === 'planner').length - (+localStorage.getItem('ll:readMsgs') || 0));
    if (!last) { $('#lastMsg').innerHTML = `<div class="empty-s">${ic('chat')}<span><b>No messages yet</b><a href="app-messages.html">Say hello</a></span></div>`; return; }
    const img = /Jess/.test(last.from) ? 'coordinator' : /Arjun/.test(last.from) ? 'planner2' : 'founder';
    const when = new Date(last.t);
    $('#lastMsg').innerHTML = `<a class="lm" href="app-messages.html"><img src="img/${img}-400.webp" alt="" width="44" height="44" loading="lazy">
      <span class="lm-b"><span class="lm-h"><b>${esc(last.from)}</b><small>${when.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small>${unread ? `<span class="chip merlot lm-new">${unread} new</span>` : ''}</span>
      <span class="lm-t">${esc(last.text)}</span></span></a>
      <a class="btn ghost sm lm-reply" href="app-messages.html">${ic('chat')}Reply</a>`;
  };

  renderProgress(); renderTasks(); renderPay(); renderBudget(); renderRsvp(); renderEvents(); renderFocus(); renderTeam(); renderMsg();
  LL.on('tasks', () => { renderProgress(); renderFocus(); });
  LL.on('vendors', () => { renderPay(); renderBudget(); renderTeam(); });
  LL.on('invoices', () => { renderPay(); renderBudget(); });
  LL.on('guests', renderRsvp); LL.on('events', renderEvents); LL.on('messages', renderMsg);
}

/* ───────────────────────── CHECKLIST ───────────────────────── */
function initChecklist() {
  let filter = 'all';
  const wrap = $('#ckGroups');
  const pass = t => filter === 'all' || (filter === 'you' && t.owner !== 'planner') || (filter === 'planner' && t.owner !== 'couple') || (filter === 'open' && !t.done) || (filter === 'done' && t.done);
  const label = m => m === 0 ? 'Wedding month' : m === 1 ? '1 month out' : `${m} months out`;
  const render = (focusId) => {
    const tasks = LL.get('tasks'), mo = monthsOut();
    const done = tasks.filter(t => t.done).length, pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    tween($('#ckPct'), pct, n => Math.round(n) + '%');
    $('#ckOf').textContent = `${done} of ${tasks.length} done`;
    $('#ckBar').style.width = pct + '%';
    const mine = tasks.filter(t => t.owner !== 'planner'), late = tasks.filter(t => !t.done && t.month > mo).length;
    $('#ckMini').innerHTML = `<li>${ic('heart')}<b>${mine.filter(t => !t.done).length}</b> open for you</li><li>${ic('clipboard')}<b>${tasks.filter(t => t.owner === 'planner' && !t.done).length}</b> with Simone</li>` +
      (late ? `<li class="late">${ic('alert')}<b>${late}</b> overdue</li>` : `<li class="ok">${ic('check-c')}Nothing overdue</li>`);
    let html = '';
    for (let m = 12; m >= 0; m--) {
      const all = tasks.filter(t => t.month === m), shown = all.filter(pass);
      const gd = all.filter(t => t.done).length, gp = all.length ? Math.round(gd / all.length * 100) : 0;
      const state = m > mo ? 'past' : m === mo ? 'now' : 'future';
      const complete = all.length && gd === all.length;
      html += `<section class="ckg ${state} ${complete ? 'complete' : ''}" data-m="${m}" ${m === mo ? 'id="here"' : ''} aria-labelledby="ckh${m}">
        <span class="ckg-dot" aria-hidden="true">${complete ? ic('check') : m === mo ? '<i></i>' : ''}</span>
        <header class="ckg-h"><div><h2 id="ckh${m}">${label(m)}</h2><p class="small">${m === 0 ? monthName(0) + ', the week of' : monthName(m)}</p></div>
          ${m === mo ? `<span class="chip merlot here">${ic('pin')}You are here</span>` : ''}
          <div class="ckg-prog"><span class="small num">${gd} of ${all.length}</span><span class="bar"><i style="width:${gp}%"></i></span></div></header>
        <ul class="ckl">${shown.map(t => row(t, mo)).join('') || `<li class="ck-empty">${all.length ? 'No tasks match this filter.' : 'Nothing planned this month yet.'}</li>`}</ul>
        <form class="ck-add" data-m="${m}" novalidate>
          <button type="button" class="ck-add-open">${ic('plus')}Add a task</button>
          <div class="ck-add-f" hidden>
            <label class="sr-only" for="add${m}">New task for ${label(m)}</label><input class="input" id="add${m}" maxlength="90" placeholder="What needs doing?">
            <label class="sr-only" for="own${m}">Owner</label><select class="input" id="own${m}"><option value="couple">You</option><option value="planner">Simone</option><option value="both">Both</option></select>
            <button class="btn sm lark" type="submit">Add</button><button type="button" class="btn ghost sm ck-add-x">Cancel</button>
          </div>
        </form></section>`;
    }
    wrap.innerHTML = html;
    if (focusId) $(`[data-id="${focusId}"] input`, wrap)?.focus();
    railFallback();
  };
  const row = (t, mo) => {
    const late = !t.done && t.month > mo;
    return `<li class="ckt ${t.done ? 'done' : ''} ${late ? 'late' : ''}" data-id="${t.id}">
      <label class="ckt-l">${ckBox(t.done, t.title)}<span class="ckt-t"><span class="strike">${esc(t.title)}</span></span></label>
      <span class="ckt-meta">${late ? `<span class="chip err">${ic('alert')}Overdue</span>` : ''}<span class="chip own-${t.owner}">${ic(OWNER_IC[t.owner])}${OWNER[t.owner]}</span><span class="chip cat">${CAT[t.cat] || 'General'}</span></span>
      <span class="ckt-menu"><button type="button" class="icon-btn sm" aria-label="Options for ${esc(t.title)}" popovertarget="pm-${t.id}">${ic('dots')}</button>
        <span class="pmenu" popover id="pm-${t.id}"><button type="button" data-act="edit">${ic('edit')}Edit</button><button type="button" data-act="del" class="danger">${ic('trash')}Delete</button></span></span></li>`;
  };
  wrap.addEventListener('change', e => {
    const li = e.target.closest('.ckt'); if (!li || e.target.type !== 'checkbox') return;
    const on = e.target.checked;
    li.classList.toggle('done', on);
    if (on) li.classList.add('pop');
    LL.update('tasks', ts => { const t = ts.find(x => x.id === li.dataset.id); if (t) t.done = on; });
    setTimeout(() => render(li.dataset.id), 520);
    if (on) toast('Done. Simone can see it too.');
  });
  wrap.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const sec = b.closest('.ckg'), form = b.closest('.ck-add');
    if (b.classList.contains('ck-add-open')) { b.hidden = true; $('.ck-add-f', form).hidden = false; $('input', form).focus(); return; }
    if (b.classList.contains('ck-add-x')) { $('.ck-add-f', form).hidden = true; $('.ck-add-open', form).hidden = false; $('.ck-add-open', form).focus(); return; }
    const act = b.dataset.act; if (!act) return;
    const li = b.closest('.ckt'), id = li.dataset.id;
    b.closest('[popover]')?.hidePopover?.();
    if (act === 'del') {
      const t = LL.get('tasks').find(x => x.id === id);
      li.classList.add('out');
      setTimeout(() => { LL.update('tasks', ts => ts.filter(x => x.id !== id)); render(); toast(`Deleted “${t.title.slice(0, 32)}${t.title.length > 32 ? '…' : ''}”`, 'trash'); }, 300);
    }
    if (act === 'edit') openEdit(id);
  });
  wrap.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, m = +f.dataset.m, inp = $('input', f), title = inp.value.trim();
    if (!title) { inp.focus(); inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 500); return; }
    const id = uid('t');
    LL.update('tasks', ts => { ts.push({ id, title, month: m, owner: $('select', f).value, done: false, cat: 'basics' }); });
    if (filter === 'done') setFilter('all');
    render();
    const nf = $(`.ck-add[data-m="${m}"]`); $('.ck-add-open', nf).hidden = true; $('.ck-add-f', nf).hidden = false; $('input', nf).focus();
    $(`[data-id="${id}"]`)?.classList.add('fresh');
    toast('Task added');
  });
  // edit dialog
  const dlg = $('#taskDlg'); let editing = null;
  $('#tfCat').innerHTML = Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('#tfMonth').innerHTML = Array.from({ length: 13 }, (_, i) => 12 - i).map(m => `<option value="${m}">${label(m)} (${monthName(m, { month: 'short', year: 'numeric' })})</option>`).join('');
  function openEdit(id) {
    const t = LL.get('tasks').find(x => x.id === id); if (!t) return; editing = id;
    $('#tfTitle').value = t.title; $('#tfCat').value = t.cat in CAT ? t.cat : 'basics'; $('#tfMonth').value = t.month;
    $(`input[name=tfOwner][value=${t.owner}]`).checked = true; dlg.showModal(); $('#tfTitle').focus();
  }
  $('#taskForm').addEventListener('submit', e => {
    e.preventDefault(); const title = $('#tfTitle').value.trim(); if (!title) { $('#tfTitle').focus(); return; }
    LL.update('tasks', ts => { const t = ts.find(x => x.id === editing); if (t) Object.assign(t, { title, cat: $('#tfCat').value, month: +$('#tfMonth').value, owner: $('input[name=tfOwner]:checked').value }); });
    dlg.close(); render(editing); toast('Task updated');
  });
  // filter
  const setFilter = f => { filter = f; $$('#ckFilter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); };
  $('#ckFilter').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setFilter(b.dataset.f); render(); });
  $('#jumpHere').addEventListener('click', e => { e.preventDefault(); $('#here')?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); });
  // rail: CSS scroll-driven where supported, JS otherwise
  const fill = $('#ckRailFill'), cw = $('#ckWrap');
  const sd = CSS.supports('animation-timeline: view()') && !RM;
  function railFallback() {
    if (sd) return;
    const r = cw.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight * .55 - r.top) / r.height));
    fill.style.transform = `scaleY(${p})`;
  }
  if (!sd) { addEventListener('scroll', railFallback, { passive: true }); addEventListener('resize', railFallback); }
  else cw.classList.add('sd');
  render();
}

/* ───────────────────────── CALENDAR ───────────────────────── */
const TYPES = { meeting: ['Meeting', 'chat'], tasting: ['Tasting', 'plate'], walkthrough: ['Walkthrough', 'venue'], fitting: ['Fitting', 'dress'], payment: ['Payment', 'card'], milestone: ['Milestone', 'star'] };
function calEvents() {
  const ev = LL.get('events').map(e => ({ ...e, src: 'll' }));
  const payDays = new Set(ev.filter(e => e.type === 'payment').map(e => e.date));
  payments().filter(p => !p.paid).forEach(p => {
    if (payDays.has(p.due)) return;
    ev.push({ id: 'pay-' + p.id, date: p.due, time: 'All day', title: `${p.kind === 'invoice' ? p.label : p.payee + ' ' + p.label.toLowerCase()} due`, type: 'payment', where: LL.money(p.amount) + (p.kind === 'invoice' ? ' to Linen & Lark' : ''), src: 'pay', amount: p.amount });
  });
  const tv = t => { if (!t || /all/i.test(t)) return -1; const m = t.match(/(\d+):(\d+)\s*(am|pm)/i); if (!m) return 0; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2]; };
  return ev.sort((a, b) => a.date.localeCompare(b.date) || tv(a.time) - tv(b.time));
}
const to12 = v => { if (!v) return 'All day'; let [h, m] = v.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${pad(m)} ${ap}`; };
const to24 = t => { const m = (t || '').match(/(\d+):(\d+)\s*(am|pm)/i); if (!m) return ''; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return `${pad(h)}:${m[2]}`; };

function initCalendar() {
  const small = matchMedia('(max-width: 700px)');
  let sel = todayIso(), view = small.matches ? 'agenda' : 'month';
  let cur = new Date(LL.today().getFullYear(), LL.today().getMonth(), 1);
  const body = $('#calBody');
  $('#calLegend').innerHTML = Object.entries(TYPES).map(([k, [n, i]]) => `<li class="lg-${k}"><i></i>${n}</li>`).join('') + `<li class="lg-wed">${ic('rings')}Wedding day</li>`;
  const pill = e => `<button type="button" class="pill t-${e.type}" data-ev="${e.id}" tabindex="-1"><span>${e.time && !/all/i.test(e.time) ? `<small>${e.time.replace(':00', '').replace(' ', '')}</small>` : ''}${esc(e.title)}</span></button>`;
  const agendaItem = e => {
    const d = dOf(e.date), wedDay = e.date === couple.date;
    return `<li><button type="button" class="ag t-${e.type} ${wedDay ? 'wed' : ''}" data-ev="${e.id}"><span class="ag-ic">${ic(TYPES[e.type]?.[1] || 'cal')}</span>
      <span class="ag-b"><b>${esc(e.title)}</b><small>${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, ${esc(e.time)}${e.where ? `<br>${esc(e.where)}` : ''}</small></span>${ic('chev')}</button></li>`;
  };
  function render(focus) {
    const ev = calEvents(), byDay = {};
    ev.forEach(e => (byDay[e.date] = byDay[e.date] || []).push(e));
    $$('#calView button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
    body.className = 'cal-' + view;
    $('#calKbd').hidden = view !== 'month';
    $('.cal-nav').hidden = view === 'agenda';
    if (view === 'month') {
      $('#calTitle').textContent = cur.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const start = new Date(cur); start.setDate(1 - cur.getDay());
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        if (i === 35 && d.getMonth() !== cur.getMonth()) break;
        const s = isoOf(d), list = byDay[s] || [], out = d.getMonth() !== cur.getMonth(), wd = s === couple.date;
        const label = `${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${list.length ? `, ${list.length} event${list.length > 1 ? 's' : ''}` : ''}${wd ? ', your wedding day' : ''}`;
        cells += `<div class="cd ${out ? 'out' : ''} ${s === todayIso() ? 'today' : ''} ${s === sel ? 'sel' : ''} ${wd ? 'wed' : ''}" role="gridcell" aria-selected="${s === sel}">
          <button type="button" class="cd-n" data-d="${s}" tabindex="${s === sel ? 0 : -1}" aria-label="${label}">${d.getDate()}</button>
          ${wd ? `<span class="cd-wed">${ic('rings')}<b>Wedding day</b></span>` : ''}
          <div class="cd-ev">${list.filter(e => !(wd && e.type === 'milestone' && /wedding day/i.test(e.title))).slice(0, 2).map(pill).join('')}${list.length > 2 ? `<button type="button" class="more" data-d="${s}" tabindex="-1">+${list.length - 2} more</button>` : ''}</div>
          <span class="cd-dots" aria-hidden="true">${list.slice(0, 3).map(e => `<i class="t-${e.type}"></i>`).join('')}</span></div>`;
      }
      body.innerHTML = `<div class="cal-grid" role="grid" aria-labelledby="calTitle"><div class="cal-wk" role="row">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<span role="columnheader">${w}</span>`).join('')}</div><div class="cal-cells" role="row">${cells}</div></div>`;
      if (focus) $(`.cd-n[data-d="${sel}"]`, body)?.focus();
    } else if (view === 'week') {
      const sd = dOf(sel); const ws = new Date(sd); ws.setDate(sd.getDate() - sd.getDay());
      const we = new Date(ws); we.setDate(ws.getDate() + 6);
      $('#calTitle').textContent = `${ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${we.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      let rows = '';
      for (let i = 0; i < 7; i++) {
        const d = new Date(ws); d.setDate(ws.getDate() + i); const s = isoOf(d), list = byDay[s] || [];
        rows += `<div class="wk-row ${s === todayIso() ? 'today' : ''} ${s === sel ? 'sel' : ''} ${s === couple.date ? 'wed' : ''}"><button type="button" class="wk-d" data-d="${s}"><small>${d.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${d.getDate()}</b></button>
          <div class="wk-ev">${list.length ? list.map(pill).join('') : '<span class="wk-none">Free</span>'}</div></div>`;
      }
      body.innerHTML = `<div class="wk">${rows}</div>`;
    } else {
      const t = todayIso(), up = ev.filter(e => e.date >= t);
      $('#calTitle').textContent = 'Everything ahead';
      let html = '', lastM = '';
      up.forEach(e => { const m = e.date.slice(0, 7); if (m !== lastM) { if (lastM) html += '</ul>'; html += `<h3 class="ag-m">${dOf(e.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3><ul class="ag-list">`; lastM = m; } html += agendaItem(e); });
      body.innerHTML = up.length ? html + '</ul>' : `<div class="empty">${ic('cal')}<p>Nothing ahead yet. Add your first appointment.</p></div>`;
    }
    renderSide(byDay, ev);
  }
  function renderSide(byDay, ev) {
    const d = dOf(sel), list = byDay[sel] || [], dd = LL.daysUntil(sel);
    $('#dayBadge').innerHTML = `<small>${d.toLocaleDateString('en-US', { month: 'short' })}</small><b>${d.getDate()}</b>`;
    $('#dayBadge').classList.toggle('wed', sel === couple.date);
    $('#dayTitle').textContent = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    $('#daySub').textContent = sel === couple.date ? 'Your wedding day' : dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : dd > 0 ? `In ${dd} days` : `${-dd} days ago`;
    $('#dayList').innerHTML = list.length ? list.map(agendaItem).join('') : `<li class="ag-empty">${ic('cal-check')}<span>Nothing on this day.</span><button type="button" class="btn ghost sm" data-add="${sel}">${ic('plus')}Add here</button></li>`;
    const t = todayIso();
    $('#soonList').innerHTML = ev.filter(e => e.date >= t && e.date !== sel).slice(0, 5).map(agendaItem).join('') || '<li class="ag-empty"><span>Nothing else ahead.</span></li>';
  }
  const select = (s, focus = true) => {
    sel = s; const d = dOf(s);
    if (d.getMonth() !== cur.getMonth() || d.getFullYear() !== cur.getFullYear()) cur = new Date(d.getFullYear(), d.getMonth(), 1);
    render(focus);
  };
  body.addEventListener('click', e => {
    const evb = e.target.closest('[data-ev]'); if (evb) { showEvent(evb.dataset.ev); return; }
    const db = e.target.closest('[data-d]'); if (db) { if (view === 'week') { sel = db.dataset.d; render(); } else select(db.dataset.d); }
  });
  body.addEventListener('keydown', e => {
    if (view !== 'month' || !e.target.matches('.cd-n')) return;
    const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const d = dOf(sel);
    if (k) { e.preventDefault(); d.setDate(d.getDate() + k); select(isoOf(d)); }
    else if (e.key === 'Home') { e.preventDefault(); d.setDate(d.getDate() - d.getDay()); select(isoOf(d)); }
    else if (e.key === 'End') { e.preventDefault(); d.setDate(d.getDate() + 6 - d.getDay()); select(isoOf(d)); }
    else if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); d.setMonth(d.getMonth() + (e.key === 'PageUp' ? -1 : 1)); select(isoOf(d)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#dayList button')?.focus(); }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'n' || e.key === 'N') && !e.target.closest('input,textarea,select,dialog') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openAdd(sel); } });
  $('.cal-side').addEventListener('click', e => { const a = e.target.closest('[data-add]'); if (a) return openAdd(a.dataset.add); const b = e.target.closest('[data-ev]'); if (b) showEvent(b.dataset.ev); });
  const shift = n => {
    if (view === 'week') { const d = dOf(sel); d.setDate(d.getDate() + 7 * n); sel = isoOf(d); cur = new Date(d.getFullYear(), d.getMonth(), 1); render(); return; }
    cur = new Date(cur.getFullYear(), cur.getMonth() + n, 1);
    const d = dOf(sel); if (d.getMonth() !== cur.getMonth()) sel = isoOf(new Date(cur.getFullYear(), cur.getMonth(), Math.min(d.getDate(), new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate())));
    if (view === 'agenda') view = 'month';
    render();
  };
  $('#calPrev').onclick = () => shift(-1); $('#calNext').onclick = () => shift(1);
  $('#calToday').onclick = () => { const t = LL.today(); cur = new Date(t.getFullYear(), t.getMonth(), 1); sel = todayIso(); render(view === 'month'); };
  $('#calView').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; render(); } });
  // add dialog
  $('#evTypes').innerHTML = Object.entries(TYPES).map(([k, [n, i]], j) => `<div class="tile"><input type="radio" name="evType" id="et-${k}" value="${k}" ${j === 0 ? 'checked' : ''}><label for="et-${k}" class="tt-${k}">${ic(i)}${n}</label></div>`).join('');
  $('#evAllDay').onchange = e => { $('#evTime').disabled = e.target.checked; };
  function openAdd(date) {
    $('#evForm').reset(); $('#evDate').value = date || sel; $('#evTime').disabled = false; $('#evTitleErr').textContent = ''; $('#evTitle').removeAttribute('aria-invalid');
    UI.openModal('evAdd'); $('#evTitle').focus();
  }
  $('#calAdd').onclick = () => openAdd(sel);
  $('#evForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('#evTitle').value.trim(), date = $('#evDate').value;
    if (!title) { $('#evTitleErr').textContent = 'Give it a name so you’ll recognize it later.'; $('#evTitle').setAttribute('aria-invalid', 'true'); $('#evTitle').focus(); return; }
    if (!date) { $('#evDate').focus(); return; }
    const ne = { id: uid('e'), date, time: $('#evAllDay').checked ? 'All day' : to12($('#evTime').value), title, type: $('input[name=evType]:checked').value, where: $('#evWhere').value.trim() };
    LL.update('events', ev => { ev.push(ne); });
    UI.closeModal('evAdd');
    if (view === 'agenda' && !small.matches) view = 'month';
    select(date, false);
    setTimeout(() => $(`[data-ev="${ne.id}"]`, body)?.classList.add('fresh'), 30);
    toast(`Added to ${LL.date(date, { month: 'short', day: 'numeric' })}`, 'cal-check');
  });
  // view dialog
  function showEvent(id) {
    const e = calEvents().find(x => x.id === id); if (!e) return;
    const [tn, ti] = TYPES[e.type] || ['Event', 'cal'];
    $('#evViewH').textContent = e.title;
    $('#evViewBody').innerHTML = `<div class="evd t-${e.type}"><span class="evd-ic">${ic(ti)}</span><span class="chip">${tn}</span></div>
      <dl class="evd-dl"><div><dt>${ic('cal')}When</dt><dd>${LL.date(e.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}<br>${esc(e.time)}</dd></div>
      ${e.where ? `<div><dt>${ic(e.src === 'pay' ? 'dollar' : 'pin')}${e.src === 'pay' ? 'Amount' : 'Where'}</dt><dd>${esc(e.where)}</dd></div>` : ''}
      <div><dt>${ic('bell')}Countdown</dt><dd>${LL.daysUntil(e.date) >= 0 ? `${LL.daysUntil(e.date)} days from today` : 'Already happened'}</dd></div></dl>
      ${e.src === 'pay' ? `<p class="note">${ic('info')}<span>This date comes from your payment schedule. Change it on the Payments page.</span></p>` : ''}`;
    $('#evViewFoot').innerHTML = e.src === 'pay' ? `<a class="btn lark sm" href="app-payments.html">${ic('card')}Open payments</a>`
      : `${e.type === 'milestone' && e.date === couple.date ? '' : `<button type="button" class="btn ghost sm danger-btn" id="evDel">${ic('trash')}Delete</button>`}<button type="button" class="btn sm" data-close>Done</button>`;
    UI.openModal('evView');
    const del = $('#evDel'); if (del) del.onclick = () => { LL.update('events', ev => ev.filter(x => x.id !== id)); UI.closeModal('evView'); render(); toast('Appointment removed', 'trash'); };
  }
  small.addEventListener('change', m => { if (m.matches && view === 'month') { view = 'agenda'; render(); } });
  render();
  LL.on('events', () => render());
}

/* ───────────────────────── TIMELINE ───────────────────────── */
const tmin = t => { const m = (t || '').match(/(\d+):(\d+)\s*(am|pm)/i); if (!m) return 0; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2]; };
function initTimeline() {
  const list = $('#tl');
  const TL_IC = [[/load|rental|setup/i, 'clipboard'], [/hair|makeup/i, 'dress'], [/look|photo|portrait/i, 'camera'], [/shuttle|arrive/i, 'car'], [/ceremony|vow/i, 'rings'], [/cocktail|bites|bar/i, 'glass'], [/dinner|entrance/i, 'plate'], [/dance|band|music|toast|cake/i, 'music'], [/taco|late/i, 'cake'], [/sparkler|exit/i, 'spark']];
  const icFor = w => (TL_IC.find(([r]) => r.test(w)) || [0, 'clock'])[1];
  let editIdx = -1;
  const get = () => LL.get('timeline');
  const save = (t, msg) => { LL.set('timeline', t); if (msg) toast(msg); };
  function render(focusSel) {
    const t = get();
    $('#tlCount').textContent = `${t.length} moment${t.length === 1 ? '' : 's'}`;
    list.innerHTML = t.length ? t.map((x, i) => {
      const prev = t[i - 1], bad = prev && tmin(x.t) < tmin(prev.t), key = /ceremony/i.test(x.what);
      if (i === editIdx) return `<li class="tli editing" data-i="${i}"><form class="tl-edit" data-i="${i}">
        <div class="field"><label class="label" for="ed-t">Time</label><input class="input" type="time" id="ed-t" value="${to24(x.t)}" required></div>
        <div class="field"><label class="label" for="ed-w">What happens</label><input class="input" id="ed-w" value="${esc(x.what)}" maxlength="80" required></div>
        <div class="field"><label class="label" for="ed-p">Who’s on it</label><input class="input" id="ed-p" value="${esc(x.who)}" maxlength="50"></div>
        <div class="tl-edit-a"><button type="button" class="btn ghost sm" data-a="cancel">Cancel</button><button class="btn lark sm" type="submit">Save</button></div></form></li>`;
      return `<li class="tli ${key ? 'key' : ''}" data-i="${i}">
        <button type="button" class="tl-drag" aria-label="Drag to reorder ${esc(x.what)}">${ic('drag')}</button>
        <span class="tl-node" aria-hidden="true">${ic(icFor(x.what))}</span>
        <div class="tl-card"><span class="tl-time num">${esc(x.t)}</span>
          <div class="tl-b"><b>${esc(x.what)}</b>${x.who ? `<span class="chip">${ic('user')}${esc(x.who)}</span>` : ''}${bad ? `<span class="chip warn">${ic('alert')}Earlier than the moment above</span>` : ''}</div>
          <div class="tl-act"><button type="button" class="icon-btn sm" data-a="up" aria-label="Move ${esc(x.what)} earlier" ${i === 0 ? 'disabled' : ''}>${ic('chev-d')}</button><button type="button" class="icon-btn sm" data-a="down" aria-label="Move ${esc(x.what)} later" ${i === t.length - 1 ? 'disabled' : ''}>${ic('chev-d')}</button>
          <button type="button" class="icon-btn sm" data-a="edit" aria-label="Edit ${esc(x.what)}">${ic('edit')}</button><button type="button" class="icon-btn sm" data-a="del" aria-label="Delete ${esc(x.what)}">${ic('trash')}</button></div></div></li>`;
    }).join('') : `<li class="empty">${ic('clock')}<p>Your run of show is empty. Add the first moment below.</p></li>`;
    if (focusSel) $(focusSel, list)?.focus();
    renderGlance(t);
  }
  function renderGlance(t) {
    const S = 10 * 60, E = 23 * 60, span = E - S, x = m => ((Math.min(E, Math.max(S, m)) - S) / span * 100).toFixed(2) + '%';
    const hours = []; for (let h = 10; h <= 23; h++) hours.push(`<span class="gl-h" style="left:${x(h * 60)}">${h > 12 ? h - 12 : h}${h >= 12 ? 'p' : 'a'}</span>`);
    const sorted = [...t].sort((a, b) => tmin(a.t) - tmin(b.t));
    $('#glanceSpan').textContent = sorted.length ? `${sorted[0].t} to ${sorted.at(-1).t}` : '';
    $('#glance').innerHTML = `<div class="gl-track">
      <span class="gl-gold" style="left:${x(18 * 60 + 15)};width:calc(${x(18 * 60 + 55)} - ${x(18 * 60 + 15)})" title="Golden hour"></span>
      <span class="gl-night" style="left:${x(19 * 60 + 20)};right:0"></span>
      <span class="gl-sun" style="left:${x(18 * 60 + 55)}">${ic('sun')}<small>Sunset 6:55</small></span>
      ${sorted.map((m, i) => `<span class="gl-m ${/ceremony/i.test(m.what) ? 'key' : ''}" style="left:${x(tmin(m.t))};--i:${i}" tabindex="0" aria-label="${esc(m.t)}: ${esc(m.what)}"><i></i><span class="gl-tip"><b>${esc(m.t)}</b>${esc(m.what)}</span></span>`).join('')}
      </div><div class="gl-hours">${hours.join('')}</div>`;
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const i = +b.closest('.tli').dataset.i, t = get();
    if (b.dataset.a === 'up' && i > 0) { [t[i - 1], t[i]] = [t[i], t[i - 1]]; save(t); render(`.tli[data-i="${i - 1}"] [data-a=up]`); flash(i - 1); }
    if (b.dataset.a === 'down' && i < t.length - 1) { [t[i + 1], t[i]] = [t[i], t[i + 1]]; save(t); render(`.tli[data-i="${i + 1}"] [data-a=down]`); flash(i + 1); }
    if (b.dataset.a === 'del') { const w = t[i].what; t.splice(i, 1); save(t, `Removed “${w}”`); render(); }
    if (b.dataset.a === 'edit') { editIdx = i; render('#ed-w'); }
    if (b.dataset.a === 'cancel') { editIdx = -1; render(`.tli[data-i="${i}"] [data-a=edit]`); }
  });
  const flash = i => { const li = $(`.tli[data-i="${i}"]`, list); li?.classList.add('moved'); };
  list.addEventListener('submit', e => {
    e.preventDefault(); const i = +e.target.dataset.i, t = get();
    const what = $('#ed-w').value.trim(); if (!what) { $('#ed-w').focus(); return; }
    t[i] = { t: to12($('#ed-t').value), what, who: $('#ed-p').value.trim() }; editIdx = -1; save(t, 'Moment updated'); render(); flash(i);
  });
  list.addEventListener('keydown', e => { if (e.key === 'Escape' && editIdx > -1) { editIdx = -1; render(); } });
  // pointer drag on handle
  let drag = null;
  list.addEventListener('pointerdown', e => {
    const h = e.target.closest('.tl-drag'); if (!h || e.button) return;
    e.preventDefault();
    const li = h.closest('.tli'), items = $$('.tli', list), r = li.getBoundingClientRect();
    drag = { li, from: +li.dataset.i, y0: e.clientY, items, rects: items.map(x => x.getBoundingClientRect()), h: r.height + 12, to: +li.dataset.i };
    li.classList.add('dragging'); list.classList.add('is-drag'); h.setPointerCapture(e.pointerId);
  });
  list.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y0; drag.li.style.transform = `translateY(${dy}px)`;
    const mid = drag.rects[drag.from].top + drag.rects[drag.from].height / 2 + dy;
    let to = drag.from;
    drag.rects.forEach((r, i) => { const c = r.top + r.height / 2; if (i < drag.from && mid < c) to = Math.min(to, i); if (i > drag.from && mid > c) to = Math.max(to, i); });
    drag.to = to;
    drag.items.forEach((it, i) => { if (it === drag.li) return; let s = 0; if (drag.from < to && i > drag.from && i <= to) s = -drag.h; if (drag.from > to && i >= to && i < drag.from) s = drag.h; it.style.transform = s ? `translateY(${s}px)` : ''; });
  });
  const end = () => {
    if (!drag) return; const { from, to } = drag;
    drag.items.forEach(it => it.style.transform = ''); list.classList.remove('is-drag'); drag.li.classList.remove('dragging'); drag = null;
    if (from !== to) { const t = get(); const [m] = t.splice(from, 1); t.splice(to, 0, m); save(t, 'Order saved'); render(); flash(to); }
  };
  list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end);
  // handle keyboard on drag handle: arrows move
  list.addEventListener('keydown', e => {
    if (!e.target.matches('.tl-drag') || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault(); const i = +e.target.closest('.tli').dataset.i, j = i + (e.key === 'ArrowUp' ? -1 : 1), t = get();
    if (j < 0 || j >= t.length) return; [t[i], t[j]] = [t[j], t[i]]; save(t); render(`.tli[data-i="${j}"] .tl-drag`); flash(j);
  });
  $('#tlSort').onclick = () => { const t = get().sort((a, b) => tmin(a.t) - tmin(b.t)); save(t, 'Sorted by time'); render(); };
  $('#tlShare').onclick = () => { const n = LL.get('vendors').filter(v => v.status !== 'shortlist').length; toast(`Run of show shared with ${n} vendors`, 'send'); };
  $('#tlAdd').addEventListener('submit', e => {
    e.preventDefault(); const what = $('#taWhat').value.trim();
    if (!what) { $('#taErr').textContent = 'Say what happens at this moment.'; $('#taWhat').focus(); return; }
    $('#taErr').textContent = '';
    const item = { t: to12($('#taTime').value), what, who: $('#taWho').value.trim() }, t = get();
    let at = t.findIndex(x => tmin(x.t) > tmin(item.t)); if (at < 0) at = t.length;
    t.splice(at, 0, item); save(t, 'Moment added'); render(); flash(at);
    $('#taWhat').value = ''; $('#taWho').value = '';
  });
  // photo moments (own key, cleared by LL.reset)
  const PH = [['First look by the oak grove', true], ['Grandparents with both of you', false], ['Ceremony recessional, petals', false], ['Golden hour portraits', false], ['Sparkler exit from the barn', false], ['Maya’s and Theo’s college friends', false]].map(([t, d], i) => ({ id: 'p' + i, t, d }));
  const getPh = () => LL.get('photos') || PH;
  function renderPh(fid) {
    const p = getPh(); $('#phCount').textContent = `${p.filter(x => x.d).length} of ${p.length}`;
    $('#phList').innerHTML = p.map(x => `<li class="ph ${x.d ? 'done' : ''}" data-id="${x.id}"><label>${ckBox(x.d, x.t)}<span class="ph-t"><span class="strike">${esc(x.t)}</span></span></label><button type="button" class="icon-btn sm" aria-label="Remove ${esc(x.t)}">${ic('x')}</button></li>`).join('') || `<li class="ag-empty"><span>Add the photos you can’t miss.</span></li>`;
    if (fid) $(`[data-id="${fid}"] input`)?.focus();
  }
  $('#phList').addEventListener('change', e => { const id = e.target.closest('.ph').dataset.id; const p = getPh(); const x = p.find(y => y.id === id); x.d = e.target.checked; LL.set('photos', p); e.target.closest('.ph').classList.toggle('done', x.d); $('#phCount').textContent = `${p.filter(y => y.d).length} of ${p.length}`; });
  $('#phList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.closest('.ph').dataset.id; LL.set('photos', getPh().filter(x => x.id !== id)); renderPh(); });
  $('#phAdd').addEventListener('submit', e => { e.preventDefault(); const v = $('#phInput').value.trim(); if (!v) return $('#phInput').focus(); const p = getPh(); p.push({ id: uid('p'), t: v, d: false }); LL.set('photos', p); $('#phInput').value = ''; renderPh(); toast('Added to the shot list', 'camera'); });
  render(); renderPh();
}

/* ───────────────────────── MESSAGES ───────────────────────── */
function initMessages() {
  const thread = $('#thread'), input = $('#msgIn'), send = $('#sendBtn');
  let attach = null;
  const markRead = () => localStorage.setItem('ll:readMsgs', LL.get('messages').filter(m => m.role === 'planner').length);
  markRead(); LL.set('messages', LL.get('messages'));
  const av = m => m.role === 'couple' ? `<span class="m-av">${initials(m.from)}</span>` : `<img class="m-av" src="img/${/Jess/.test(m.from) ? 'coordinator' : /Arjun/.test(m.from) ? 'planner2' : 'founder'}-400.webp" alt="" width="36" height="36">`;
  const dayLabel = d => { const t = LL.today(), dd = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) - t) / 864e5); return dd === 0 ? 'Today' : dd === -1 ? 'Yesterday' : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); };
  function render(animLast) {
    const m = LL.get('messages'); let html = '', lastDay = '', lastFrom = '';
    m.forEach((x, i) => {
      const d = new Date(x.t), day = d.toDateString();
      if (day !== lastDay) { html += `<div class="day-sep"><span>${dayLabel(d)}</span></div>`; lastDay = day; lastFrom = ''; }
      const me = x.role === 'couple', cont = lastFrom === x.from; lastFrom = x.from;
      html += `<div class="m ${me ? 'me' : 'them'} ${cont ? 'cont' : ''} ${animLast && i === m.length - 1 ? 'new' : ''}">${cont ? '<span class="m-av ghost"></span>' : av(x)}
        <div class="m-b">${cont ? '' : `<span class="m-n">${esc(me ? x.from.split(' ')[0] : x.from)}</span>`}<div class="bub">${esc(x.text).replace(/\n/g, '<br>')}${x.file ? `<span class="m-file">${ic('doc')}<span><b>${esc(x.file.name)}</b><small>${esc(x.file.size)}</small></span></span>` : ''}</div>
        <span class="m-t">${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}${me && i === m.length - 1 ? `<span class="m-ok">${ic('check')}Delivered</span>` : ''}</span></div></div>`;
    });
    thread.innerHTML = html || `<div class="empty">${ic('chat')}<p>No messages yet. Say hello to Simone and Jess.</p></div>`;
    thread.scrollTop = thread.scrollHeight;
    const files = m.filter(x => x.file);
    $('#sharedList').innerHTML = [...files.map(x => `<li>${ic('paperclip')}<span><b>${esc(x.file.name)}</b><small>${esc(x.from.split(' ')[0])}, ${new Date(x.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></span></li>`),
      `<li>${ic('doc')}<span><b>Wild Iris proposal v2</b><small>In <a href="app-documents.html">Documents</a></small></span></li>`].join('');
  }
  const QUICK = ['Can we move the tasting?', 'When is our next payment?', 'Any update on florals?', 'How do we add a plus-one?', 'Can you look at our timeline?'];
  $('#quick').innerHTML = QUICK.map(q => `<button type="button" class="qr-b">${esc(q)}</button>`).join('');
  $('#quick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { input.value = b.textContent; grow(); sync(); input.focus(); } });
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(160, input.scrollHeight) + 'px'; };
  const sync = () => { send.disabled = !input.value.trim() && !attach; };
  input.addEventListener('input', () => { grow(); sync(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#composer').requestSubmit(); } });
  $('#attBtn').onclick = () => $('#attFile').click();
  const fsize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  $('#attFile').onchange = e => { const f = e.target.files[0]; if (!f) return; attach = { name: f.name, size: fsize(f.size) }; showAtt(); sync(); e.target.value = ''; };
  const showAtt = () => { const c = $('#attChip'); c.hidden = !attach; if (attach) c.innerHTML = `${ic('paperclip')}<span>${esc(attach.name)} <small>${attach.size}</small></span><button type="button" class="icon-btn sm" aria-label="Remove attachment">${ic('x')}</button>`; };
  $('#attChip').addEventListener('click', e => { if (e.target.closest('button')) { attach = null; showAtt(); sync(); } });
  function reply(text) {
    const s = text.toLowerCase(), pays = payments().filter(p => !p.paid), np = pays[0];
    const ev = LL.get('events'), tasting = ev.find(e => e.type === 'tasting' && e.date >= todayIso());
    const yes = LL.confirmedGuests();
    let from = 'Simone Achebe', r = 'Thanks, both! I’ve got this on my list and will come back to you today with next steps. If it’s urgent, call the studio at (512) 555-0148.';
    if (/tast/.test(s)) r = tasting ? `Of course. Your ${tasting.title.toLowerCase()} is set for ${LL.date(tasting.date, { weekday: 'long', month: 'long', day: 'numeric' })} at ${tasting.time}. Tell me two dates that work and I’ll ask them to move it. They usually have weekday afternoons open.` : 'I’ll ask about tasting dates this week and put the options on your calendar.';
    else if (/pay|invoice|deposit|owe|due/.test(s)) r = np ? `Your next one is the ${np.label.toLowerCase()} for ${np.payee}: ${LL.money(np.amount)}, due ${LL.date(np.due, { month: 'long', day: 'numeric' })}. Everything is on the Payments page, and you can turn on autopay there so nothing slips.` : 'You’re fully paid up right now. Nothing due. I’ll flag the next one a month ahead.';
    else if (/flor|flower|bouquet|wild iris/.test(s)) r = 'Priya at Wild Iris sent proposal v2 with the meadow aisle and garden roses. It’s in Documents, ready for your signature. A 25% deposit holds the date, and I’d sign before the end of January.';
    else if (/guest|rsvp|plus|seat/.test(s)) r = `Right now you have ${yes} confirmed seats against your ${couple.guestsTarget} target. Add plus-ones from Guests and seating; it flows straight into the seating chart and the catering headcount.`;
    else if (/timeline|day-of|run of show|schedule|sparkler/.test(s)) { from = 'Jess Holloway'; r = 'Happy to! I looked at your run of show and it’s in great shape. One idea: shift portraits to 6:15 pm for golden hour, sunset is around 6:55. I’ll send vendors the final version in September.'; }
    else if (/thank|love|yay|amazing/.test(s)) r = 'You two are a joy to plan for. Talk soon!';
    return { from, text: r };
  }
  const typing = from => { const el = document.createElement('div'); el.className = 'm them typing'; el.innerHTML = `<img class="m-av" src="img/${/Jess/.test(from) ? 'coordinator' : 'founder'}-400.webp" alt="" width="36" height="36"><div class="m-b"><span class="m-n">${from.split(' ')[0]} is typing</span><div class="bub"><i></i><i></i><i></i></div></div>`; thread.appendChild(el); thread.scrollTop = thread.scrollHeight; return el; };
  $('#composer').addEventListener('submit', e => {
    e.preventDefault(); const text = input.value.trim(); if (!text && !attach) return;
    const msg = { id: uid('m'), from: couple.p1, role: 'couple', t: new Date().toISOString(), text: text || 'Sharing a file.' };
    if (attach) msg.file = attach;
    LL.update('messages', m => { m.push(msg); });
    input.value = ''; attach = null; showAtt(); grow(); sync(); render(true);
    const r = reply(text || 'file');
    setTimeout(() => {
      const t = typing(r.from);
      setTimeout(() => { t.remove(); LL.update('messages', m => { m.push({ id: uid('m'), from: r.from, role: 'planner', t: new Date().toISOString(), text: r.text }); }); markRead(); LL.set('messages', LL.get('messages')); render(true); }, 1500);
    }, 400);
  });
  render();
}

/* ───────────────────────── DOCUMENTS ───────────────────────── */
function initDocuments() {
  let q = '', type = 'all', view = localStorage.getItem('ll:docView') || 'grid';
  const T = { contract: ['Contracts', 'contract', 'lark'], proposal: ['Proposals', 'doc', 'champ'], design: ['Design', 'palette', 'blush'], upload: ['Your uploads', 'upload', 'sage'] };
  const items = $('#dvItems');
  const chip = d => d.type === 'design' || d.type === 'upload' ? '' : d.signed ? `<span class="chip ok">${ic('check-c')}Signed</span>` : `<span class="chip warn">${ic('edit')}Needs signature</span>`;
  function render() {
    const docs = LL.get('documents');
    const need = docs.filter(d => d.type === 'proposal' && !d.signed);
    $('#dvStats').innerHTML = `<div class="dvs"><span class="ibox">${ic('folder')}</span><span><b class="num">${docs.length}</b><small>files in your vault</small></span></div>
      <div class="dvs"><span class="ibox sage">${ic('shield')}</span><span><b class="num">${docs.filter(d => d.signed).length}</b><small>signed and stored</small></span></div>
      <div class="dvs ${need.length ? 'warn' : ''}"><span class="ibox champ">${ic('edit')}</span><span><b class="num">${need.length}</b><small>${need.length ? 'waiting for your signature' : 'nothing to sign'}</small></span>${need.length ? `<button type="button" class="btn merlot sm" data-prev="${need[0].id}">Review</button>` : ''}</div>`;
    const counts = { all: docs.length }; docs.forEach(d => counts[d.type] = (counts[d.type] || 0) + 1);
    const types = ['all', 'contract', 'proposal', 'design', ...(counts.upload ? ['upload'] : [])];
    if (!types.includes(type)) type = 'all';
    $('#dvType').innerHTML = types.map(k => `<button type="button" data-t="${k}" aria-pressed="${k === type}">${k === 'all' ? 'All' : T[k][0]}<span class="cnt">${counts[k] || 0}</span></button>`).join('');
    $$('#dvView button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
    const ql = q.toLowerCase();
    const shown = docs.filter(d => (type === 'all' || d.type === type) && (!ql || d.name.toLowerCase().includes(ql) || d.by.toLowerCase().includes(ql))).sort((a, b) => b.updated.localeCompare(a.updated));
    items.className = 'dv-' + view;
    items.innerHTML = shown.length ? shown.map((d, i) => {
      const [, icn, col] = T[d.type] || T.upload;
      return `<article class="doc" style="--i:${i}" data-id="${d.id}">
        <button type="button" class="doc-hit" data-prev="${d.id}" aria-label="Preview ${esc(d.name)}"></button>
        <div class="doc-thumb t-${d.type}" aria-hidden="true"><span class="ibox ${col}">${ic(icn)}</span><i></i><i></i><i></i></div>
        <div class="doc-b"><h3>${esc(d.name.replace(/\.pdf$/i, ''))}</h3><p class="small">${esc(d.size)}${/\.(\w+)$/.test(d.name) ? ', ' + d.name.match(/\.(\w+)$/)[1].toUpperCase() : ''}</p></div>
        <div class="doc-m"><span class="small">${esc(d.by.split(' ')[0])}, ${LL.date(d.updated, { month: 'short', day: 'numeric' })}</span>${chip(d)}</div>
        <div class="doc-a">${d.type === 'proposal' && !d.signed ? `<button type="button" class="btn merlot sm" data-sign="${d.id}">${ic('edit')}Sign</button>` : ''}<button type="button" class="icon-btn sm" data-dl="${d.id}" aria-label="Download ${esc(d.name)}">${ic('download')}</button>${d.type === 'upload' ? `<button type="button" class="icon-btn sm" data-rm="${d.id}" aria-label="Remove ${esc(d.name)}">${ic('trash')}</button>` : ''}</div>
      </article>`;
    }).join('') : `<div class="empty">${ic('search')}<p>${q ? `No files match “${esc(q)}”.` : 'No files here yet.'}</p><button type="button" class="btn ghost sm" id="dvClear">Clear filters</button></div>`;
  }
  $('#dvQ').addEventListener('input', e => { q = e.target.value.trim(); render(); });
  $('#dvType').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { type = b.dataset.t; render(); } });
  $('#dvView').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; localStorage.setItem('ll:docView', view); render(); } });
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-prev]'); if (p) return preview(p.dataset.prev);
    const s = e.target.closest('[data-sign]'); if (s) return preview(s.dataset.sign, true);
    const d = e.target.closest('[data-dl]'); if (d) return toast('Demo files are not stored, so there’s nothing to download', 'info');
    const r = e.target.closest('[data-rm]'); if (r) { LL.update('documents', ds => ds.filter(x => x.id !== r.dataset.rm)); render(); toast('File removed', 'trash'); return; }
    if (e.target.closest('#dvClear')) { q = ''; type = 'all'; $('#dvQ').value = ''; render(); }
  });
  // upload
  const fsize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const guess = n => /contract|agreement/i.test(n) ? 'contract' : /proposal|quote|estimate/i.test(n) ? 'proposal' : /mood|design|floor|plan|\.(png|jpe?g|webp|heic)$/i.test(n) ? 'design' : 'upload';
  const add = files => {
    if (!files.length) return;
    const now = todayIso();
    LL.update('documents', ds => { [...files].forEach(f => ds.push({ id: uid('d'), name: f.name, type: guess(f.name), size: fsize(f.size), updated: now, by: couple.p1, signed: false })); });
    type = 'all'; q = ''; $('#dvQ').value = ''; render();
    toast(files.length > 1 ? `${files.length} files added to your vault` : `${files[0].name} added`, 'upload');
  };
  $('#dvUpload').onclick = () => $('#dvFile').click();
  $('#dvFile').onchange = e => { add(e.target.files); e.target.value = ''; };
  const dz = $('#dropZone'); let dc = 0;
  dz.addEventListener('dragenter', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); dc++; dz.classList.add('over'); } });
  dz.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
  dz.addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; dz.classList.remove('over'); } });
  dz.addEventListener('drop', e => { e.preventDefault(); dc = 0; dz.classList.remove('over'); add(e.dataTransfer.files); });
  // preview + sign
  const vendorFor = d => LL.get('vendors').find(v => d.name.toLowerCase().startsWith(v.name.split(' ').slice(0, 2).join(' ').toLowerCase()));
  function sheet(d) {
    const v = vendorFor(d), date = LL.date(d.updated, { month: 'long', day: 'numeric', year: 'numeric' });
    const head = `<div class="sh-head"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#1b2a24"/><circle cx="16.5" cy="20" r="7.2" fill="none" stroke="#f0dfb4" stroke-width="1.6"/><circle cx="23.5" cy="20" r="7.2" fill="none" stroke="#a9b6ec" stroke-width="1.6"/></svg><span><b>${esc(v ? v.name : 'Linen & Lark Wedding Co.')}</b><small>${v ? esc(v.email) : '1100 E 6th St, Suite 210, Austin, TX'}</small></span><small class="sh-date">${date}</small></div>`;
    const sig = signed => `<div class="sh-sig"><div><span class="sig-line">${signed ? `<svg class="sig ${signed === 'anim' ? 'draw' : ''}" viewBox="0 0 220 60" aria-hidden="true"><path pathLength="1" d="M8 42c10-22 18-30 22-24s-8 26-2 26 14-30 20-28-4 24 2 24 10-16 16-18 2 14 8 14 8-10 14-10 4 8 10 8c8 0 10-14 18-14s2 12 10 12 12-8 18-8 6 6 14 6 12-4 18-6"/></svg>` : ''}</span><small>${esc(couple.p1)}${signed ? `, signed ${LL.date(todayIso(), { month: 'short', day: 'numeric' })}` : ''}</small></div><div><span class="sig-line"></span><small>${esc(couple.p2)}</small></div></div>`;
    if (d.type === 'design') {
      return head + `<h4 class="sh-title">${esc(d.name.replace(/\.pdf$/i, ''))}</h4><p class="sh-p">Midnight garden: deep spruce, French blue, blush and champagne. Candlelight, long tables under the oaks, garden roses and delphinium.</p>
        <div class="sh-sw">${couple.palette.map(c => `<i style="background:${c}"></i>`).join('')}</div>
        <div class="sh-imgs"><img src="img/reception-900.webp" alt="" loading="lazy"><img src="img/bouquet-900.webp" alt="" loading="lazy"><img src="img/stationery-900.webp" alt="" loading="lazy"></div>`;
    }
    if (d.type === 'proposal') {
      const total = v ? v.total : 4800, lines = v && v.cat === 'florals' ? [['Bridal bouquet, garden roses', .08], ['Meadow aisle installation', .38], ['Centerpieces for 18 tables', .34], ['Ceremony arch florals', .2]] : v && v.cat === 'catering' ? [['Family-style dinner, 140 guests', .78], ['Passed bites, three kinds', .12], ['Staffing and rentals', .1]] : [['Services', .7], ['Materials', .3]];
      const dep = v ? v.dueAmt : Math.round(total * .3);
      return head + `<h4 class="sh-title">Proposal for ${esc(couple.short)}</h4><p class="sh-p">For your wedding on ${LL.date(couple.date, { month: 'long', day: 'numeric', year: 'numeric' })} at ${esc(couple.venue)}.</p>
        <table class="sh-t"><tbody>${lines.map(([l, p]) => `<tr><td>${l}</td><td>${LL.money(Math.round(total * p))}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${LL.money(total)}</td></tr><tr><td>Deposit to hold the date</td><td>${LL.money(dep)}</td></tr></tbody></table>
        ${sig(d.signed ? true : '')}`;
    }
    if (d.type === 'contract') {
      return head + `<h4 class="sh-title">${esc(d.name.replace(/\.pdf$/i, ''))}</h4>
        <ol class="sh-ol"><li><b>Services.</b> ${v ? esc(v.note) : 'Full Planning for your wedding, from venue search to the last sparkler.'}</li><li><b>Payment.</b> ${v ? `${LL.money(v.total)} in total, ${LL.money(v.paid)} paid so far.` : 'A 30% retainer, then installments, with the final payment 30 days before the wedding.'}</li><li><b>Changes.</b> Either side can request changes in writing up to 30 days before the date.</li><li><b>Privacy.</b> Your details are used only to plan your wedding and are never shared or sold.</li></ol>
        ${sig(d.signed)}`;
    }
    return head + `<h4 class="sh-title">${esc(d.name)}</h4><p class="sh-p">Uploaded by ${esc(d.by)} on ${date}. Previews for your own files appear here once the vault is connected to real storage.</p>`;
  }
  function preview(id, signNow) {
    const d = LL.get('documents').find(x => x.id === id); if (!d) return;
    const [, icn, col] = T[d.type] || T.upload;
    $('#dvPrevIc').className = 'ibox ' + col; $('#dvPrevIc').innerHTML = ic(icn);
    $('#dvPrevH').textContent = d.name; $('#dvPrevMeta').textContent = `${d.size}, added by ${d.by} on ${LL.date(d.updated, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    $('#dvSheet').innerHTML = sheet(d);
    const canSign = d.type === 'proposal' && !d.signed;
    $('#dvPrevFoot').innerHTML = `<button type="button" class="btn ghost sm" data-dl="${d.id}">${ic('download')}Download</button>${canSign ? `<button type="button" class="btn merlot sm" id="doSign">${ic('edit')}Sign proposal</button>` : `<button type="button" class="btn sm" data-close>Done</button>`}`;
    UI.openModal('dvPrev');
    const btn = $('#doSign');
    if (btn) { btn.onclick = () => sign(d); if (signNow) btn.focus(); }
  }
  function sign(d) {
    const btn = $('#doSign'); btn.disabled = true;
    const line = $('.sh-sig .sig-line', $('#dvSheet'));
    line.innerHTML = `<svg class="sig draw" viewBox="0 0 220 60" aria-hidden="true"><path pathLength="1" d="M8 42c10-22 18-30 22-24s-8 26-2 26 14-30 20-28-4 24 2 24 10-16 16-18 2 14 8 14 8-10 14-10 4 8 10 8c8 0 10-14 18-14s2 12 10 12 12-8 18-8 6 6 14 6 12-4 18-6"/></svg>`;
    line.nextElementSibling.textContent = `${couple.p1}, signed ${LL.date(todayIso(), { month: 'short', day: 'numeric' })}`;
    $('#dvSheet').classList.add('signed');
    setTimeout(() => {
      LL.update('documents', ds => { const x = ds.find(y => y.id === d.id); if (x) { x.signed = true; x.updated = todayIso(); } });
      const v = vendorFor(d);
      if (v) LL.update('vendors', vs => { const x = vs.find(y => y.id === v.id); if (x) { x.contract = 'signed'; x.status = 'booked'; } });
      $('#dvPrevFoot').innerHTML = `<span class="chip ok">${ic('check-c')}Signed</span><button type="button" class="btn sm" data-close>Done</button>`;
      render(); toast(v ? `Signed. ${v.name.split(' ').slice(0, 2).join(' ')} is now booked.` : 'Signed and saved to your vault', 'check');
    }, RM ? 50 : 1300);
  }
  render();
}

const init = { login: initLogin, app: initOverview, 'app-checklist': initChecklist, 'app-calendar': initCalendar, 'app-timeline': initTimeline, 'app-messages': initMessages, 'app-documents': initDocuments }[page];
if (init) init();
})();
