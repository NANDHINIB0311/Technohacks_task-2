# The Ledger — Personal Finance Tracker

A personal expense & income tracker styled as an old accountant's ledger book.
Built for the internship task: "Create a personal finance tracking application
where users can log their expenses and view their financial status."

## Stack

- **Frontend:** vanilla HTML/CSS/JS (no frameworks, no build step)
- **Backend:** Node.js + Express (REST API)
- **Database:** SQLite, via Node's built-in `node:sqlite` module — no native
  compilation, no separate DB server to install or run. Data is stored in
  `ledger.db` and persists across restarts.

> Requires **Node.js v22.5 or newer** (for `node:sqlite`). Check with `node -v`.

## Run it

```bash
cd finance-tracker
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

A few sample transactions are seeded automatically the first time you run it,
so the ledger isn't empty on first load. Delete `ledger.db` if you want to
start completely blank.

## Features

- Log a transaction as **Money In** (income) or **Money Out** (expense), with
  date, description, category, and amount
- Full ledger table with running balance, calculated server-side per request
- Edit/delete via the API (`PUT`/`DELETE /api/entries/:id`); the UI currently
  exposes delete (✕ on each row) — wire a row click to a pre-filled form if
  you want inline editing too
- Filter the book by Money In / Money Out
- Statement of Account: total in, total out, net balance
- "Where it went" — spending broken down by category as ink-bar charts
- A wax-stamp badge that flips between **"In the Black"** and **"In the Red"**
  depending on your balance
- Fully responsive — the table collapses into stacked entries on mobile
- All input validated both client- and server-side

## API reference

| Method | Endpoint             | Description                          |
|--------|----------------------|---------------------------------------|
| GET    | `/api/entries`       | List all entries, oldest first        |
| POST   | `/api/entries`       | Create an entry                       |
| PUT    | `/api/entries/:id`   | Update an entry                       |
| DELETE | `/api/entries/:id`   | Delete an entry                       |
| GET    | `/api/summary`       | Totals, balance, category breakdown   |

Entry shape:
```json
{ "date": "2026-06-27", "description": "Bus fare", "category": "Transport", "type": "expense", "amount": 45 }
```
Categories: `Income, Food, Transport, Entertainment, Utilities, Shopping, Health, Other`

## For your submission video

Show, in order: adding a Money Out entry → adding a Money In entry → the
running balance updating in the table → the stamp flipping color if balance
goes negative → the category breakdown bars updating → deleting an entry.
Refresh the page once to show data persisted (proves the database is real).
