/* Linen & Lark — shared sample data + tiny store. Owned by the lead; builders read, don't edit.
   Everything lives in localStorage under "ll:" keys. Use LL.get / LL.set / LL.update / LL.on. */
(() => {
const V = 5; // bump to reseed
const KEY = k => 'll:' + k;

const couple = {
  p1: 'Maya Chen', p2: 'Theo Alvarez', short: 'Maya & Theo', initials: 'M&T',
  date: '2027-10-16', ceremony: '5:00 pm', venue: 'Cypress Hollow Ranch', city: 'Dripping Springs, TX',
  guestsTarget: 140, budget: 72000, tier: 'Full Planning', planner: 'Simone Achebe', coordinator: 'Jess Holloway',
  bookedOn: '2026-11-02', palette: ['#1b2a24', '#5566c4', '#e3b8ab', '#c9ac6e']
};

// budget split (The Knot 2026 percentages) — target = pct * budget
const budget = [
  ['venue', 'Venue & rentals', 26, 'venue'], ['catering', 'Catering, cake & bar', 24, 'plate'], ['photo', 'Photo & video', 9, 'camera'],
  ['florals', 'Florals & decor', 9, 'flower'], ['music', 'Music', 6, 'music'], ['attire', 'Attire & beauty', 5, 'dress'],
  ['rings', 'Rings', 2, 'ring'], ['planner', 'Planner', 14, 'clipboard'], ['ent', 'Entertainment', 1, 'spark'],
  ['transport', 'Transportation', 2, 'car'], ['stationery', 'Stationery', 1, 'envelope'], ['officiant', 'Officiant', 1, 'heart']
].map(([id, name, pct, icon]) => ({ id, name, pct, icon, target: Math.round(couple.budget * pct / 100) }));

// vendors: status booked | proposal | shortlist ; contract signed | pending | none
const vendors = [
  { id: 'v1', cat: 'venue', type: 'Venue', name: 'Cypress Hollow Ranch', contact: 'Rosa Delgado', phone: '(512) 555-0191', email: 'events@cypresshollow.example', status: 'booked', contract: 'signed', total: 18500, paid: 9250, due: '2027-09-16', dueAmt: 9250, note: 'Rain plan: the glass barn. Load-in from 11 am.' },
  { id: 'v2', cat: 'photo', type: 'Photography', name: 'Hazel & Field Photo', contact: 'June Park', phone: '(512) 555-0122', email: 'hello@hazelfield.example', status: 'booked', contract: 'signed', total: 6800, paid: 2040, due: '2027-09-16', dueAmt: 4760, note: '10 hours, second shooter, engagement session in March.' },
  { id: 'v3', cat: 'catering', type: 'Catering', name: 'Smoke & Sage Catering', contact: 'Marcus Reed', phone: '(512) 555-0137', email: 'marcus@smokesage.example', status: 'proposal', contract: 'pending', total: 16960, paid: 0, due: '2027-01-08', dueAmt: 5088, note: 'Family-style, $96 per guest. Deposit 30% to hold the date.' },
  { id: 'v4', cat: 'music', type: 'Band', name: 'The Blue Hour Band', contact: 'Dani Ortiz', phone: '(512) 555-0164', email: 'book@bluehourband.example', status: 'booked', contract: 'signed', total: 6200, paid: 1550, due: '2027-09-30', dueAmt: 4650, note: 'Ceremony trio plus 4 hours reception.' },
  { id: 'v5', cat: 'florals', type: 'Florals', name: 'Wild Iris Floral Studio', contact: 'Priya Nair', phone: '(512) 555-0109', email: 'studio@wildiris.example', status: 'proposal', contract: 'pending', total: 7400, paid: 0, due: '2027-01-22', dueAmt: 1850, note: 'Garden roses, delphinium, meadow aisle. Proposal v2.' },
  { id: 'v6', cat: 'stationery', type: 'Stationery', name: 'Paper & Press Co.', contact: 'Eli Brooks', phone: '(512) 555-0175', email: 'eli@paperpress.example', status: 'booked', contract: 'signed', total: 1600, paid: 1600, due: null, dueAmt: 0, note: 'Save-the-dates mailed. Invitations in July.' },
  { id: 'v7', cat: 'catering', type: 'Cake', name: 'Bramble Bakehouse', contact: 'Tess Lin', phone: '(512) 555-0143', email: 'orders@bramble.example', status: 'shortlist', contract: 'none', total: 950, paid: 0, due: null, dueAmt: 0, note: 'Tasting booked Feb 6.' },
  { id: 'v8', cat: 'attire', type: 'Hair & makeup', name: 'Glow Room ATX', contact: 'Ari Shah', phone: '(512) 555-0158', email: 'book@glowroom.example', status: 'shortlist', contract: 'none', total: 2100, paid: 0, due: null, dueAmt: 0, note: 'Trial in August.' },
  { id: 'v9', cat: 'venue', type: 'Rentals', name: 'Hill Country Rentals', contact: 'Cole Weber', phone: '(512) 555-0186', email: 'cole@hcrentals.example', status: 'proposal', contract: 'pending', total: 4300, paid: 0, due: '2027-03-01', dueAmt: 1075, note: 'Farm tables, linens, lounge.' },
  { id: 'v10', cat: 'transport', type: 'Shuttle', name: 'Lone Star Shuttles', contact: 'Bea Cruz', phone: '(512) 555-0117', email: 'go@lonestarshuttle.example', status: 'shortlist', contract: 'none', total: 1400, paid: 0, due: null, dueAmt: 0, note: 'Two 24-seat shuttles from the hotel block.' }
];

// planner invoices — Full Planning $9,800
const invoices = [
  { id: 'INV-1042', label: 'Retainer (30%)', amount: 2940, due: '2026-11-02', status: 'paid', paidOn: '2026-11-02', method: 'Visa •• 4417' },
  { id: 'INV-1057', label: 'Planning installment 1', amount: 1960, due: '2027-02-15', status: 'upcoming' },
  { id: 'INV-1071', label: 'Planning installment 2', amount: 1960, due: '2027-06-15', status: 'upcoming' },
  { id: 'INV-1088', label: 'Final payment', amount: 2940, due: '2027-09-15', status: 'upcoming' }
];

// checklist — month = months before the wedding. owner couple | planner | both
const T = (id, title, month, owner, done, cat) => ({ id, title, month, owner, done, cat });
const tasks = [
  T('t1', 'Set your budget and guest count range', 12, 'both', true, 'basics'), T('t2', 'Book Linen & Lark and sign the planning agreement', 12, 'couple', true, 'basics'),
  T('t3', 'Tour three venues and pick one', 11, 'both', true, 'venue'), T('t4', 'Sign the venue contract and pay the deposit', 11, 'couple', true, 'venue'),
  T('t5', 'Book photographer', 11, 'couple', true, 'vendors'), T('t6', 'Book the band', 10, 'couple', true, 'vendors'),
  T('t7', 'Start the guest list with both families', 10, 'couple', true, 'guests'), T('t8', 'Mood board and palette approved', 10, 'planner', true, 'design'),
  T('t9', 'Catering tasting and pick a caterer', 10, 'both', false, 'vendors'), T('t10', 'Sign florist proposal', 10, 'couple', false, 'vendors'),
  T('t11', 'Reserve hotel room block', 9, 'planner', false, 'guests'), T('t12', 'Launch your wedding website', 9, 'couple', false, 'guests'),
  T('t13', 'Mail save-the-dates', 8, 'couple', true, 'guests'), T('t14', 'Book hair and makeup', 8, 'couple', false, 'vendors'),
  T('t15', 'Choose attire and order', 8, 'couple', false, 'attire'), T('t16', 'Engagement photos', 7, 'couple', false, 'vendors'),
  T('t17', 'Book shuttles for guests', 6, 'planner', false, 'logistics'), T('t18', 'Rentals walkthrough at the venue', 6, 'planner', false, 'venue'),
  T('t19', 'Order the cake', 5, 'couple', false, 'vendors'), T('t20', 'Plan the rehearsal dinner', 4, 'both', false, 'logistics'),
  T('t21', 'Final design meeting', 3, 'planner', false, 'design'), T('t22', 'Mail invitations', 3, 'couple', false, 'guests'),
  T('t23', 'Write vows', 2, 'couple', false, 'ceremony'), T('t24', 'Final menu and bar selections', 2, 'both', false, 'vendors'),
  T('t25', 'Get the marriage license', 1, 'couple', false, 'ceremony'), T('t26', 'Seating chart final', 1, 'both', false, 'guests'),
  T('t27', 'Final venue walkthrough', 1, 'planner', false, 'venue'), T('t28', 'Confirm all vendor arrival times', 0, 'planner', false, 'logistics'),
  T('t29', 'Final headcount to caterer', 0, 'planner', false, 'guests'), T('t30', 'Pack the emergency kit', 0, 'planner', false, 'logistics')
];

// calendar events (type: meeting | tasting | walkthrough | fitting | payment | milestone)
const events = [
  { id: 'e1', date: '2027-01-08', time: '2:00 pm', title: 'Catering tasting with Smoke & Sage', type: 'tasting', where: 'Smoke & Sage kitchen, East Austin' },
  { id: 'e2', date: '2027-01-14', time: '6:00 pm', title: 'Planning check-in with Simone', type: 'meeting', where: 'Video call' },
  { id: 'e3', date: '2027-01-22', time: '11:00 am', title: 'Florist proposal review', type: 'meeting', where: 'Wild Iris studio' },
  { id: 'e4', date: '2027-01-30', time: '10:00 am', title: 'Dress appointment', type: 'fitting', where: 'Ivory & Ash Bridal' },
  { id: 'e5', date: '2027-02-06', time: '3:00 pm', title: 'Cake tasting', type: 'tasting', where: 'Bramble Bakehouse' },
  { id: 'e6', date: '2027-02-15', time: 'All day', title: 'Planning installment 1 due', type: 'payment', where: 'Portal' },
  { id: 'e7', date: '2027-03-01', time: 'All day', title: 'Rentals deposit due', type: 'payment', where: 'Hill Country Rentals' },
  { id: 'e8', date: '2027-03-13', time: '9:00 am', title: 'Venue walkthrough with rentals', type: 'walkthrough', where: 'Cypress Hollow Ranch' },
  { id: 'e9', date: '2027-03-20', time: '5:30 pm', title: 'Engagement session', type: 'meeting', where: 'Mount Bonnell' },
  { id: 'e10', date: '2026-12-21', time: '12:00 pm', title: 'Guest list deadline (first draft)', type: 'milestone', where: 'Portal' },
  { id: 'e11', date: '2027-10-16', time: '5:00 pm', title: 'Wedding day', type: 'milestone', where: 'Cypress Hollow Ranch' }
];

// guests — rsvp yes | no | pending ; meal beef | fish | veg | kids
const first = ['Ava','Liam','Noah','Emma','Olivia','Lucas','Mia','Ethan','Sofia','Mateo','Grace','Isaac','Zoe','Leo','Nora','Owen','Lily','Caleb','Hana','Jonah','Ruby','Felix','Iris','Miles','June','Ezra','Clara','Hugo','Elena','Simon','Rosa','Diego','Priya','Sam','Wren','Kai','Maren','Tomas','Ines','Ben','Aria','Jude','Lena','Cole'];
const last = ['Chen','Alvarez','Nguyen','Patel','Kim','Rivera','Brooks','Okafor','Silva','Moreau','Larsen','Haddad','Ortiz','Lin','Becker','Shah','Romero','Price','Wells','Cruz','Fischer','Chen','Alvarez','Tanaka'];
const groups = ['Maya’s family', 'Theo’s family', 'College friends', 'Work friends', 'Family friends'];
const guests = []; let gi = 0;
const rnd = (() => { let h = 7; return () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648; })();
for (let i = 0; i < 44; i++) {
  const r = rnd(); const side = i % 2 ? 'Theo' : 'Maya';
  const g = { id: 'g' + (++gi), name: `${first[i]} ${last[i % last.length]}`, side, group: i % 5 < 2 ? groups[side === 'Maya' ? 0 : 1] : groups[i % 5], rsvp: r < .62 ? 'yes' : r < .72 ? 'no' : 'pending',
    plusOne: rnd() < .3 && i <= 36, meal: ['beef','fish','veg','beef','fish'][i % 5], diet: i % 9 === 0 ? 'Gluten-free' : i % 13 === 0 ? 'Nut allergy' : i % 11 === 0 ? 'Vegan' : '', table: null, email: `${first[i].toLowerCase()}@example.com` };
  if (i > 36) g.meal = 'kids';
  guests.push(g);
}
const tables = [
  { id: 'T0', name: 'Sweetheart', seats: 2, shape: 'rect' },
  ...Array.from({ length: 8 }, (_, i) => ({ id: 'T' + (i + 1), name: 'Table ' + (i + 1), seats: 8, shape: 'round' }))
];
// pre-seat some confirmed guests
guests.filter(g => g.rsvp === 'yes').slice(0, 14).forEach((g, i) => g.table = 'T' + (1 + Math.floor(i / 5)));

const catering = {
  vendor: 'Smoke & Sage Catering', style: 'Family-style', perGuest: 96, serviceFee: 0.2, taxRate: 0.0825,
  courses: [
    { id: 'c1', course: 'Passed bites', pick: 3, options: ['Smoked brisket sliders', 'Burrata crostini with peach', 'Elote cups', 'Tuna tostada', 'Mushroom empanada'], chosen: ['Burrata crostini with peach', 'Elote cups', 'Mushroom empanada'] },
    { id: 'c2', course: 'Salad', pick: 1, options: ['Little gem with green goddess', 'Heirloom tomato and stone fruit', 'Charred broccolini and citrus'], chosen: ['Heirloom tomato and stone fruit'] },
    { id: 'c3', course: 'Mains', pick: 2, options: ['Oak-smoked beef tenderloin', 'Gulf redfish with lemon brown butter', 'Herb roasted chicken', 'Wild mushroom risotto (vegetarian)'], chosen: ['Oak-smoked beef tenderloin', 'Gulf redfish with lemon brown butter'] },
    { id: 'c4', course: 'Late night', pick: 1, options: ['Breakfast tacos', 'Mini kolaches', 'Queso and chips'], chosen: [] }
  ],
  tasting: { date: '2027-01-08', notes: '' }
};

const timeline = [
  { t: '11:00 am', what: 'Vendors load in, rentals and florals', who: 'Jess + vendors' },
  { t: '1:00 pm', what: 'Hair and makeup finish', who: 'Glow Room ATX' },
  { t: '2:30 pm', what: 'First look by the oak grove', who: 'Hazel & Field' },
  { t: '3:15 pm', what: 'Family photos', who: 'Hazel & Field' },
  { t: '4:30 pm', what: 'Guests arrive, shuttles from the hotel', who: 'Lone Star Shuttles' },
  { t: '5:00 pm', what: 'Ceremony on the meadow', who: 'Officiant, band trio' },
  { t: '5:30 pm', what: 'Cocktail hour and passed bites', who: 'Smoke & Sage' },
  { t: '6:45 pm', what: 'Grand entrance and dinner', who: 'Simone + band' },
  { t: '8:00 pm', what: 'First dance, toasts, cake', who: 'The Blue Hour Band' },
  { t: '10:15 pm', what: 'Late-night tacos', who: 'Smoke & Sage' },
  { t: '10:45 pm', what: 'Sparkler exit', who: 'Jess' }
];

const messages = [
  { id: 'm1', from: 'Simone Achebe', role: 'planner', t: '2026-12-15T15:20:00', text: 'Big week! Smoke & Sage held January 8 for your tasting. Bring your parents if you want a second opinion on the brisket.' },
  { id: 'm2', from: 'Maya Chen', role: 'couple', t: '2026-12-15T18:02:00', text: 'Yay! Theo’s mom is coming. Can we ask about a vegan main too?' },
  { id: 'm3', from: 'Simone Achebe', role: 'planner', t: '2026-12-16T09:11:00', text: 'Already on it, they’ll bring the mushroom risotto. Also, Wild Iris sent proposal v2 with the meadow aisle. It’s in Documents.' },
  { id: 'm4', from: 'Jess Holloway', role: 'planner', t: '2026-12-17T13:40:00', text: 'Hi both! I’m your day-of coordinator. I’ll start the run of show in the spring, so add any must-have moments to the timeline page.' }
];

const documents = [
  { id: 'd1', name: 'Linen & Lark planning agreement.pdf', type: 'contract', size: '412 KB', updated: '2026-11-02', by: 'Simone Achebe', signed: true },
  { id: 'd2', name: 'Cypress Hollow venue contract.pdf', type: 'contract', size: '1.2 MB', updated: '2026-11-18', by: 'Maya Chen', signed: true },
  { id: 'd3', name: 'Wild Iris proposal v2.pdf', type: 'proposal', size: '3.4 MB', updated: '2026-12-16', by: 'Simone Achebe', signed: false },
  { id: 'd4', name: 'Smoke & Sage proposal.pdf', type: 'proposal', size: '860 KB', updated: '2026-12-10', by: 'Simone Achebe', signed: false },
  { id: 'd5', name: 'Mood board, final.pdf', type: 'design', size: '9.8 MB', updated: '2026-12-04', by: 'Simone Achebe', signed: false },
  { id: 'd6', name: 'Hazel & Field contract.pdf', type: 'contract', size: '540 KB', updated: '2026-11-21', by: 'Theo Alvarez', signed: true },
  { id: 'd7', name: 'Floor plan draft.pdf', type: 'design', size: '1.1 MB', updated: '2026-12-12', by: 'Jess Holloway', signed: false }
];

const SEED = { couple, budget, vendors, invoices, tasks, events, guests, tables, catering, timeline, messages, documents, settings: { autopay: false } };

const subs = {};
const LL = window.LL = {
  seed: SEED,
  get(k) { try { const v = localStorage.getItem(KEY(k)); if (v) return JSON.parse(v); } catch (e) {} return structuredClone(SEED[k]); },
  set(k, v) { try { localStorage.setItem(KEY(k), JSON.stringify(v)); } catch (e) {} (subs[k] || []).forEach(f => f(v)); },
  update(k, fn) { const v = LL.get(k); const r = fn(v); LL.set(k, r === undefined ? v : r); return LL.get(k); },
  on(k, f) { (subs[k] = subs[k] || []).push(f); },
  reset() { Object.keys(localStorage).filter(x => x.startsWith('ll:')).forEach(x => localStorage.removeItem(x)); try { localStorage.setItem(KEY('v'), V); } catch (e) {} },
  // helpers
  money(n, cents) { return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }); },
  date(iso, opts) { return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-US', opts || { month: 'short', day: 'numeric', year: 'numeric' }); },
  // The demo is frozen on Dec 18, 2026 so countdowns and due dates always read the same.
  today() { return new Date('2026-12-18T12:00:00'); },
  daysUntil(iso) { return Math.round((new Date(iso + 'T12:00:00') - LL.today()) / 864e5); },
  // money status for a due date: paid | overdue | soon (<=30 days) | upcoming
  dueStatus(iso, paid) { if (paid) return 'paid'; if (!iso) return 'none'; const d = LL.daysUntil(iso); return d < 0 ? 'overdue' : d <= 30 ? 'soon' : 'upcoming'; },
  confirmedGuests() { const g = LL.get('guests'); return g.filter(x => x.rsvp === 'yes').reduce((n, x) => n + 1 + (x.plusOne ? 1 : 0), 0); }
};
// version check / first seed
try { if (localStorage.getItem(KEY('v')) != V) LL.reset(); } catch (e) {}
// sync across tabs
addEventListener('storage', e => { if (e.key && e.key.startsWith('ll:')) { const k = e.key.slice(3); (subs[k] || []).forEach(f => f(LL.get(k))); } });
})();
