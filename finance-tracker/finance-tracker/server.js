const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const ALLOWED_CATEGORIES = [
  'Income', 'Food', 'Transport', 'Entertainment',
  'Utilities', 'Shopping', 'Health', 'Other',
];

function validateEntry(body) {
  const errors = [];
  const { date, description, category, type, amount } = body;

  if (!date || isNaN(Date.parse(date))) errors.push('A valid date is required.');
  if (!description || !String(description).trim()) errors.push('A description is required.');
  if (!category || !ALLOWED_CATEGORIES.includes(category)) errors.push('Category is not recognized.');
  if (type !== 'income' && type !== 'expense') errors.push('Type must be income or expense.');
  if (typeof amount !== 'number' || !(amount > 0)) errors.push('Amount must be a positive number.');

  return errors;
}

// ---- Entries ----

app.get('/api/entries', (req, res) => {
  const rows = db.prepare('SELECT * FROM entries ORDER BY date ASC, id ASC').all();
  res.json(rows);
});

app.post('/api/entries', (req, res) => {
  const errors = validateEntry(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const { date, description, category, type, amount } = req.body;
  const stmt = db.prepare(`
    INSERT INTO entries (date, description, category, type, amount)
    VALUES (?, ?, ?, ?, ?)
  `);
  const info = stmt.run(date, description.trim(), category, type, amount);
  const row = db.prepare('SELECT * FROM entries WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

app.put('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM entries WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ errors: ['Entry not found.'] });

  const merged = { ...existing, ...req.body };
  const errors = validateEntry(merged);
  if (errors.length) return res.status(400).json({ errors });

  db.prepare(`
    UPDATE entries SET date = ?, description = ?, category = ?, type = ?, amount = ?
    WHERE id = ?
  `).run(merged.date, merged.description.trim(), merged.category, merged.type, merged.amount, id);

  const row = db.prepare('SELECT * FROM entries WHERE id = ?').get(id);
  res.json(row);
});

app.delete('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM entries WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ errors: ['Entry not found.'] });
  res.status(204).end();
});

// ---- Summary ----

app.get('/api/summary', (req, res) => {
  const rows = db.prepare('SELECT * FROM entries').all();

  let totalIncome = 0;
  let totalExpense = 0;
  const byCategory = {};

  for (const r of rows) {
    if (r.type === 'income') {
      totalIncome += r.amount;
    } else {
      totalExpense += r.amount;
      byCategory[r.category] = (byCategory[r.category] || 0) + r.amount;
    }
  }

  const categoryBreakdown = Object.entries(byCategory)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  res.json({
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    categoryBreakdown,
    entryCount: rows.length,
  });
});

app.use((req, res) => res.status(404).json({ errors: ['Not found.'] }));

app.listen(PORT, () => {
  console.log(`The Ledger is open for business at http://localhost:${PORT}`);
});
