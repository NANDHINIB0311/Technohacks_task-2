const API = '/api';

const els = {
  form: document.getElementById('entryForm'),
  date: document.getElementById('date'),
  description: document.getElementById('description'),
  category: document.getElementById('category'),
  categoryField: document.getElementById('categoryField'),
  amount: document.getElementById('amount'),
  formError: document.getElementById('formError'),
  toggleExpense: document.getElementById('toggleExpense'),
  toggleIncome: document.getElementById('toggleIncome'),
  ledgerBody: document.getElementById('ledgerBody'),
  emptyState: document.getElementById('emptyState'),
  categoryFilter: document.getElementById('categoryFilter'),
  stamp: document.getElementById('stamp'),
  stampStatus: document.getElementById('stampStatus'),
  stampAmount: document.getElementById('stampAmount'),
  totalIncome: document.getElementById('totalIncome'),
  totalExpense: document.getElementById('totalExpense'),
  netBalance: document.getElementById('netBalance'),
  categoryBars: document.getElementById('categoryBars'),
  breakdownEmpty: document.getElementById('breakdownEmpty'),
};

let currentType = 'expense';
let allEntries = [];

function money(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// ---- Type toggle (Money Out / Money In) ----

function setType(type) {
  currentType = type;
  const isExpense = type === 'expense';
  els.toggleExpense.classList.toggle('is-active', isExpense);
  els.toggleExpense.setAttribute('aria-checked', String(isExpense));
  els.toggleIncome.classList.toggle('is-active', !isExpense);
  els.toggleIncome.setAttribute('aria-checked', String(!isExpense));
  els.categoryField.style.display = isExpense ? '' : 'none';
}

els.toggleExpense.addEventListener('click', () => setType('expense'));
els.toggleIncome.addEventListener('click', () => setType('income'));

// ---- Load + render ----

async function loadAll() {
  const [entries, summary] = await Promise.all([
    fetch(`${API}/entries`).then((r) => r.json()),
    fetch(`${API}/summary`).then((r) => r.json()),
  ]);
  allEntries = entries;
  renderLedger();
  renderSummary(summary);
}

function renderLedger() {
  const filter = els.categoryFilter.value;
  let running = 0;
  const rowsHtml = [];

  // running balance must reflect the FULL history, so compute it over
  // all entries first, then filter which rows are displayed
  allEntries.forEach((e) => {
    running += e.type === 'income' ? e.amount : -e.amount;
    if (filter !== 'all' && e.type !== filter) return;

    const debit = e.type === 'expense' ? money(e.amount) : '—';
    const credit = e.type === 'income' ? money(e.amount) : '—';

    rowsHtml.push(`
      <tr data-id="${e.id}">
        <td class="col-date" data-label="Date">${formatDate(e.date)}</td>
        <td class="col-desc" data-label="Particulars">${escapeHtml(e.description)}</td>
        <td class="col-cat" data-label="Category">${escapeHtml(e.category)}</td>
        <td class="col-amt debit" data-label="Debit">${debit}</td>
        <td class="col-amt credit" data-label="Credit">${credit}</td>
        <td class="col-amt balance" data-label="Balance">${money(running)}</td>
        <td class="col-actions">
          <button class="delete-btn" data-id="${e.id}" title="Delete entry" aria-label="Delete entry: ${escapeHtml(e.description)}">✕</button>
        </td>
      </tr>
    `);
  });

  els.ledgerBody.innerHTML = rowsHtml.join('');
  els.emptyState.hidden = rowsHtml.length > 0;

  els.ledgerBody.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => deleteEntry(btn.dataset.id));
  });
}

function renderSummary(summary) {
  els.totalIncome.textContent = money(summary.totalIncome);
  els.totalExpense.textContent = money(summary.totalExpense);
  els.netBalance.textContent = money(summary.balance);
  els.netBalance.classList.toggle('debit', summary.balance < 0);
  els.netBalance.classList.toggle('credit', summary.balance >= 0);

  const overdrawn = summary.balance < 0;
  els.stamp.classList.toggle('is-overdrawn', overdrawn);
  els.stampStatus.textContent = overdrawn ? 'In the Red' : 'In the Black';
  els.stampAmount.textContent = money(summary.balance);

  if (summary.categoryBreakdown.length === 0) {
    els.categoryBars.innerHTML = '';
    els.breakdownEmpty.hidden = false;
    return;
  }
  els.breakdownEmpty.hidden = true;

  const max = Math.max(...summary.categoryBreakdown.map((c) => c.total));
  els.categoryBars.innerHTML = summary.categoryBreakdown
    .map((c) => `
      <li class="bar-row">
        <span class="bar-cat">${escapeHtml(c.category)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${(c.total / max) * 100}%"></span></span>
        <span class="bar-amt">${money(c.total)}</span>
      </li>
    `)
    .join('');
}

function formatDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---- Create ----

els.form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  els.formError.hidden = true;

  const payload = {
    date: els.date.value,
    description: els.description.value.trim(),
    category: currentType === 'income' ? 'Income' : els.category.value,
    type: currentType,
    amount: parseFloat(els.amount.value),
  };

  const res = await fetch(`${API}/entries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ errors: ['Something went wrong.'] }));
    els.formError.textContent = body.errors.join(' ');
    els.formError.hidden = false;
    return;
  }

  els.description.value = '';
  els.amount.value = '';
  els.date.value = todayISO();
  els.description.focus();

  await loadAll();
});

// ---- Delete ----

async function deleteEntry(id) {
  const row = document.querySelector(`tr[data-id="${id}"]`);
  if (row && !confirm(`Remove "${row.querySelector('.col-desc').textContent}" from the ledger?`)) return;

  await fetch(`${API}/entries/${id}`, { method: 'DELETE' });
  await loadAll();
}

// ---- Filter ----

els.categoryFilter.addEventListener('change', renderLedger);

// ---- Init ----

els.date.value = todayISO();
setType('expense');
loadAll();
