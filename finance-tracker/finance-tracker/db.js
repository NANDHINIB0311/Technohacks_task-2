const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync(path.join(__dirname, 'ledger.db'));

db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    amount REAL NOT NULL CHECK(amount > 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Seed a few illustrative entries the very first time the ledger is opened,
// so the book doesn't look empty/broken on first run.
const count = db.prepare('SELECT COUNT(*) AS n FROM entries').get().n;
if (count === 0) {
  const seed = db.prepare(`
    INSERT INTO entries (date, description, category, type, amount)
    VALUES (?, ?, ?, ?, ?)
  `);
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const daysAgo = (n) => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return iso(d);
  };
  const rows = [
    [daysAgo(12), 'Monthly stipend', 'Income', 'income', 12000],
    [daysAgo(11), 'Groceries — Big Bazaar', 'Food', 'expense', 850],
    [daysAgo(9), 'Bus pass top-up', 'Transport', 'expense', 400],
    [daysAgo(7), 'Freelance design gig', 'Income', 'income', 3000],
    [daysAgo(6), 'Netflix subscription', 'Entertainment', 'expense', 199],
    [daysAgo(4), 'Electricity bill', 'Utilities', 'expense', 620],
    [daysAgo(2), 'Coffee with Arjun', 'Food', 'expense', 180],
    [daysAgo(1), 'New notebook & pens', 'Shopping', 'expense', 350],
  ];
  for (const r of rows) seed.run(...r);
}

module.exports = db;
