# Implementation Plan: Personal Expense Tracker

## 1. Objective & Product Vision

Build a simple, reliable, and responsive **Personal Expense Tracker** tailored for a college student managing a limited monthly budget (default currency: **INR `₹`**).

The application prioritizes:
- **Correctness first**: Exact decimal arithmetic (stored in integer paise), strict validation, clean database persistence, and deterministic sorting/aggregation.
- **Clarity & ease of use**: Zero clutter, immediate feedback on budget health, fast search/filtering, and mobile-ready ergonomics.
- **Maintainable architecture**: Strict separation between presentation (React UI), transport (Express routes/controllers), business logic & validation (services), and persistence (SQLite repository).

---

## 2. Tech Stack & Architectural Decisions

| Layer | Choice | Rationale |
|---|---|---|
| **Frontend** | React 19 + TypeScript + Vite | Fast local dev, strict type safety across forms and API responses, responsive component architecture. |
| **Styling** | Vanilla CSS with Design Tokens (CSS Custom Properties) | Zero runtime overhead, complete control over typography, spacing, tabular numbers, and responsive breakpoints without bloated utility soup. |
| **Icons** | `lucide-react` | Clean, uniform 1.5px stroke technical icons (zero emoji clutter). |
| **Backend** | Node.js (v26) + Express + TypeScript | Lightweight REST API with clear layered separation (`routes` → `controllers` → `services` → `repositories`). |
| **Database** | SQLite via built-in `node:sqlite` (`DatabaseSync`) | Persistent file-backed relational database (`data/expenses.db`) with zero external DB server setup and zero native C++ build dependencies on Windows. |
| **Testing** | Node built-in test runner (`node:test`) / Vitest | Automated unit tests for business rules, paise math, validation, and API integration tests against an isolated SQLite DB. |

### Project Directory Structure

```text
personal-expense-tracker/
├── README.md                  # Setup guide, architecture, assumptions, Q&A, test summary
├── TESTING.md                 # Detailed test scenarios table (input, expected, actual, status)
├── package.json               # Root scripts to run/test frontend + backend together
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── data/                  # SQLite database file (gitignored, auto-created on startup)
│   ├── src/
│   │   ├── app.ts             # Express app wiring & global error handler
│   │   ├── server.ts          # Server bootstrap & DB initialization
│   │   ├── db/
│   │   │   ├── connection.ts  # SQLite connection & schema migration
│   │   │   └── schema.sql     # Tables: expenses, budget_settings
│   │   ├── types/
│   │   │   └── expense.ts     # Shared domain types & Category enum
│   │   ├── repositories/
│   │   │   ├── expenseRepository.ts
│   │   │   └── budgetRepository.ts
│   │   ├── services/
│   │   │   ├── expenseService.ts   # Validation, sorting, filtering, summary math
│   │   │   └── budgetService.ts    # Budget rules, remaining & over-budget calculations
│   │   ├── controllers/
│   │   │   ├── expenseController.ts
│   │   │   └── budgetController.ts
│   │   ├── routes/
│   │   │   ├── expenseRoutes.ts
│   │   │   └── budgetRoutes.ts
│   │   └── utils/
│   │       ├── money.ts       # Rupees <-> integer paise conversion & formatting helpers
│   │       ├── validation.ts  # Strict title, amount, category, and calendar date validators
│   │       └── errors.ts      # Typed AppError (ValidationError, NotFoundError)
│   └── tests/
│       ├── money.test.ts
│       ├── validation.test.ts
│       ├── expenseService.test.ts
│       └── api.integration.test.ts
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts         # Dev proxy /api -> http://localhost:3001
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── styles/
        │   ├── tokens.css     # Warm neutral palette, typography, spacing, radii
        │   └── global.css     # Layout grid, responsive rules, tabular-nums
        ├── types/
        │   └── expense.ts
        ├── api/
        │   └── client.ts      # Typed fetch wrapper & structured API error parser
        ├── utils/
        │   └── format.ts      # INR currency formatting & readable date helpers
        └── components/
            ├── Header.tsx             # Title, budget quick-trigger, + Add Expense CTA
            ├── BudgetCard.tsx         # Budget progress, spent/remaining, warning banner
            ├── SummaryStrip.tsx       # Total spent, count, top category
            ├── CategoryBreakdown.tsx  # All 6 categories with bars & click-to-filter
            ├── FilterBar.tsx          # Search by title, category select, date range, reset
            ├── ExpenseList.tsx        # Responsive ledger (rows on desktop, cards on mobile)
            ├── ExpenseFormModal.tsx   # Unified Add/Edit modal with inline field validation
            ├── BudgetModal.tsx        # Set/update monthly budget with validation
            ├── ConfirmDeleteModal.tsx # Explicit delete confirmation with item details
            └── EmptyState.tsx         # Distinct zero-expenses vs. zero-filter-matches states
```

---

## 3. Data Model & Precision Strategy

### Monetary Precision (Eliminating Floating-Point Drift)
All currency values are converted to **integer paise** (`1 ₹ = 100 paise`) at the validation boundary, stored as `INTEGER` in SQLite, and summed using integer arithmetic before formatting back to 2-decimal rupees.
- Example: `₹249.50` → `24950` paise; `₹0.10 + ₹0.20 = ₹0.30` (`10 + 20 = 30` paise) with zero IEEE-754 drift.

### SQLite Schema (`server/src/db/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  category TEXT NOT NULL CHECK (
    category IN ('Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others')
  ),
  expense_date TEXT NOT NULL, -- Strict ISO YYYY-MM-DD
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses (expense_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses (category);

CREATE TABLE IF NOT EXISTS budget_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  monthly_budget_paise INTEGER NOT NULL DEFAULT 0 CHECK (monthly_budget_paise >= 0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO budget_settings (id, monthly_budget_paise) VALUES (1, 500000);
```

*(Note on default budget & scope: Document clearly in `README.md` that the app tracks a single active monthly budget setting—initialized to ₹5,000 or editable anytime to ₹0+—against all recorded expenses, or optionally scoped by month if desired. Keeping one clear global ledger + monthly budget matches the problem-solving challenge directly and avoids hiding expenses across months by default.)*

---

## 4. Backend API & Business Logic Specification

### Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check & DB connectivity check |
| `GET` | `/api/expenses` | List expenses ordered by `expense_date DESC, id DESC`, supporting optional query filters: `category`, `search`, `startDate`, `endDate` |
| `POST` | `/api/expenses` | Validate & create a new expense (`201 Created`) |
| `PUT` | `/api/expenses/:id` | Validate & update an existing expense in-place (`200 OK`, never duplicates) |
| `DELETE` | `/api/expenses/:id` | Delete expense by `id` (`200 OK` or `404 Not Found`) |
| `GET` | `/api/summary` | Return overall summary + category breakdown + budget status (spent, remaining, isExceeded, exceededBy) |
| `GET` | `/api/budget` | Get current monthly budget |
| `PUT` | `/api/budget` | Update monthly budget (`>= 0`, valid decimal up to 2 places) |

### Validation & Business Rules Matrix

| Rule | Enforcement (Backend + Frontend) | Error Handling |
|---|---|---|
| **Title non-empty / non-whitespace** | `title.trim().length >= 1` and `<= 120` chars | `400` with `fieldErrors.title = "Expense title is required."` |
| **Amount > 0 & decimal accuracy** | Must be finite positive number `> 0`, max 2 decimal places, max reasonable cap (e.g. `10,000,000`) | `400` with `fieldErrors.amount = "Amount must be greater than ₹0."` |
| **Predefined Categories only** | Exact match against `['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others']` | `400` with `fieldErrors.category` |
| **Valid Calendar Date** | Regex `^\d{4}-\d{2}-\d{2}$` AND verify round-trip `Date.UTC(y, m - 1, d)` matches year/month/day (rejects `2026-02-30`, `2026-13-01`, etc.) | `400` with `fieldErrors.date = "Please enter a valid date."` |
| **Optional Description** | Trimmed string, max 300 chars; defaults to `""` | `400` if exceeds max length |
| **Date Range Filter** | If both `startDate` and `endDate` are provided, validate both dates and reject `startDate > endDate` | `400` inline filter error message |
| **Most Recent First Ordering** | `ORDER BY expense_date DESC, id DESC` | Deterministic even when multiple expenses share the same date |
| **Edit Never Duplicates** | `UPDATE expenses SET ... WHERE id = ?` returning `404` if `changes === 0`; frontend disables submit button while request is in flight | Prevents double-submit & duplicate records |
| **Delete Updates Summary** | Frontend re-fetches or atomically refreshes both `/api/expenses` and `/api/summary` after delete/edit/create | Summary & budget always reflect true DB state |
| **Budget Exceeded** | `remainingPaise = budgetPaise - totalSpentPaise`. When `< 0`, `isExceeded = true`, `exceededByPaise = Math.abs(remainingPaise)` | Displays negative remaining (`-₹1,000.00`) + warning alert |
| **Highest Spending Category** | Computed across all 6 categories. If total spent is `0`, return `null` (UI shows `"—"`). If tied, return array/top tied categories or clearly indicate tie | No misleading `"Food"` shown when ₹0 has been spent |

---

## 5. UX & UI Design Plan ("Non-Vibe-Coded" Ledger Aesthetic)

### Design Principles
To avoid generic AI-generated ("vibe-coded") aesthetics—such as neon gradients, dark glassmorphism, cluttered floating shadows, or emoji-filled cards—the interface will follow a **Warm Utilitarian Ledger** design system (inspired by Wise, Monzo, and Linear):

1. **Color Palette (Restrained & Semantic)**:
   - Canvas Background: `#F7F6F2` (warm alabaster paper)
   - Surface Cards: `#FFFFFF` with crisp `1px solid #E5E3DC` borders (no heavy drop shadows)
   - Subtle Surface / Table Header: `#F1EFE9`
   - Primary Ink: `#18181B` (high-contrast charcoal)
   - Muted Ink: `#64645F` (secondary labels, dates, descriptions)
   - Brand Accent: `#14532D` / `#15803D` (grounded forest green for primary CTAs and healthy budget bar)
   - Semantic States:
     - Warning (`>= 80%` to `100%` budget): Amber `#B45309` text on `#FEF3C7` soft fill
     - Exceeded (`> 100%` budget) & Destructive Delete: Crimson `#B91C1C` text on `#FEE2E2` soft fill
   - Category Indicators: Clean 8px dot + understated neutral/tinted pill (`1px` border, no loud rainbow gradients).

2. **Typography & Alignment**:
   - UI Font: `Inter`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, sans-serif.
   - Numerical Precision: `font-variant-numeric: tabular-nums` enforced on **all** amounts, counts, percentages, and dates so digits align cleanly in columns.

3. **Layout & User Flow (Desktop & Mobile)**:
   - **Max-width container (`1120px`)** centered with generous breathing room (`24px` padding desktop, `16px` mobile).
   - **Header Bar**:
     - Left: App title (`PocketLedger` / `Personal Expense Tracker`) + subtle subtitle (`Monthly student expense & budget tracker`).
     - Right: `Edit Budget` secondary button + `+ Add Expense` primary button (plus optional `Export CSV` action).
   - **Top Overview Section**:
     - **Monthly Budget Banner / Card**:
       - Displays Budget (`₹5,000.00`), Spent (`₹3,300.00`), and Remaining (`₹1,700.00 left` or `-₹1,000.00 · Over budget by ₹1,000.00`).
       - Clean horizontal progress bar (`height: 8px`, rounded pill) with visual percentage (`66% used`).
       - **Over-Budget Alert**: When `totalSpent > budget` (or budget is `0` with spending `> 0`), renders a clear, high-contrast warning callout explaining the exact overage amount.
     - **Compact 3-Metric Summary Strip**:
       - `Total Spent` (`₹3,300.00`)
       - `Expenses Logged` (`5`)
       - `Top Category` (`Food · ₹1,450.00`, or `None yet` when empty)
   - **Main 2-Column Workspace** (`1.7fr` Ledger / `1fr` Category Breakdown on desktop `>= 900px`; stacks cleanly with Summary/Breakdown accessible on mobile):
     - **Left — Expense Ledger**:
       - **Filter & Search Toolbar**:
         - Search by title input (instant client debounce `200ms` or immediate query) with clear `×` button.
         - Category dropdown (`All Categories` + 6 categories).
         - Date range (`From` date + `To` date) with validation notice if `From > To`.
         - Contextual "Filtered results: X expenses · ₹Y" subtle status line + `Clear filters` button whenever any filter is active, **keeping overall monthly budget totals distinct from filtered list totals** so the user is never confused.
       - **Expense Rows (Desktop) / Compact Cards (Mobile `< 640px`)**:
         - Shows Date, Title (+ truncated/expandable optional description), Category pill, right-aligned tabular Amount, and clear `Edit` / `Delete` icon+label buttons (always accessible on mobile without relying on hover).
       - **Empty States**:
         - *No expenses in DB*: Clean illustration-free editorial card with clear message ("No expenses recorded yet. Start by logging your first purchase.") and `+ Add Expense` button.
         - *No matches for active filters*: Clear message ("No expenses match your current search or filters.") and `Reset Filters` button.
     - **Right — Category Breakdown**:
       - Lists all 6 predefined categories (`Food`, `Travel`, `Shopping`, `Bills`, `Entertainment`, `Others`) sorted or in consistent order with horizontal share bars, exact rupee totals, and percentage of spending.
       - Highlights the highest-spending category with a subtle `Highest` badge.
       - Clicking a category row acts as a quick toggle to filter the expense list by that category.

4. **Interaction & Frictionless Form UX**:
   - **Add / Edit Modal**:
     - Opens cleanly on `+ Add Expense` or `Edit`.
     - Fields: Title (`autoFocus`), Amount (`inputMode="decimal"`, prefixed with `₹`), Category (accessible select or segmented chips), Date (defaults to today on Add; preserves existing date on Edit), Optional Description (`textarea`, optional counter).
     - Inline field-level validation errors appear directly below the offending input; submit button disables with `"Saving..."` during API call to prevent accidental double submissions.
     - `Esc` closes modal; backdrop click closes only when not dirty or prompts safely.
   - **Delete Confirmation Modal**:
     - Explicitly names the item (`"Movie"`, `₹350.00`, `2026-12-10`) before confirming permanent deletion.
     - `Cancel` button is clearly separated from the crimson `Delete Expense` button.

---

## 6. Verification of the Problem-Solving Challenge

Before coding is marked complete, we will verify these exact calculations in automated tests and live UI testing (with Monthly Budget = `₹5,000.00`):

1. **Initial State**:
   - `Lunch` (`Food`, `₹250.00`), `Bus Pass` (`Travel`, `₹800.00`), `Movie` (`Entertainment`, `₹350.00`), `Groceries` (`Food`, `₹1,200.00`), `Internet` (`Bills`, `₹700.00`)
   - **Expected**:
     - Total spending: `₹3,300.00` (5 expenses)
     - Remaining budget: `₹1,700.00` (`66%` used, healthy status)
     - Category totals: `Food: ₹1,450.00`, `Travel: ₹800.00`, `Bills: ₹700.00`, `Entertainment: ₹350.00`, `Shopping: ₹0.00`, `Others: ₹0.00`
     - Highest spending category: `Food` (`₹1,450.00`)
2. **Scenario 1 — Edit `Lunch` from `₹250` to `₹300`**:
   - **Expected**: Still 5 expenses (no duplicate), Total spending = `₹3,350.00`, Remaining budget = `₹1,650.00`, `Food` = `₹1,500.00` (highest).
3. **Scenario 2 — Delete `Movie` (`₹350`) with confirmation**:
   - **Expected**: 4 expenses remain, Total spending = `₹3,000.00`, Remaining budget = `₹2,000.00`, `Entertainment` = `₹0.00`, `Food` = `₹1,500.00` (highest).
4. **Scenario 3 — Add an expense of `₹3,000`**:
   - **Expected**: 5 expenses, Total spending = `₹6,000.00`, Remaining budget = `-₹1,000.00`, Budget status = **Exceeded by `₹1,000.00`** with prominent warning alert.

---

## 7. Phased Execution Plan

### Phase 1: Project Scaffolding & Database Layer
1. Initialize root `package.json` (using `concurrently` or workspace scripts for `dev`, `build`, `test`), `server/`, and `client/`.
2. Configure TypeScript for both `server` and `client`.
3. Implement SQLite connection (`node:sqlite` `DatabaseSync`), schema creation (`expenses`, `budget_settings`), and persistence verification across restarts.

### Phase 2: Backend Business Logic & REST API
1. Implement `utils/money.ts` (integer paise parsing, formatting, validation for `> 0` and max 2 decimals) and `utils/validation.ts` (whitespace title rejection, strict calendar date validation, category guard).
2. Implement `expenseRepository.ts` & `budgetRepository.ts` using parameterized SQL queries (SQL-injection safe).
3. Implement `expenseService.ts` & `budgetService.ts` (filtering, date-first sorting, summary & category breakdown, tie handling, budget math).
4. Wire Express routes, controllers, CORS, JSON parsing, and centralized error middleware.

### Phase 3: Frontend Design System & Core UI
1. Build `tokens.css` and `global.css` establishing the warm neutral ledger palette, `tabular-nums`, and mobile-first responsive layout.
2. Implement typed API client (`client/src/api/client.ts`) with clean error extraction.
3. Build core components: `Header`, `BudgetCard`, `SummaryStrip`, `CategoryBreakdown`, `FilterBar`, `ExpenseList`, `EmptyState`.
4. Build interactive modals: `ExpenseFormModal` (Add/Edit), `ConfirmDeleteModal`, and `BudgetModal` with complete client-side + server-side field error display.

### Phase 4: Optional High-Value Enhancements (Only After Core Passes)
- **Export to CSV**: Download currently viewed/all expenses as a properly escaped `.csv` file.
- **Sort Toggle**: Default `Date (Newest first)` with optional sort by `Amount (High–Low / Low–High)` while preserving newest-first default as required.

### Phase 5: Automated Testing, Verification & Documentation
1. Write automated tests (`money.test.ts`, `validation.test.ts`, `expenseService.test.ts`, `api.integration.test.ts`) covering all business rules, decimal accuracy (`₹199.99 + ₹0.01`), invalid inputs, and Scenarios 1–3.
2. Run manual UI/UX verification across desktop (`1280px+`) and mobile (`375px`) viewports, plus restart persistence test (stop server → restart server → verify SQLite data intact).
3. Document **at least 5 test scenarios** (actually 8–10 covering every business rule & Scenarios 1–3) in `TESTING.md` with Input, Expected Result, Actual Result, and Pass/Fail.
4. Write a comprehensive `README.md` covering:
   - Project overview & features completed
   - Tech stack & reasoning
   - Setup & run instructions
   - Assumptions made & known limitations
   - **Independent Thinking Challenge answers**:
     1. *Assumptions made while developing the application* (e.g., single-user local ledger, INR default, global monthly budget vs. calendar-month scoping, valid calendar dates vs. allowing future-dated planned bills).
     2. *Handling duplicate expense entries* (distinguishing legitimate repeated purchases like two coffees on the same day vs. accidental double-clicks via in-flight button locking + optional soft duplicate-warning check matching title/amount/date).
     3. *Reducing the monthly budget below already-spent amount* (allow immediately without blocking, recompute negative remaining balance & trigger the over-budget warning banner cleanly).
     4. *What to improve with two extra days* (per-month budget history `YYYY-MM`, recurring expenses, budget alert thresholds, E2E Playwright suite, receipt/CSV import).
     5. *Most challenging part & resolution* (floating-point decimal accuracy & separating filtered list totals from overall monthly budget totals—resolved with integer-paise representation and explicit UI separation).
   - Brief disclosure of AI-assisted development usage and manual review/verification steps.
   - Capture screenshots of key screens (dashboard, add/edit modal, filters, over-budget warning, mobile view) for submission.

---

## 8. Acceptance Checklist (Definition of Done)

- [ ] Add, view (newest date first), edit (in-place, no duplicate), and delete (with confirmation) expenses.
- [ ] All 6 categories (`Food`, `Travel`, `Shopping`, `Bills`, `Entertainment`, `Others`) enforced and summarized.
- [ ] Summary displays total spent, expense count, per-category totals, and highest spending category.
- [ ] Filter by category, search by title, and filter by date range all work individually and combined.
- [ ] Monthly budget can be set/updated; displays spent, remaining, and clear warning when exceeded.
- [ ] Rejects `amount <= 0`, whitespace-only titles, and invalid calendar dates (`2026-02-30`).
- [ ] Decimal amounts calculate with 100% accuracy (no floating-point artifacts).
- [ ] Meaningful empty states shown for both zero expenses and zero filter matches.
- [ ] Data persists in SQLite across full backend/browser restarts.
- [ ] Responsive and clean on both desktop and mobile viewports (no vibe-coded clutter or horizontal overflow).
- [ ] Automated tests pass; `README.md` and `TESTING.md` completed with all required sections.
