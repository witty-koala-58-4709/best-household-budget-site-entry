/* Hearth & Ledger — a household budget manager that lives entirely in your browser.
   Vanilla JavaScript, no libraries. Data is kept in localStorage on this device only. */
'use strict';

/* ---------------- categories ---------------- */

var EXPENSE_CATEGORIES = [
  { name: 'Groceries',      color: '#2e7d4f', badge: 'G' },
  { name: 'Rent & Housing', color: '#38618c', badge: 'R' },
  { name: 'Utilities',      color: '#c98f1b', badge: 'U' },
  { name: 'Dining Out',     color: '#b4551f', badge: 'D' },
  { name: 'Transport',      color: '#2a7f7f', badge: 'T' },
  { name: 'Entertainment',  color: '#6d4c7d', badge: 'E' },
  { name: 'Health',         color: '#a83a4a', badge: 'H' },
  { name: 'Shopping',       color: '#8a6d1d', badge: 'S' },
  { name: 'Subscriptions',  color: '#4a6741', badge: 'S' },
  { name: 'Household',      color: '#7a4a21', badge: 'H' },
  { name: 'Other',          color: '#6f6a5e', badge: 'O' }
];
var INCOME_CATEGORIES = [
  { name: 'Salary',        color: '#2e7d4f', badge: 'S' },
  { name: 'Freelance',     color: '#38618c', badge: 'F' },
  { name: 'Other Income',  color: '#6f6a5e', badge: 'O' }
];

function categoryInfo(name) {
  var all = EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES);
  for (var i = 0; i < all.length; i++) if (all[i].name === name) return all[i];
  return { name: name, color: '#6f6a5e', badge: '?' };
}

/* ---------------- small helpers ---------------- */

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function money(n) {
  var sign = n < 0 ? '-$' : '$';
  return sign + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function moneyShort(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayISO() { return isoDate(new Date()); }
function monthKeyOf(dateStr) { return dateStr.slice(0, 7); }
function currentMonthKey() { return todayISO().slice(0, 7); }
function monthLabel(key) {
  var names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return names[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(0, 4);
}
function shiftMonthKey(key, delta) {
  var y = Number(key.slice(0, 4)), m = Number(key.slice(5, 7)) - 1 + delta;
  var d = new Date(y, m, 1);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
}
function prettyDate(dateStr) {
  var names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var d = new Date(Number(dateStr.slice(0, 4)), Number(dateStr.slice(5, 7)) - 1, Number(dateStr.slice(8, 10)));
  return days[d.getDay()] + ' ' + d.getDate() + ' ' + names[d.getMonth()];
}
function prettyShort(dateStr) {
  var names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return Number(dateStr.slice(8, 10)) + ' ' + names[Number(dateStr.slice(5, 7)) - 1] + ' ' + dateStr.slice(0, 4);
}

/* ---------------- storage ---------------- */

var STORE_KEY = 'hearthLedger.v1';
var store = {
  load: function () {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },
  save: function (state) {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep running in memory */ }
  }
};

/* ---------------- seed data ----------------
   Built relative to today so the current month always has a real story to tell:
   a salary, the rent, the weekly shop, the small pleasures. Amounts are fixed
   patterns (no randomness) so the books read the same on every first run. */

function seedState() {
  var tx = [];
  var n = 0;
  function add(monthsAgo, day, type, category, desc, amount) {
    var now = new Date();
    var d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day);
    if (d > now) return; /* never book the future */
    n += 1;
    tx.push({ id: 'seed-' + n, date: isoDate(d), type: type, category: category, desc: desc, amount: amount });
  }

  for (var m = 0; m < 3; m++) {
    var v = m; /* small per-month variation index */
    add(m, 1, 'income', 'Salary', 'Brightpath Studio — monthly salary', 4850);
    add(m, 2, 'expense', 'Rent & Housing', 'Rent — 14 Maple Court', 1650);
    add(m, 3, 'expense', 'Groceries', 'Weekly shop — Corner Market', [128.40, 121.75, 132.10][v]);
    add(m, 5, 'expense', 'Dining Out', 'Pizza night at Forno Bravo', [46.50, 52.00, 43.25][v]);
    add(m, 6, 'expense', 'Transport', 'Monthly transit pass', 34);
    add(m, 7, 'expense', 'Groceries', 'Farmers market — vegetables & eggs', [58.20, 61.40, 55.85][v]);
    add(m, 8, 'expense', 'Transport', 'Fuel — Shell on Route 9', [52.30, 48.90, 55.10][v]);
    add(m, 9, 'expense', 'Utilities', 'Electric bill — Northgrid Power', [118.60, 104.35, 96.80][v]);
    add(m, 10, 'expense', 'Subscriptions', 'Streambox subscription', 16.99);
    add(m, 11, 'expense', 'Groceries', 'Weekly shop — Corner Market', [119.85, 126.30, 117.45][v]);
    add(m, 12, 'income', 'Freelance', 'Freelance design — Willow Bakery website', [640, 520, 455][v]);
    add(m, 13, 'expense', 'Dining Out', 'Lunch with Priya — Noodle House', [28.75, 31.20, 26.40][v]);
    add(m, 14, 'expense', 'Entertainment', 'Cinema — two tickets & popcorn', [32.00, 32.00, 28.50][v]);
    add(m, 15, 'expense', 'Groceries', 'Bakery & deli run', [43.60, 39.95, 47.10][v]);
    add(m, 16, 'expense', 'Utilities', 'Water bill — City Utilities', [52.40, 49.85, 47.30][v]);
    add(m, 17, 'expense', 'Subscriptions', 'Music streaming — family plan', 10.99);
    add(m, 18, 'expense', 'Health', 'Pharmacy — prescriptions & vitamins', [34.20, 41.55, 23.80][v]);
    add(m, 19, 'expense', 'Groceries', 'Weekly shop — Corner Market', [134.25, 118.60, 129.95][v]);
    add(m, 20, 'expense', 'Utilities', 'Internet — Fastlane Broadband', 65);
    add(m, 21, 'expense', 'Dining Out', 'Sunday brunch — The Copper Pan', [58.40, 64.10, 51.75][v]);
    add(m, 22, 'expense', 'Utilities', 'Mobile phone — Bright Mobile', 45);
    add(m, 23, 'expense', 'Groceries', 'Top-up shop — milk, fruit, rice', [37.85, 42.30, 35.60][v]);
    add(m, 24, 'expense', 'Transport', 'Fuel — Shell on Route 9', [47.65, 51.20, 44.85][v]);
    add(m, 25, 'expense', 'Entertainment', 'Bookshop — two paperbacks', [24.50, 29.99, 21.75][v]);
    add(m, 26, 'expense', 'Household', 'Cleaning supplies & lightbulbs', [19.45, 23.10, 17.85][v]);
    add(m, 27, 'expense', 'Groceries', 'Weekly shop — Corner Market', [122.70, 131.15, 124.50][v]);
  }
  /* a few one-offs that give the three months their own character */
  add(0, 4, 'expense', 'Shopping', 'Winter boots — Hartley Shoes', 89.99);
  add(0, 15, 'expense', 'Health', 'Dentist — check-up & clean', 120);
  add(1, 8, 'expense', 'Shopping', 'Birthday gift for Mum', 64.50);
  add(1, 19, 'expense', 'Household', 'New kettle — BrightHome', 42.99);
  add(2, 6, 'expense', 'Shopping', 'School supplies for the kids', 73.25);
  add(2, 21, 'income', 'Other Income', 'Sold the old bicycle', 150);

  var budgets = {
    'Groceries': 550, 'Rent & Housing': 1650, 'Utilities': 320, 'Dining Out': 220,
    'Transport': 180, 'Entertainment': 120, 'Health': 150, 'Shopping': 200,
    'Subscriptions': 60, 'Household': 120, 'Other': 80
  };

  var now = new Date();
  function futureMonth(addMonths) {
    var d = new Date(now.getFullYear(), now.getMonth() + addMonths, 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  var goals = [
    { id: 'goal-1', name: 'Emergency fund', target: 10000, saved: 6350, by: futureMonth(14) },
    { id: 'goal-2', name: 'Holiday in the Lakes', target: 2400, saved: 1150, by: futureMonth(5) },
    { id: 'goal-3', name: 'Garden renovation', target: 3200, saved: 480, by: futureMonth(9) },
    { id: 'goal-4', name: 'New laptop', target: 1500, saved: 1500, by: futureMonth(1) }
  ];

  return { transactions: tx, budgets: budgets, goals: goals };
}

var state = store.load();
if (!state || !state.transactions) {
  state = seedState();
  store.save(state);
}
function persist() { store.save(state); }

/* ---------------- queries ---------------- */

function txInMonth(key) {
  return state.transactions.filter(function (t) { return monthKeyOf(t.date) === key; });
}
function sums(list) {
  var income = 0, expense = 0;
  list.forEach(function (t) { if (t.type === 'income') income += t.amount; else expense += t.amount; });
  return { income: income, expense: expense, net: income - expense };
}
function spentByCategory(key) {
  var out = {};
  txInMonth(key).forEach(function (t) {
    if (t.type === 'expense') out[t.category] = (out[t.category] || 0) + t.amount;
  });
  return out;
}
function sortedTx(list) {
  return list.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.id < b.id ? 1 : -1;
  });
}

/* ---------------- shared fragments ---------------- */

function progressBar(pct, status) {
  var w = Math.max(0, Math.min(100, pct));
  var cls = status === 'over' ? 'over' : (status === 'warn' ? 'warn' : '');
  return '<div class="progress" role="progressbar" aria-valuenow="' + Math.round(pct) + '" aria-valuemin="0" aria-valuemax="100"><i class="' + cls + '" style="width:' + w + '%"></i></div>';
}
function budgetStatus(spent, budget) {
  if (budget <= 0) return 'none';
  var pct = spent / budget * 100;
  if (pct > 100) return 'over';
  if (pct >= 85) return 'warn';
  return 'ok';
}
function txRow(t) {
  var info = categoryInfo(t.category);
  var sign = t.type === 'income' ? '+' : '−';
  return '<li class="tx-row">' +
    '<span class="tx-badge" style="background:' + info.color + '" aria-hidden="true">' + esc(info.badge) + '</span>' +
    '<span class="tx-main"><span class="tx-desc">' + esc(t.desc) + '</span>' +
    '<span class="tx-meta" style="display:block">' + esc(t.category) + ' · ' + prettyShort(t.date) + '</span></span>' +
    '<span class="tx-amount ' + t.type + '">' + sign + money(t.amount).slice(0) + '</span>' +
    '<button class="tx-delete" data-delete="' + esc(t.id) + '" title="Delete this transaction" aria-label="Delete ' + esc(t.desc) + '">×</button>' +
    '</li>';
}

/* ---------------- dashboard ---------------- */

function donutSVG(byCat, total) {
  var entries = Object.keys(byCat).map(function (k) { return { name: k, value: byCat[k] }; })
    .sort(function (a, b) { return b.value - a.value; });
  if (total <= 0 || entries.length === 0) {
    return '<p class="chart-empty">No spending recorded this month yet. Add a transaction and the picture will fill in.</p>';
  }
  var R = 70, C = 2 * Math.PI * R, acc = 0, circles = '';
  entries.forEach(function (e) {
    var frac = e.value / total;
    var dash = Math.max(frac * C - 2.5, 1);
    circles += '<circle cx="90" cy="90" r="' + R + '" fill="none" stroke="' + categoryInfo(e.name).color +
      '" stroke-width="26" stroke-dasharray="' + dash.toFixed(1) + ' ' + (C - dash).toFixed(1) +
      '" stroke-dashoffset="' + (-acc * C).toFixed(1) + '" transform="rotate(-90 90 90)"/>';
    acc += frac;
  });
  var svg = '<svg class="donut" width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Donut chart of spending by category">' +
    circles +
    '<text x="90" y="86" text-anchor="middle" font-size="19" font-weight="700" fill="#33302a">' + moneyShort(total) + '</text>' +
    '<text x="90" y="106" text-anchor="middle" font-size="12" fill="#6f6a5e">spent</text></svg>';
  var legend = '<ul class="legend">' + entries.map(function (e) {
    var pct = (e.value / total * 100).toFixed(1);
    return '<li><span class="swatch" style="background:' + categoryInfo(e.name).color + '"></span>' + esc(e.name) +
      '<span class="legend-amt">' + money(e.value) + '</span><span class="legend-pct">' + pct + '%</span></li>';
  }).join('') + '</ul>';
  return '<div class="chart-wrap">' + svg + legend + '</div>';
}

function viewDashboard() {
  var key = currentMonthKey();
  var s = sums(txInMonth(key));
  var prev = sums(txInMonth(shiftMonthKey(key, -1)));
  var rate = s.income > 0 ? Math.max(0, (s.income - s.expense) / s.income * 100) : 0;
  var diff = prev.expense - s.expense;
  var diffNote = prev.expense === 0 ? 'Your first full month of tracking is under way.'
    : (diff >= 0 ? moneyShort(diff) + ' less than last month — nicely done.'
                 : moneyShort(-diff) + ' more than last month so far.');
  var byCat = spentByCategory(key);
  var recent = sortedTx(state.transactions).slice(0, 6);

  var budgetRows = Object.keys(state.budgets).map(function (cat) {
    var spent = byCat[cat] || 0, budget = state.budgets[cat];
    return { cat: cat, spent: spent, budget: budget, pct: budget > 0 ? spent / budget * 100 : 0 };
  }).filter(function (r) { return r.budget > 0; })
    .sort(function (a, b) { return b.pct - a.pct; })
    .slice(0, 5)
    .map(function (r) {
      var st = budgetStatus(r.spent, r.budget);
      var note = st === 'over' ? '<span class="status-over">' + money(r.spent - r.budget) + ' over</span>'
        : '<span class="' + (st === 'warn' ? 'status-warn' : 'status-ok') + '">' + money(r.budget - r.spent) + ' left</span>';
      return '<div class="budget-row"><div class="budget-top"><span class="cat-name">' + esc(r.cat) + '</span>' +
        '<span class="figures"><strong>' + money(r.spent) + '</strong> of ' + money(r.budget) + ' · ' + note + '</span></div>' +
        progressBar(r.pct, st) + '</div>';
    }).join('');

  var goalsTotal = state.goals.reduce(function (a, g) { return a + g.saved; }, 0);

  return '' +
  '<div class="page-head"><h1>' + monthLabel(key) + ' at a glance</h1>' +
  '<p>Welcome back. Here is where the household money stands this month — every figure below comes straight from your ledger.</p></div>' +
  '<div class="grid cards">' +
    '<div class="card stat-card"><div class="stat-label">Income</div><div class="stat-value income">' + money(s.income) + '</div><div class="stat-note">Salary &amp; freelance received</div></div>' +
    '<div class="card stat-card"><div class="stat-label">Spending</div><div class="stat-value expense">' + money(s.expense) + '</div><div class="stat-note">' + diffNote + '</div></div>' +
    '<div class="card stat-card"><div class="stat-label">Balance</div><div class="stat-value">' + money(s.net) + '</div><div class="stat-note">What is left of this month’s income</div></div>' +
    '<div class="card stat-card"><div class="stat-label">Savings rate</div><div class="stat-value">' + rate.toFixed(1) + '%</div><div class="stat-note">' + money(goalsTotal) + ' saved toward goals so far</div></div>' +
  '</div>' +
  '<div class="grid two section-gap">' +
    '<section class="card"><h2>Spending by category</h2>' + donutSVG(byCat, s.expense) + '</section>' +
    '<section class="card"><h2>Budget progress</h2>' + (budgetRows || '<p class="empty-note">No budgets set yet.</p>') +
      '<p style="margin:14px 0 0"><a href="#/budgets">See all budgets →</a></p></section>' +
  '</div>' +
  '<section class="card section-gap"><h2>Recent activity</h2>' +
    (recent.length ? '<ul class="tx-list">' + recent.map(txRow).join('') + '</ul>' : '<p class="empty-note">Nothing here yet.</p>') +
    '<p style="margin:14px 0 0"><a href="#/transactions">See all transactions →</a></p></section>';
}

/* ---------------- transactions ---------------- */

var ui = {
  view: 'dashboard',
  txMonth: currentMonthKey(),
  txCategory: 'all',
  formType: 'expense'
};

function categoryOptions(type, selected) {
  var cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return cats.map(function (c) {
    return '<option value="' + esc(c.name) + '"' + (c.name === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>';
  }).join('');
}

function viewTransactions() {
  var key = ui.txMonth;
  var monthTx = txInMonth(key);
  var shown = monthTx.filter(function (t) { return ui.txCategory === 'all' || t.category === ui.txCategory; });
  var s = sums(shown);
  var allCount = sums(monthTx);

  var grouped = '';
  var lastDay = '';
  sortedTx(shown).forEach(function (t) {
    if (t.date !== lastDay) { grouped += '<h3 class="day-heading">' + prettyDate(t.date) + '</h3>'; lastDay = t.date; }
    grouped += txRow(t);
  });
  if (!grouped) grouped = '<p class="empty-note">No transactions match this view. Try another month or category — or add the first one with the form.</p>';

  var filterCats = EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES).map(function (c) {
    return '<option value="' + esc(c.name) + '"' + (ui.txCategory === c.name ? ' selected' : '') + '>' + esc(c.name) + '</option>';
  }).join('');
  var atCurrent = key >= currentMonthKey();

  return '' +
  '<div class="page-head"><h1>Transactions</h1><p>Every penny in and out, month by month. Adding and deleting here updates your dashboard, budgets and reports straight away.</p></div>' +
  '<div class="summary-strip"><span class="big">' + shown.length + ' shown</span>' +
    '<span>In <strong class="pos">' + money(s.income) + '</strong></span>' +
    '<span>Out <strong>' + money(s.expense) + '</strong></span>' +
    '<span>Net <strong class="' + (s.net >= 0 ? 'pos' : 'neg') + '">' + money(s.net) + '</strong></span>' +
    '<span class="muted">(' + monthTx.length + ' transactions in ' + monthLabel(key) + ' altogether)</span></div>' +
  '<div class="grid two">' +
    '<section class="card">' +
      '<div class="toolbar">' +
        '<div class="month-nav"><button class="btn ghost icon" id="txPrev" aria-label="Previous month">‹</button>' +
        '<span class="month-label">' + monthLabel(key) + '</span>' +
        '<button class="btn ghost icon" id="txNext" aria-label="Next month"' + (atCurrent ? ' disabled style="opacity:.45"' : '') + '>›</button></div>' +
        '<span class="spacer"></span>' +
        '<label class="muted" for="txFilter">Category</label>' +
        '<select id="txFilter" class="inline"><option value="all"' + (ui.txCategory === 'all' ? ' selected' : '') + '>All categories</option>' + filterCats + '</select>' +
      '</div>' +
      '<div>' + grouped + '</div>' +
    '</section>' +
    '<section class="card"><h2>Add a transaction</h2>' +
      '<form id="txForm">' +
        '<div class="seg" role="group" aria-label="Type" style="margin-bottom:14px">' +
          '<button type="button" id="segExpense" class="' + (ui.formType === 'expense' ? 'on-expense' : '') + '">Expense</button>' +
          '<button type="button" id="segIncome" class="' + (ui.formType === 'income' ? 'on-income' : '') + '">Income</button>' +
        '</div>' +
        '<label class="field"><span>Date</span><input type="date" id="fDate" required value="' + todayISO() + '" max="' + todayISO() + '"></label>' +
        '<label class="field"><span>Description</span><input type="text" id="fDesc" required maxlength="80" placeholder="e.g. Weekly shop — Corner Market"></label>' +
        '<label class="field"><span>Category</span><select id="fCategory">' + categoryOptions(ui.formType) + '</select></label>' +
        '<label class="field"><span>Amount ($)</span><input type="number" id="fAmount" required min="0.01" step="0.01" placeholder="0.00"></label>' +
        '<div class="form-actions"><button class="btn" type="submit">Add transaction</button></div>' +
        '<p class="form-note">Saved on this device only. This month’s ledger so far: ' + money(allCount.income) + ' in, ' + money(allCount.expense) + ' out.</p>' +
      '</form>' +
    '</section>' +
  '</div>';
}

/* ---------------- budgets ---------------- */

function viewBudgets() {
  var key = currentMonthKey();
  var byCat = spentByCategory(key);
  var cats = EXPENSE_CATEGORIES.map(function (c) { return c.name; });
  var rows = cats.map(function (cat) {
    var spent = byCat[cat] || 0;
    var budget = state.budgets[cat] || 0;
    var st = budgetStatus(spent, budget);
    var pct = budget > 0 ? spent / budget * 100 : 0;
    var statusHtml;
    if (budget <= 0) statusHtml = '<span class="muted">No budget set</span>';
    else if (st === 'over') statusHtml = '<span class="status-over">' + money(spent - budget) + ' over budget</span>';
    else if (st === 'warn' && spent >= budget) statusHtml = '<span class="status-warn">' + money(budget - spent) + ' left — right on budget</span>';
    else if (st === 'warn') statusHtml = '<span class="status-warn">' + money(budget - spent) + ' left — nearly there</span>';
    else statusHtml = '<span class="status-ok">' + money(budget - spent) + ' left</span>';
    return '<div class="budget-row">' +
      '<div class="budget-top"><span class="cat-name"><span class="swatch" style="display:inline-block;width:13px;height:13px;border-radius:4px;background:' + categoryInfo(cat).color + '"></span>' + esc(cat) + '</span>' +
      '<span class="figures"><strong>' + money(spent) + '</strong> spent · ' + statusHtml + '</span></div>' +
      progressBar(pct, st) +
      '<div class="budget-edit"><label class="of-label" for="b-' + esc(cat) + '">Monthly budget $</label>' +
      '<input type="number" id="b-' + esc(cat) + '" min="0" step="1" value="' + (budget || '') + '" placeholder="0">' +
      '<button class="btn ghost small" data-save-budget="' + esc(cat) + '">Save</button>' +
      (budget > 0 ? '<span class="of-label">' + Math.round(pct) + '% used</span>' : '') +
      '</div></div>';
  }).join('');

  var totalBudget = Object.keys(state.budgets).reduce(function (a, k) { return a + (state.budgets[k] || 0); }, 0);
  var totalSpent = Object.keys(byCat).reduce(function (a, k) { return a + byCat[k]; }, 0);

  return '' +
  '<div class="page-head"><h1>Budgets — ' + monthLabel(key) + '</h1>' +
  '<p>A monthly plan for each kind of spending. Bars fill as the month goes on; amber means you are close, red means the pot is empty. Change any amount and press Save — it sticks.</p></div>' +
  '<div class="summary-strip"><span class="big">' + money(totalSpent) + ' spent</span><span>of</span><span class="big">' + money(totalBudget) + ' budgeted</span>' +
  '<span class="muted">across all categories this month</span></div>' +
  '<section class="card">' + rows + '</section>';
}

/* ---------------- goals ---------------- */

function viewGoals() {
  var rows = state.goals.map(function (g) {
    var pct = g.target > 0 ? g.saved / g.target * 100 : 0;
    var done = g.saved >= g.target;
    var remaining = Math.max(0, g.target - g.saved);
    return '<div class="goal-row">' +
      '<div class="goal-top"><h3>' + esc(g.name) + '</h3>' +
      '<span class="goal-figures"><strong>' + money(g.saved) + '</strong> of ' + money(g.target) + '</span></div>' +
      '<p class="goal-meta">' + (done ? 'Target reached — well saved.' : money(remaining) + ' to go · aiming for ' + monthLabel(g.by + '-01')) + '</p>' +
      progressBar(pct, done ? 'ok' : '') +
      (done
        ? '<p style="margin-top:10px"><span class="goal-done">Fully funded</span> <button class="btn ghost small" data-delete-goal="' + esc(g.id) + '">Remove goal</button></p>'
        : '<div class="goal-fund"><label class="muted" for="fund-' + esc(g.id) + '">Add $</label>' +
          '<input type="number" id="fund-' + esc(g.id) + '" min="1" step="1" placeholder="50">' +
          '<button class="btn small" data-fund="' + esc(g.id) + '">Add funds</button>' +
          '<button class="btn ghost small" data-delete-goal="' + esc(g.id) + '">Remove goal</button></div>') +
      '</div>';
  }).join('');

  var totalSaved = state.goals.reduce(function (a, g) { return a + g.saved; }, 0);
  var totalTarget = state.goals.reduce(function (a, g) { return a + g.target; }, 0);

  return '' +
  '<div class="page-head"><h1>Savings goals</h1><p>The things the household is putting money aside for. Add funds whenever there is a little spare — small and often beats big and rare.</p></div>' +
  '<div class="summary-strip"><span class="big">' + money(totalSaved) + ' saved</span><span>toward</span><span class="big">' + money(totalTarget) + '</span><span class="muted">across ' + state.goals.length + ' goals</span></div>' +
  '<div class="grid two">' +
    '<section class="card">' + (rows || '<p class="empty-note">No goals yet — start the first one with the form.</p>') + '</section>' +
    '<section class="card"><h2>Start a new goal</h2>' +
      '<form id="goalForm">' +
        '<label class="field"><span>What are you saving for?</span><input type="text" id="gName" required maxlength="60" placeholder="e.g. Summer holiday"></label>' +
        '<div class="form-grid">' +
          '<label class="field"><span>Target amount ($)</span><input type="number" id="gTarget" required min="1" step="1" placeholder="1000"></label>' +
          '<label class="field"><span>Already saved ($)</span><input type="number" id="gSaved" min="0" step="1" value="0"></label>' +
        '</div>' +
        '<label class="field"><span>Target month</span><input type="month" id="gBy" required value="' + shiftMonthKey(currentMonthKey(), 6) + '"></label>' +
        '<div class="form-actions"><button class="btn" type="submit">Create goal</button></div>' +
      '</form>' +
    '</section>' +
  '</div>';
}

/* ---------------- reports ---------------- */

function barChartSVG(months) {
  /* months: [{label, income, expense}] — grouped bars, income green, spending berry */
  var max = 1;
  months.forEach(function (m) { max = Math.max(max, m.income, m.expense); });
  var W = 660, H = 250, base = 205, chartH = 165, groupW = W / months.length, barW = 52;
  var parts = '';
  parts += '<line x1="30" y1="' + base + '" x2="' + (W - 10) + '" y2="' + base + '" stroke="#e4dac8" stroke-width="2"/>';
  months.forEach(function (m, i) {
    var cx = 30 + groupW * i + groupW / 2;
    var ih = m.income / max * chartH, eh = m.expense / max * chartH;
    parts += '<rect x="' + (cx - barW - 6) + '" y="' + (base - ih) + '" width="' + barW + '" height="' + ih + '" rx="5" fill="#2e7d4f"/>';
    parts += '<rect x="' + (cx + 6) + '" y="' + (base - eh) + '" width="' + barW + '" height="' + eh + '" rx="5" fill="#a83a4a"/>';
    parts += '<text class="bar-value" x="' + (cx - barW / 2 - 6) + '" y="' + (base - ih - 7) + '" text-anchor="middle">' + moneyShort(m.income) + '</text>';
    parts += '<text class="bar-value" x="' + (cx + barW / 2 + 6) + '" y="' + (base - eh - 7) + '" text-anchor="middle">' + moneyShort(m.expense) + '</text>';
    parts += '<text class="bar-label" x="' + cx + '" y="' + (base + 22) + '" text-anchor="middle">' + esc(m.label) + '</text>';
  });
  parts += '<rect x="30" y="8" width="13" height="13" rx="3" fill="#2e7d4f"/><text class="bar-label" x="50" y="19">Income</text>';
  parts += '<rect x="120" y="8" width="13" height="13" rx="3" fill="#a83a4a"/><text class="bar-label" x="140" y="19">Spending</text>';
  return '<svg class="bar-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Bar chart of income and spending for the last three months">' + parts + '</svg>';
}

function viewReports() {
  var keys = [shiftMonthKey(currentMonthKey(), -2), shiftMonthKey(currentMonthKey(), -1), currentMonthKey()];
  var months = keys.map(function (k) {
    var s = sums(txInMonth(k));
    return { key: k, label: monthLabel(k), income: s.income, expense: s.expense, net: s.net };
  });
  var monthRows = months.map(function (m) {
    var rate = m.income > 0 ? Math.max(0, m.net / m.income * 100) : 0;
    return '<tr><td>' + m.label + '</td><td class="pos">' + money(m.income) + '</td><td>' + money(m.expense) + '</td>' +
      '<td class="' + (m.net >= 0 ? 'pos' : 'neg') + '">' + money(m.net) + '</td><td>' + rate.toFixed(1) + '%</td></tr>';
  }).join('');
  var ti = months.reduce(function (a, m) { return a + m.income; }, 0);
  var te = months.reduce(function (a, m) { return a + m.expense; }, 0);

  var key = currentMonthKey();
  var byCat = spentByCategory(key);
  var prevCat = spentByCategory(shiftMonthKey(key, -1));
  var total = sums(txInMonth(key)).expense;
  var catRows = Object.keys(byCat).map(function (cat) { return { cat: cat, amt: byCat[cat], prev: prevCat[cat] || 0 }; })
    .sort(function (a, b) { return b.amt - a.amt; })
    .map(function (r) {
      var share = total > 0 ? (r.amt / total * 100).toFixed(1) : '0.0';
      var d = r.amt - r.prev;
      var delta = r.prev === 0 && d !== 0 ? 'new' : (d === 0 ? '—' : (d > 0 ? '+' : '−') + money(Math.abs(d)).slice(0));
      return '<tr><td>' + esc(r.cat) + '</td><td>' + money(r.amt) + '</td><td>' + share + '%</td><td>' + money(r.prev) + '</td>' +
        '<td class="' + (d > 0 ? 'neg' : (d < 0 ? 'pos' : '')) + '">' + delta + '</td></tr>';
    }).join('');

  return '' +
  '<div class="page-head"><h1>Reports</h1><p>The last three months side by side, and where this month’s spending went compared with the one before.</p></div>' +
  '<section class="card"><h2>Income vs spending</h2>' + barChartSVG(months) + '</section>' +
  '<section class="card section-gap"><h2>Month by month</h2>' +
    '<table class="report"><thead><tr><th>Month</th><th>Income</th><th>Spending</th><th>Net</th><th>Saved</th></tr></thead><tbody>' +
    monthRows +
    '<tr class="total"><td>Three-month total</td><td>' + money(ti) + '</td><td>' + money(te) + '</td><td class="' + (ti - te >= 0 ? 'pos' : 'neg') + '">' + money(ti - te) + '</td><td>' + (ti > 0 ? Math.max(0, (ti - te) / ti * 100).toFixed(1) : '0.0') + '%</td></tr>' +
    '</tbody></table></section>' +
  '<section class="card section-gap"><h2>' + monthLabel(key) + ' by category</h2>' +
    '<table class="report"><thead><tr><th>Category</th><th>This month</th><th>Share</th><th>Last month</th><th>Change</th></tr></thead><tbody>' +
    (catRows || '<tr><td colspan="5" class="muted">No spending recorded this month.</td></tr>') +
    '</tbody></table></section>';
}

/* ---------------- rendering & wiring ---------------- */

var app = document.getElementById('app');
var VIEWS = { dashboard: viewDashboard, transactions: viewTransactions, budgets: viewBudgets, goals: viewGoals, reports: viewReports };

function render() {
  var view = VIEWS[ui.view] ? ui.view : 'dashboard';
  app.innerHTML = VIEWS[view]();
  document.querySelectorAll('.main-nav a').forEach(function (a) {
    a.classList.toggle('active', a.getAttribute('data-nav') === view);
  });
  wire(view);
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function wire(view) {
  document.querySelectorAll('[data-delete]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-delete');
      state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
      persist();
      render();
    });
  });

  if (view === 'transactions') {
    document.getElementById('txPrev').addEventListener('click', function () {
      ui.txMonth = shiftMonthKey(ui.txMonth, -1); render();
    });
    var next = document.getElementById('txNext');
    next.addEventListener('click', function () {
      if (ui.txMonth < currentMonthKey()) { ui.txMonth = shiftMonthKey(ui.txMonth, 1); render(); }
    });
    document.getElementById('txFilter').addEventListener('change', function (e) {
      ui.txCategory = e.target.value; render();
    });
    var segE = document.getElementById('segExpense'), segI = document.getElementById('segIncome');
    function setType(t) {
      ui.formType = t;
      segE.className = t === 'expense' ? 'on-expense' : '';
      segI.className = t === 'income' ? 'on-income' : '';
      document.getElementById('fCategory').innerHTML = categoryOptions(t);
    }
    segE.addEventListener('click', function () { setType('expense'); });
    segI.addEventListener('click', function () { setType('income'); });
    document.getElementById('txForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var date = document.getElementById('fDate').value;
      var desc = document.getElementById('fDesc').value.trim();
      var cat = document.getElementById('fCategory').value;
      var amt = parseFloat(document.getElementById('fAmount').value);
      if (!date || !desc || !(amt > 0)) return;
      state.transactions.push({
        id: 'tx-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36),
        date: date, type: ui.formType, category: cat, desc: desc, amount: Math.round(amt * 100) / 100
      });
      persist();
      ui.txMonth = monthKeyOf(date);
      ui.txCategory = 'all';
      render();
    });
  }

  if (view === 'budgets') {
    document.querySelectorAll('[data-save-budget]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-save-budget');
        var input = document.getElementById('b-' + cat);
        var val = parseFloat(input.value);
        if (isNaN(val) || val < 0) val = 0;
        state.budgets[cat] = Math.round(val);
        persist();
        render();
      });
    });
  }

  if (view === 'goals') {
    document.querySelectorAll('[data-fund]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-fund');
        var input = document.getElementById('fund-' + id);
        var amt = parseFloat(input.value);
        if (!(amt > 0)) { input.focus(); return; }
        state.goals.forEach(function (g) { if (g.id === id) g.saved = Math.round((g.saved + amt) * 100) / 100; });
        persist();
        render();
      });
    });
    document.querySelectorAll('[data-delete-goal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-delete-goal');
        state.goals = state.goals.filter(function (g) { return g.id !== id; });
        persist();
        render();
      });
    });
    document.getElementById('goalForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('gName').value.trim();
      var target = parseFloat(document.getElementById('gTarget').value);
      var saved = parseFloat(document.getElementById('gSaved').value) || 0;
      var by = document.getElementById('gBy').value;
      if (!name || !(target > 0) || !by) return;
      state.goals.push({
        id: 'goal-' + Date.now().toString(36),
        name: name, target: Math.round(target * 100) / 100,
        saved: Math.max(0, Math.round(saved * 100) / 100), by: by
      });
      persist();
      render();
    });
  }
}

/* ---------------- routing ---------------- */

function route() {
  var hash = window.location.hash.replace(/^#\/?/, '');
  ui.view = VIEWS[hash] ? hash : 'dashboard';
  render();
  document.getElementById('mainNav').classList.remove('open');
  document.getElementById('navToggle').setAttribute('aria-expanded', 'false');
}
window.addEventListener('hashchange', route);

document.getElementById('navToggle').addEventListener('click', function () {
  var nav = document.getElementById('mainNav');
  var open = nav.classList.toggle('open');
  this.setAttribute('aria-expanded', open ? 'true' : 'false');
  this.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});

route();
