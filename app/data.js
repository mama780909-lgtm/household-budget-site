// Data layer for the Household Budget Book.
//
// Everything the site knows lives here: the category lists, the entries a
// household records (income and spending, each with a date, a category, a
// note and an amount), the monthly budget caps, and the arithmetic that
// turns entries into totals. State is kept in the browser's localStorage
// under one key, so the book survives reloads and works fully offline. On
// the very first visit the book is seeded with a realistic month of
// household figures, so every page opens with real numbers in place; the
// seed is only written when no saved book exists yet.

export const STORAGE_KEY = 'household-budget-book/v1';

export const INCOME_CATEGORIES = [
  { id: 'salary', label: 'Salary', color: '#2f9e6e' },
  { id: 'freelance', label: 'Freelance & side work', color: '#4c9a8d' },
  { id: 'investments', label: 'Investments', color: '#6aa84f' },
  { id: 'other-income', label: 'Other income', color: '#93b56b' },
];

export const EXPENSE_CATEGORIES = [
  { id: 'housing', label: 'Housing & rent', color: '#e4572e' },
  { id: 'groceries', label: 'Groceries', color: '#f2a03d' },
  { id: 'dining', label: 'Dining out', color: '#e9c46a' },
  { id: 'transport', label: 'Transport', color: '#4d96ff' },
  { id: 'utilities', label: 'Utilities & bills', color: '#6bcbef' },
  { id: 'healthcare', label: 'Healthcare', color: '#9b5de5' },
  { id: 'entertainment', label: 'Entertainment', color: '#f15bb5' },
  { id: 'shopping', label: 'Shopping', color: '#c77dff' },
  { id: 'education', label: 'Education', color: '#577590' },
  { id: 'subscriptions', label: 'Subscriptions', color: '#8d99ae' },
  { id: 'other-expense', label: 'Other spending', color: '#adb5bd' },
];

const CATEGORY_INDEX = new Map(
  [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].map((c) => [c.id, c]),
);

export function categoryById(id) {
  return CATEGORY_INDEX.get(id) ?? CATEGORY_INDEX.get('other-expense');
}

// Sensible starting caps for a household month, in dollars. Every cap can
// be changed on the Budgets page; a category with no cap is tracked but
// never flagged.
const DEFAULT_BUDGETS = {
  housing: 1500,
  groceries: 650,
  dining: 240,
  transport: 220,
  utilities: 260,
  healthcare: 150,
  entertainment: 120,
  shopping: 200,
  education: 100,
  subscriptions: 60,
  'other-expense': 100,
};

// One realistic household month, plus the five months before it so the
// Insights six-month trend has something honest to draw. Dates are ISO
// strings; amounts are dollars.
function seedEntries() {
  const rows = [
    // November 2026 — the current month.
    ['2026-11-01', 'income', 'salary', 'Monthly salary — Maya', 3420],
    ['2026-11-01', 'income', 'salary', 'Monthly salary — Daniel', 2685],
    ['2026-11-14', 'income', 'freelance', 'Weekend design work', 420],
    ['2026-11-20', 'income', 'investments', 'Dividend payout', 86.4],
    ['2026-11-01', 'expense', 'housing', 'Rent — November', 1450],
    ['2026-11-03', 'expense', 'groceries', 'Weekly shop — Green Mart', 148.2],
    ['2026-11-05', 'expense', 'utilities', 'Electricity bill', 96.35],
    ['2026-11-06', 'expense', 'transport', 'Fuel for the car', 58.4],
    ['2026-11-07', 'expense', 'dining', 'Pizza night with the kids', 46.9],
    ['2026-11-09', 'expense', 'groceries', 'Weekly shop — Green Mart', 132.75],
    ['2026-11-10', 'expense', 'subscriptions', 'Music and streaming', 27.98],
    ['2026-11-11', 'expense', 'healthcare', 'Pharmacy — prescriptions', 38.6],
    ['2026-11-12', 'expense', 'utilities', 'Water and sewer', 54.1],
    ['2026-11-13', 'expense', 'shopping', 'Winter shoes for Leo', 79.99],
    ['2026-11-15', 'expense', 'transport', 'Monthly transit passes', 98],
    ['2026-11-16', 'expense', 'groceries', 'Weekly shop — Green Mart', 155.3],
    ['2026-11-17', 'expense', 'entertainment', 'Cinema — family matinee', 42],
    ['2026-11-18', 'expense', 'utilities', 'Home internet', 59.99],
    ['2026-11-19', 'expense', 'dining', 'Lunch with colleagues', 23.5],
    ['2026-11-21', 'expense', 'education', 'Piano lesson — Leo', 60],
    ['2026-11-22', 'expense', 'groceries', 'Farmers market', 64.85],
    ['2026-11-23', 'expense', 'transport', 'Car service and inspection', 129.5],
    ['2026-11-24', 'expense', 'shopping', 'Household supplies', 43.25],
    ['2026-11-25', 'expense', 'utilities', 'Mobile phones', 72.4],
    ['2026-11-26', 'expense', 'dining', 'Anniversary dinner', 118.6],
    // October 2026.
    ['2026-10-01', 'income', 'salary', 'Monthly salary — Maya', 3420],
    ['2026-10-01', 'income', 'salary', 'Monthly salary — Daniel', 2685],
    ['2026-10-18', 'income', 'freelance', 'Weekend design work', 350],
    ['2026-10-01', 'expense', 'housing', 'Rent — October', 1450],
    ['2026-10-04', 'expense', 'groceries', 'Weekly shop — Green Mart', 141.6],
    ['2026-10-08', 'expense', 'utilities', 'Electricity bill', 88.2],
    ['2026-10-11', 'expense', 'groceries', 'Weekly shop — Green Mart', 139.45],
    ['2026-10-13', 'expense', 'transport', 'Fuel for the car', 61.2],
    ['2026-10-15', 'expense', 'subscriptions', 'Music and streaming', 27.98],
    ['2026-10-18', 'expense', 'groceries', 'Weekly shop — Green Mart', 150.1],
    ['2026-10-20', 'expense', 'dining', 'Sushi with friends', 72.3],
    ['2026-10-22', 'expense', 'utilities', 'Home internet', 59.99],
    ['2026-10-25', 'expense', 'groceries', 'Weekly shop — Green Mart', 128.9],
    ['2026-10-27', 'expense', 'shopping', 'School supplies', 54.75],
    ['2026-10-29', 'expense', 'entertainment', 'Concert tickets', 88],
    // August 2026.
    ['2026-08-01', 'income', 'salary', 'Monthly salary — Maya', 3420],
    ['2026-08-01', 'income', 'salary', 'Monthly salary — Daniel', 2685],
    ['2026-08-01', 'expense', 'housing', 'Rent — August', 1450],
    ['2026-08-04', 'expense', 'groceries', 'Weekly shop — Green Mart', 142.35],
    ['2026-08-07', 'expense', 'utilities', 'Electricity bill — summer A/C', 128.6],
    ['2026-08-11', 'expense', 'groceries', 'Weekly shop — Green Mart', 137.9],
    ['2026-08-14', 'expense', 'transport', 'Fuel for the car', 57.3],
    ['2026-08-18', 'expense', 'groceries', 'Weekly shop — Green Mart', 146.55],
    ['2026-08-21', 'expense', 'entertainment', 'Beach trip — parking and snacks', 38.75],
    ['2026-08-25', 'expense', 'groceries', 'Weekly shop — Green Mart', 129.4],
    ['2026-08-27', 'expense', 'dining', 'Seafood dinner', 84.2],
    // July 2026.
    ['2026-07-01', 'income', 'salary', 'Monthly salary — Maya', 3420],
    ['2026-07-01', 'income', 'salary', 'Monthly salary — Daniel', 2685],
    ['2026-07-15', 'income', 'freelance', 'Weekend design work', 280],
    ['2026-07-01', 'expense', 'housing', 'Rent — July', 1450],
    ['2026-07-03', 'expense', 'groceries', 'Weekly shop — Green Mart', 139.25],
    ['2026-07-08', 'expense', 'utilities', 'Electricity bill — summer A/C', 134.85],
    ['2026-07-10', 'expense', 'groceries', 'Weekly shop — Green Mart', 151.7],
    ['2026-07-15', 'expense', 'transport', 'Fuel for the car', 59.8],
    ['2026-07-17', 'expense', 'groceries', 'Weekly shop — Green Mart', 133.6],
    ['2026-07-22', 'expense', 'shopping', 'Fans for the bedrooms', 89.98],
    ['2026-07-24', 'expense', 'groceries', 'Weekly shop — Green Mart', 140.15],
    ['2026-07-29', 'expense', 'healthcare', 'Pharmacy — prescriptions', 41.3],
    // June 2026.
    ['2026-06-01', 'income', 'salary', 'Monthly salary — Maya', 3420],
    ['2026-06-01', 'income', 'salary', 'Monthly salary — Daniel', 2685],
    ['2026-06-01', 'expense', 'housing', 'Rent — June', 1450],
    ['2026-06-05', 'expense', 'groceries', 'Weekly shop — Green Mart', 145.5],
    ['2026-06-09', 'expense', 'utilities', 'Electricity bill', 94.3],
    ['2026-06-12', 'expense', 'groceries', 'Weekly shop — Green Mart', 138.45],
    ['2026-06-16', 'expense', 'transport', 'Fuel for the car', 52.6],
    ['2026-06-19', 'expense', 'groceries', 'Weekly shop — Green Mart', 152.2],
    ['2026-06-23', 'expense', 'dining', 'Barbecue with neighbours', 67.85],
    ['2026-06-26', 'expense', 'groceries', 'Weekly shop — Green Mart', 134.7],
    // September 2026.
    ['2026-09-01', 'income', 'salary', 'Monthly salary — Maya', 3420],
    ['2026-09-01', 'income', 'salary', 'Monthly salary — Daniel', 2685],
    ['2026-09-01', 'expense', 'housing', 'Rent — September', 1450],
    ['2026-09-05', 'expense', 'groceries', 'Weekly shop — Green Mart', 136.8],
    ['2026-09-09', 'expense', 'utilities', 'Electricity bill', 102.45],
    ['2026-09-12', 'expense', 'groceries', 'Weekly shop — Green Mart', 144.2],
    ['2026-09-16', 'expense', 'transport', 'Fuel for the car', 55.9],
    ['2026-09-19', 'expense', 'groceries', 'Weekly shop — Green Mart', 131.35],
    ['2026-09-23', 'expense', 'dining', 'Birthday dinner', 96.4],
    ['2026-09-26', 'expense', 'groceries', 'Weekly shop — Green Mart', 149.6],
    ['2026-09-28', 'expense', 'healthcare', 'Dentist — check-up', 120],
  ];
  return rows.map(([date, type, category, note, amount], i) => ({
    id: `seed-${i + 1}`,
    date,
    type,
    category,
    note,
    amount,
  }));
}

export function loadBook() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.entries) && parsed.budgets) return parsed;
    }
  } catch {
    // A corrupted saved book falls through to a fresh seed rather than a
    // broken page.
  }
  const fresh = { entries: seedEntries(), budgets: { ...DEFAULT_BUDGETS } };
  saveBook(fresh);
  return fresh;
}

export function saveBook(book) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(book));
}

// ---- Month arithmetic -------------------------------------------------

export function monthKeyOf(dateString) {
  return dateString.slice(0, 7); // 'YYYY-MM'
}

export function currentMonthKey(today = new Date()) {
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  const yy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export function monthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${names[m - 1]} ${y}`;
}

export function entriesForMonth(book, monthKey) {
  return book.entries
    .filter((e) => monthKeyOf(e.date) === monthKey)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

// Totals for one month: overall income and spending, the balance left
// over, and a per-category sum for each side.
export function summariseMonth(book, monthKey) {
  const entries = entriesForMonth(book, monthKey);
  let income = 0;
  let spending = 0;
  const byCategory = new Map();
  for (const entry of entries) {
    if (entry.type === 'income') income += entry.amount;
    else spending += entry.amount;
    const key = `${entry.type}:${entry.category}`;
    byCategory.set(key, (byCategory.get(key) ?? 0) + entry.amount);
  }
  return {
    entries,
    income,
    spending,
    balance: income - spending,
    byCategory,
  };
}

// Budget rows for one month: every expense category with its cap, what was
// spent, what is left and how full the bar is. Rows sort by fullness, so
// the categories closest to (or past) their cap come first.
export function budgetRowsForMonth(book, monthKey) {
  const { byCategory } = summariseMonth(book, monthKey);
  return EXPENSE_CATEGORIES.map((cat) => {
    const spent = byCategory.get(`expense:${cat.id}`) ?? 0;
    const cap = book.budgets[cat.id] ?? 0;
    return {
      category: cat,
      spent,
      cap,
      left: cap - spent,
      ratio: cap > 0 ? spent / cap : 0,
      over: cap > 0 && spent > cap,
    };
  }).sort((a, b) => b.ratio - a.ratio);
}

export function formatMoney(amount) {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateString) {
  const [y, m, d] = dateString.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${d}, ${y}`;
}
