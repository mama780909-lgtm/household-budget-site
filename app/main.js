// The Household Budget Book's wiring: routing, the month switcher and the
// forms. data.js owns the figures, views.js owns the markup; this file owns
// the behaviour — it renders the current page, then attaches the handlers
// that page's controls need. Every change goes through saveBook, so the
// whole book is always one localStorage write away from being current.

import {
  currentMonthKey,
  entriesForMonth,
  loadBook,
  monthLabel,
  saveBook,
  shiftMonth,
} from './data.js';
import {
  budgetsView,
  categoryOptionsFor,
  dashboardView,
  insightsView,
  transactionsView,
} from './views.js';

const book = loadBook();
const state = {
  month: currentMonthKey(),
  route: 'dashboard',
  filter: 'all',
};

const viewRoot = document.getElementById('view');
const monthLabelEl = document.getElementById('month-label');

function parseRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [page, arg] = hash.split('/');
  if (page === 'transactions') {
    state.route = 'transactions';
    state.filter = arg === 'income' || arg === 'expense' ? arg : 'all';
  } else if (page === 'budgets') {
    state.route = 'budgets';
  } else if (page === 'insights') {
    state.route = 'insights';
  } else {
    state.route = 'dashboard';
  }
}

function markActiveNav() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    const target = link.getAttribute('href').replace(/^#\/?/, '').split('/')[0] || 'dashboard';
    const mine = state.route === 'dashboard' ? target === '' || target === 'dashboard' : target === state.route;
    link.classList.toggle('is-active', mine);
  });
}

function render() {
  parseRoute();
  monthLabelEl.textContent = monthLabel(state.month);
  if (state.route === 'transactions') {
    viewRoot.innerHTML = transactionsView(book, state.month, state.filter);
    wireEntryForm();
  } else if (state.route === 'budgets') {
    viewRoot.innerHTML = budgetsView(book, state.month);
    wireBudgetForms();
  } else if (state.route === 'insights') {
    viewRoot.innerHTML = insightsView(book, state.month);
  } else {
    viewRoot.innerHTML = dashboardView(book, state.month);
  }
  markActiveNav();
  wireDeleteButtons();
}

function wireDeleteButtons() {
  viewRoot.querySelectorAll('[data-delete-entry]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.getAttribute('data-delete-entry');
      book.entries = book.entries.filter((e) => e.id !== id);
      saveBook(book);
      render();
    });
  });
}

function wireEntryForm() {
  const form = document.getElementById('entry-form');
  if (!form) return;
  const typeSelect = document.getElementById('entry-type');
  const categorySelect = document.getElementById('entry-category');
  typeSelect.addEventListener('change', () => {
    categorySelect.innerHTML = categoryOptionsFor(typeSelect.value);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const amount = Number(document.getElementById('entry-amount').value);
    const note = document.getElementById('entry-note').value.trim();
    const date = document.getElementById('entry-date').value;
    if (!note || !date || !(amount > 0)) return;
    book.entries.push({
      id: `entry-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      date,
      type: typeSelect.value,
      category: categorySelect.value,
      note,
      amount: Math.round(amount * 100) / 100,
    });
    saveBook(book);
    // Follow the new entry to its own month, so the household sees it land.
    state.month = date.slice(0, 7);
    render();
  });
}

function wireBudgetForms() {
  viewRoot.querySelectorAll('[data-budget-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const categoryId = form.getAttribute('data-budget-form');
      const cap = Number(form.querySelector('input[name="cap"]').value);
      if (Number.isFinite(cap) && cap >= 0) {
        book.budgets[categoryId] = Math.round(cap);
        saveBook(book);
        render();
      }
    });
  });
}

document.getElementById('month-prev').addEventListener('click', () => {
  state.month = shiftMonth(state.month, -1);
  render();
});
document.getElementById('month-next').addEventListener('click', () => {
  state.month = shiftMonth(state.month, 1);
  render();
});
document.getElementById('month-today').addEventListener('click', () => {
  state.month = currentMonthKey();
  render();
});

window.addEventListener('hashchange', render);

// A small honesty check for the console: the month on screen should hold
// the entries the header counts.
if (entriesForMonth(book, state.month).length === 0) {
  console.info('Budget Book: no entries in the current month yet.');
}

render();
