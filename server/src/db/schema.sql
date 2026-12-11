CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  category TEXT NOT NULL CHECK (
    category IN ('Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others')
  ),
  expense_date TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_expenses_date
  ON expenses (expense_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_expenses_category
  ON expenses (category);

CREATE TABLE IF NOT EXISTS budget_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  monthly_budget_paise INTEGER NOT NULL DEFAULT 500000 CHECK (monthly_budget_paise >= 0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO budget_settings (id, monthly_budget_paise)
VALUES (1, 500000);
