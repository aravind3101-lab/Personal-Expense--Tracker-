# PocketLedger — Personal Expense Tracker

A simple, reliable Personal Expense Tracker designed for college students managing a limited monthly budget in INR (`₹`). Built with a strict separation between presentation (React + TypeScript), business logic & validation (Express + TypeScript services), and persistent storage (SQLite).

---

## Project Overview

PocketLedger helps students record daily expenses, categorize spending across six predefined categories (`Food`, `Travel`, `Shopping`, `Bills`, `Entertainment`, `Others`), search and filter transactions, monitor category breakdowns, and track monthly budget limits with clear over-budget warnings.

---

## Technologies Used & Rationale

| Technology | Role | Why It Was Chosen |
|---|---|---|
| **React 19 + TypeScript + Vite** | Frontend UI | Fast local dev workflow, strict compile-time typing across forms and API DTOs, responsive component structure. |
| **Vanilla CSS + Design Tokens** | Styling | Clean warm-ledger visual hierarchy, tabular numerals (`tabular-nums`) for aligned currency figures, and responsive desktop/mobile layouts without CSS framework bloat. |
| **Lucide React** | Icons | Consistent, lightweight technical icons without emoji clutter. |
| **Node.js (v26) + Express + TypeScript** | Backend API | Clear layered architecture (`routes` → `controllers` → `services` → `repositories`) separating HTTP transport, business rules, and SQL queries. |
| **SQLite (`node:sqlite` `DatabaseSync`)** | Persistent Storage | Zero-config, file-backed relational database (`server/data/expenses.db`) built directly into Node.js 26—persists data across restarts with no external DB daemon or native C++ build issues. |
| **Node Test Runner (`node:test`)** | Automated Testing | Fast, zero-dependency unit and HTTP integration tests against isolated SQLite databases. |

---

## Instructions to Run the Application

### Prerequisites
- **Node.js v24+ / v26+** (verified with `Node v26.13.0` and `npm 11.20.0`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run in Development Mode (Frontend + Backend)
Starts the Express API on `http://localhost:3001` and the Vite dev server on `http://localhost:5173` (with `/api` proxied automatically):
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Build & Run in Production Mode
Builds both the backend TypeScript (`server/dist`) and frontend bundle (`client/dist`), then serves the full app from a single Express server on `http://localhost:3001`:
```bash
npm run build
npm start
```

### 4. Run Automated Tests
```bash
npm test
```

### 5. Deploy to Vercel
This repository includes [vercel.json](vercel.json) configured for Vercel Multi-Service deployment (`client` on Vite + `server` on Express with Node.js `24.x` exporting [server/src/server.ts](server/src/server.ts)).
1. Import this GitHub repository in the Vercel Dashboard (`https://vercel.com/new`).
2. Keep the default **Root Directory** (`.`)—Vercel detects `services.client` and `services.server` from `vercel.json` and routes `/api/*` to Express and `/*` to the Vite SPA.
3. Click **Deploy** to get your live demo URL.

> **Note on Vercel Storage**: In Vercel's serverless runtime (`VERCEL=1`), SQLite writes to `/tmp/expenses.db`, which persists across warm requests but resets on serverless cold starts. Running locally (`npm run dev` / `npm start`) persists permanently to `server/data/expenses.db`.

---

## Features Completed

### Mandatory Requirements
- **Expense Management**: Add, view (ordered by most recent date first), edit in-place (never duplicates), and delete with an explicit confirmation dialog.
- **Fields**: Expense title, amount, predefined category, expense date, and optional description.
- **Predefined Categories**: `Food`, `Travel`, `Shopping`, `Bills`, `Entertainment`, `Others`.
- **Expense Summary**: Displays total spent, total number of expenses, per-category totals and percentages, and highest spending category (handles ties and empty states cleanly).
- **Filtering & Searching**: Filter by category, search by title, and filter by inclusive date range (`From` – `To`), all combinable with a clear "Filtered subtotal" indicator separate from overall monthly budget totals.
- **Monthly Budget**: Define/update monthly budget limit, view spent and remaining amounts, and see immediate warning alerts when approaching (`>= 80%`) or exceeding (`> 100%`) the budget.
- **Business Rules & Validation**:
  - Amounts stored in **integer paise** (`1 ₹ = 100 paise`) to guarantee exact decimal arithmetic.
  - Rejects amounts `<= 0`, more than 2 decimal places, empty/whitespace-only titles, invalid categories, and invalid calendar dates (e.g., `2026-02-30`).
  - Meaningful empty states for both "no expenses yet" and "no expenses match filters".
  - Persistent SQLite storage across restarts.

### Optional Enhancements Implemented
- **Interactive Data Visualizations**: Hand-crafted SVG category donut chart (with hover/click cross-filtering) and segmented category budget runway bar.
- **Light / Dark Theme Toggle**: Paper Light and Deep Graphite Ink themes persisted in `localStorage`.
- **Export to CSV**: Export currently visible/filtered expenses to a properly escaped `.csv` file.
- **Amount Sorting**: Switch between default `Date (Newest first)`, `Amount (High to Low)`, and `Amount (Low to High)`.
- **Automated Unit & Integration Tests**: Full test coverage of business rules and the Problem-Solving Challenge scenarios.

---

## Assumptions Made

1. **Single-User Local Ledger**: Designed for one student managing their personal expenses locally without login/authentication overhead.
2. **Currency & Precision**: Default currency is INR (`₹`), formatted using `en-IN` grouping, with a maximum precision of 2 decimal places (paise).
3. **Budget Scope**: The monthly budget applies against the active ledger as a single configurable limit (default `₹5,000.00`, editable anytime to any non-negative amount `>= ₹0`), rather than partitioning historical budgets per calendar month.
4. **Calendar Dates**: Any valid calendar date (`YYYY-MM-DD`, years `1970–2100`) is accepted—including future dates—so students can also log upcoming fixed bills like rent or exam fees if desired.

---

## Known Issues / Limitations

- **Single Active Budget**: Historical month-by-month budget targets (e.g., separate ₹5,000 for November vs. ₹6,000 for December) are not stored separately; changing the budget updates the active limit immediately.
- **Screenshots**: UI screenshots are not pre-packaged in this repository because the verification was performed via automated TypeScript/Vite builds, unit/integration test suites, and live HTTP server probing rather than a headless GUI browser session. Run `npm run dev` and open `http://localhost:5173` to capture screenshots of the live UI.

---

## Independent Thinking Challenge

### 1. What assumptions did you make while developing the application?
- A student primarily tracks day-to-day spending in a single currency (`₹`) on either a laptop or phone, so responsive mobile cards and fast entry/filtering matter more than complex multi-currency accounting.
- Keeping a single active monthly budget limit against the ledger makes it straightforward to compare against test scenarios while allowing instant adjustment.
- Filtered search views should never overwrite or distort the overall monthly budget card—therefore the UI explicitly labels a **Filtered subtotal** inside the filter bar while keeping the **Monthly Budget** and **Summary** anchored to total recorded spending.

### 2. How would you handle a user entering the same expense twice?
There are two distinct cases:
- **Accidental double-submission** (e.g., clicking "Save" twice quickly): Prevented in the frontend by disabling the submit button while the request is in flight (`isSubmitting`), and by using explicit `PUT /api/expenses/:id` endpoints for edits.
- **Intentional vs. accidental duplicate entry** (e.g., buying two coffees at ₹50 on the same day): We should **never silently block** identical entries because legitimate repeat purchases happen daily. Instead, the cleanest UX enhancement is a **soft duplicate check** on submit—if an expense with the same normalized title, amount, and date already exists, show a non-blocking confirmation prompt (*"You already logged 'Coffee' for ₹50 on this date. Add anyway?"*).

### 3. What should happen when the monthly budget is reduced below the amount already spent?
The application should **allow the budget update** rather than blocking the user (a student may genuinely need to tighten their budget mid-month after an unexpected fee). Immediately upon saving, the system recalculates `remaining = budget - totalSpent` as a negative figure (e.g., `-₹1,000.00`), marks the budget status as exceeded, and displays the over-budget warning banner with the exact shortfall so the student knows how much over limit they currently are.

### 4. What would you improve if you had another two days?
1. **Per-Month Budget & Ledger Scoping (`YYYY-MM`)**: Let students switch between months (e.g., November vs. December) with separate monthly budgets and month-over-month spending comparison.
2. **Recurring Expenses**: Auto-track fixed monthly costs like hostel rent, mess fees, Wi-Fi, and transit passes.
3. **Soft Duplicate Detection Prompt**: Warn before saving an identical title + amount + date entry while still allowing intentional duplicates.
4. **Browser E2E Tests (Playwright)**: Add automated visual/DOM tests across desktop and mobile viewports alongside the existing API and unit tests.

### 5. What was the most challenging part of the assignment, and how did you resolve it?
Two subtle areas required extra care:
1. **Decimal Floating-Point Accuracy & Date Validation**: Standard JavaScript `number` addition (`0.1 + 0.2 === 0.30000000000000004`) and `new Date("2026-02-30")` silently rolling over to March (`2026-03-02`) are classic sources of financial bugs. I resolved both by converting all monetary inputs into **integer paise** at the validation boundary (`server/src/utils/money.ts`) and verifying calendar dates with a strict UTC round-trip check (`server/src/utils/validation.ts`).
2. **Keeping Filtered Views Honest**: When a student filters by category (`Food`) or searches (`Lunch`), showing filtered totals in the main summary card would give a false impression of budget remaining. Separating the overall **Monthly Budget / Summary** from the contextual **Filtered subtotal** in the ledger ensures both views remain accurate at all times.

---

## Testing Evidence

See [TESTING.md](TESTING.md) for the complete table of **9 documented test scenarios** (covering empty states, validation errors, decimal accuracy, filtering, restart persistence, and all Problem-Solving Challenge scenarios).

---

## AI Tool Usage Note

AI-assisted development tools were used to scaffold the project structure, generate boilerplate TypeScript components and test suites, and draft initial documentation. Every business rule, SQLite schema constraint, paise conversion helper, API endpoint, and Problem-Solving Challenge calculation was reviewed and verified by running `npm run build`, `npm test` (7/7 passing), and probing the running server directly.
