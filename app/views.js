// Views for the Household Budget Book.
//
// Each function renders one page of the book into a string of HTML; main.js
// drops the string into the page and wires the controls afterwards. Charts
// are drawn as inline SVG built from the month's real figures — a donut of
// where the money went, bars for each category, and a six-month trend — so
// they work offline with no library and stay crisp at any size.

import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  budgetRowsForMonth,
  categoryById,
  formatDate,
  formatMoney,
  monthLabel,
  shiftMonth,
  summariseMonth,
} from './data.js';

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function entryRow(entry) {
  const cat = categoryById(entry.category);
  const amountPrefix = entry.type === 'income' ? '+' : '−';
  return `
    <li class="entry-row">
      <span class="entry-dot" style="background:${cat.color}"></span>
      <span class="entry-main">
        <span class="entry-note">${escapeHtml(entry.note)}</span>
        <span class="entry-meta">${cat.label} · ${formatDate(entry.date)}</span>
      </span>
      <span class="entry-amount ${entry.type === 'income' ? 'is-income' : 'is-expense'}">
        ${amountPrefix}${formatMoney(entry.amount)}
      </span>
      <button class="entry-delete" data-delete-entry="${entry.id}" title="Delete this entry" aria-label="Delete ${escapeHtml(entry.note)}">×</button>
    </li>`;
}

// A donut chart as SVG arcs. Segments are drawn as thick circles with
// stroke-dasharray offsets; a single full category degrades to one ring.
function donutChart(segments, total) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = segments
    .map((seg) => {
      const frac = total > 0 ? seg.value / total : 0;
      const dash = Math.max(frac * circumference - 2, 0);
      const el = `<circle cx="80" cy="80" r="${radius}" fill="none" stroke="${seg.color}"
        stroke-width="22" stroke-dasharray="${dash} ${circumference - dash}"
        stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"></circle>`;
      offset += frac * circumference;
      return el;
    })
    .join('');
  return `
    <svg class="donut" viewBox="0 0 160 160" role="img" aria-label="Spending by category">
      <circle cx="80" cy="80" r="${radius}" fill="none" stroke="#eceff3" stroke-width="22"></circle>
      ${arcs}
      <text x="80" y="76" text-anchor="middle" class="donut-total">${formatMoney(total)}</text>
      <text x="80" y="94" text-anchor="middle" class="donut-caption">spent</text>
    </svg>`;
}

export function dashboardView(book, monthKey) {
  const s = summariseMonth(book, monthKey);
  const rows = budgetRowsForMonth(book, monthKey);
  const savingsRate = s.income > 0 ? Math.max(0, Math.round((s.balance / s.income) * 100)) : 0;

  const expenseSegments = EXPENSE_CATEGORIES.map((cat) => ({
    label: cat.label,
    color: cat.color,
    value: s.byCategory.get(`expense:${cat.id}`) ?? 0,
  }))
    .filter((seg) => seg.value > 0)
    .sort((a, b) => b.value - a.value);

  const legend = expenseSegments
    .map(
      (seg) => `
      <li class="legend-row">
        <span class="entry-dot" style="background:${seg.color}"></span>
        <span class="legend-label">${seg.label}</span>
        <span class="legend-value">${formatMoney(seg.value)}</span>
        <span class="legend-pct">${s.spending > 0 ? Math.round((seg.value / s.spending) * 100) : 0}%</span>
      </li>`,
    )
    .join('');

  const alerts = rows
    .filter((r) => r.cap > 0 && r.ratio >= 0.8)
    .map((r) =>
      r.over
        ? `<li class="alert is-over"><strong>${r.category.label}</strong> is over budget by ${formatMoney(-r.left)}.</li>`
        : `<li class="alert is-near"><strong>${r.category.label}</strong> has ${formatMoney(r.left)} left of ${formatMoney(r.cap)}.</li>`,
    )
    .join('');

  const recent = s.entries.slice(0, 6).map(entryRow).join('');

  return `
  <section class="cards">
    <article class="card">
      <h3>Income</h3>
      <p class="card-figure is-income">${formatMoney(s.income)}</p>
      <p class="card-sub">${s.entries.filter((e) => e.type === 'income').length} payments in</p>
    </article>
    <article class="card">
      <h3>Spending</h3>
      <p class="card-figure is-expense">${formatMoney(s.spending)}</p>
      <p class="card-sub">${s.entries.filter((e) => e.type === 'expense').length} payments out</p>
    </article>
    <article class="card">
      <h3>Left over</h3>
      <p class="card-figure ${s.balance < 0 ? 'is-expense' : 'is-income'}">${formatMoney(s.balance)}</p>
      <p class="card-sub">of ${monthLabel(monthKey)}'s income</p>
    </article>
    <article class="card">
      <h3>Savings rate</h3>
      <p class="card-figure">${savingsRate}%</p>
      <p class="card-sub">kept of every dollar earned</p>
    </article>
  </section>

  <section class="panel-grid">
    <article class="panel">
      <h2>Where the money went</h2>
      <div class="donut-wrap">
        ${donutChart(expenseSegments, s.spending)}
        <ul class="legend">${legend || '<li class="empty-note">No spending recorded this month yet.</li>'}</ul>
      </div>
    </article>
    <article class="panel">
      <h2>Budget watch</h2>
      ${
        alerts
          ? `<ul class="alerts">${alerts}</ul>`
          : '<p class="empty-note">Nothing is close to its cap this month. Every category is under 80% of its budget.</p>'
      }
      <p class="panel-link"><a href="#/budgets">See all budgets →</a></p>
      <h2 class="panel-second-title">Recent activity</h2>
      <ul class="entry-list">${recent || '<li class="empty-note">No entries this month yet.</li>'}</ul>
      <p class="panel-link"><a href="#/transactions">Add or review entries →</a></p>
    </article>
  </section>`;
}

function categoryOptions(type, selectedId) {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list
    .map((c) => `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${c.label}</option>`)
    .join('');
}

export function transactionsView(book, monthKey, filter) {
  const s = summariseMonth(book, monthKey);
  const shown = s.entries.filter((e) => {
    if (filter === 'income') return e.type === 'income';
    if (filter === 'expense') return e.type === 'expense';
    return true;
  });
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return `
  <section class="panel">
    <h2>Add an entry</h2>
    <form id="entry-form" class="entry-form">
      <label>Type
        <select id="entry-type" name="type">
          <option value="expense" selected>Spending</option>
          <option value="income">Income</option>
        </select>
      </label>
      <label>Category
        <select id="entry-category" name="category">${categoryOptions('expense', 'groceries')}</select>
      </label>
      <label>What for
        <input id="entry-note" name="note" type="text" required maxlength="60" placeholder="e.g. Weekly shop — Green Mart">
      </label>
      <label>Amount ($)
        <input id="entry-amount" name="amount" type="number" required min="0.01" step="0.01" placeholder="0.00">
      </label>
      <label>Date
        <input id="entry-date" name="date" type="date" required value="${todayIso}">
      </label>
      <button type="submit" class="primary-btn">Add entry</button>
    </form>
  </section>

  <section class="panel">
    <div class="panel-head">
      <h2>${monthLabel(monthKey)} entries</h2>
      <div class="filter-tabs" role="tablist" aria-label="Filter entries">
        <a href="#/transactions" class="${filter === 'all' ? 'is-active' : ''}">All</a>
        <a href="#/transactions/income" class="${filter === 'income' ? 'is-active' : ''}">Income</a>
        <a href="#/transactions/expense" class="${filter === 'expense' ? 'is-active' : ''}">Spending</a>
      </div>
    </div>
    <p class="entries-total">
      ${shown.length} entries · in ${formatMoney(s.income)} · out ${formatMoney(s.spending)} · left ${formatMoney(s.balance)}
    </p>
    <ul class="entry-list">
      ${shown.map(entryRow).join('') || '<li class="empty-note">No entries match this view yet — add the first one above.</li>'}
    </ul>
  </section>`;
}

export function budgetsView(book, monthKey) {
  const rows = budgetRowsForMonth(book, monthKey);
  const totalCap = rows.reduce((sum, r) => sum + r.cap, 0);
  const totalSpent = rows.reduce((sum, r) => sum + r.spent, 0);

  const rowHtml = rows
    .map((r) => {
      const pct = Math.min(100, Math.round(r.ratio * 100));
      const state = r.over ? 'is-over' : r.ratio >= 0.8 ? 'is-near' : 'is-fine';
      const status = r.cap === 0
        ? 'no cap set'
        : r.over
          ? `${formatMoney(-r.left)} over`
          : `${formatMoney(r.left)} left`;
      return `
      <li class="budget-row">
        <div class="budget-top">
          <span class="entry-dot" style="background:${r.category.color}"></span>
          <span class="budget-name">${r.category.label}</span>
          <span class="budget-figures">${formatMoney(r.spent)} <span class="budget-of">of</span> ${formatMoney(r.cap)}</span>
          <span class="budget-status ${state}">${status}</span>
        </div>
        <div class="budget-bar"><span class="${state}" style="width:${pct}%"></span></div>
        <form class="budget-edit" data-budget-form="${r.category.id}">
          <label>Monthly cap $
            <input type="number" name="cap" min="0" step="1" value="${r.cap}" aria-label="Monthly cap for ${r.category.label}">
          </label>
          <button type="submit">Save cap</button>
        </form>
      </li>`;
    })
    .join('');

  return `
  <section class="panel">
    <h2>Monthly budgets — ${monthLabel(monthKey)}</h2>
    <p class="panel-intro">
      The household plans to spend at most <strong>${formatMoney(totalCap)}</strong> across all categories this month;
      <strong>${formatMoney(totalSpent)}</strong> is already spent and <strong>${formatMoney(totalCap - totalSpent)}</strong> of the plan remains.
      Change any cap and save it — the bars, the dashboard alerts and this page all follow.
    </p>
    <ul class="budget-list">${rowHtml}</ul>
  </section>`;
}

export function insightsView(book, monthKey) {
  // Six months ending with the selected one, oldest first.
  const months = [];
  for (let i = 5; i >= 0; i--) months.push(shiftMonth(monthKey, -i));
  const summaries = months.map((key) => ({ key, ...summariseMonth(book, key) }));
  const maxOut = Math.max(...summaries.map((s) => s.spending), 1);
  const maxIn = Math.max(...summaries.map((s) => s.income), 1);
  const maxScale = Math.max(maxOut, maxIn);

  const bars = summaries
    .map((s) => {
      const inH = Math.round((s.income / maxScale) * 100);
      const outH = Math.round((s.spending / maxScale) * 100);
      return `
      <div class="trend-month">
        <div class="trend-bars">
          <span class="trend-bar is-income" style="height:${inH}%" title="Income ${formatMoney(s.income)}"></span>
          <span class="trend-bar is-expense" style="height:${outH}%" title="Spending ${formatMoney(s.spending)}"></span>
        </div>
        <span class="trend-label">${monthLabel(s.key).split(' ')[0].slice(0, 3)}</span>
        <span class="trend-balance ${s.balance < 0 ? 'is-expense' : 'is-income'}">${formatMoney(s.balance)}</span>
      </div>`;
    })
    .join('');

  // All-time category ranking, from every month in the book.
  const totals = new Map();
  for (const e of book.entries) {
    if (e.type !== 'expense') continue;
    totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
  }
  const top = [...totals.entries()]
    .map(([id, value]) => ({ cat: categoryById(id), value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const topMax = top.length ? top[0].value : 1;
  const topHtml = top
    .map(
      (t) => `
      <li class="top-row">
        <span class="entry-dot" style="background:${t.cat.color}"></span>
        <span class="top-label">${t.cat.label}</span>
        <span class="top-bar"><span style="width:${Math.round((t.value / topMax) * 100)}%;background:${t.cat.color}"></span></span>
        <span class="top-value">${formatMoney(t.value)}</span>
      </li>`,
    )
    .join('');

  const totalSaved = summaries.reduce((sum, s) => sum + s.balance, 0);

  return `
  <section class="panel">
    <h2>Six-month trend</h2>
    <p class="panel-intro">Green is money in, red is money out, and the figure under each month is what was left over.
    Across these six months the household kept <strong>${formatMoney(totalSaved)}</strong> in total.</p>
    <div class="trend">${bars}</div>
  </section>
  <section class="panel">
    <h2>Biggest categories since the book began</h2>
    <ul class="top-list">${topHtml}</ul>
  </section>`;
}

// The category <option> list for the entry form, re-rendered when the type
// switches between income and spending.
export function categoryOptionsFor(type) {
  return categoryOptions(type, type === 'income' ? 'salary' : 'groceries');
}
