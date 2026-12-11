# Phase-Wise Implementation Plan

This document breaks down [plan.md](file:///c:/Users/ramag/Downloads/Personal%20Expense%20Tracker/plan.md) into five sequential execution phases, each with concrete deliverables and exit criteria.

---

## Phase 1: Project Scaffolding & SQLite Persistence
**Goal**: Establish a clean monorepo structure (`server/` + `client/`) with TypeScript, Express, Vite/React, and a persistent SQLite database using Node's built-in `node:sqlite`.

### Tasks
1. Create root `package.json` with unified scripts (`dev`, `build`, `test`, `start`).
2. Initialize `server/` (`package.json`, `tsconfig.json`) with Express, CORS, and TypeScript tooling.
3. Initialize `client/` (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`) with React, TypeScript, Vite, and `lucide-react`.
4. Implement `server/src/db/schema.sql` and `server/src/db/connection.ts` for `expenses` and `budget_settings` tables.

### Exit Criteria
- Dependencies install cleanly for root, `server`, and `client`.
- SQLite DB file is auto-created on startup with tables and indexes intact.

---

## Phase 2: Backend Business Logic & REST API
**Goal**: Implement all business rules, decimal-safe integer-paise arithmetic, validation, and layered REST endpoints.

### Tasks
1. `utils/money.ts`: Convert rupees string/number ↔ integer paise (`> 0`, max 2 decimals).
2. `utils/validation.ts`: Enforce non-empty/non-whitespace title, predefined 6 categories, strict calendar date (`YYYY-MM-DD` round-trip check), optional description length, and valid date ranges.
3. `utils/errors.ts`: Structured `AppError` / `ValidationError` / `NotFoundError` with `fieldErrors`.
4. `repositories/`: Parameterized SQLite queries for expenses & budget settings.
5. `services/`: Filtering (`category`, `search`, `startDate`, `endDate`), sorting (`expense_date DESC, id DESC` plus optional amount sort), summary calculations (total spent, count, per-category totals, highest spending category with tie/empty handling), and budget math (spent, remaining, `isExceeded`, `exceededBy`).
6. `controllers/`, `routes/`, `app.ts`, `server.ts`: Wire `/api/health`, `/api/expenses`, `/api/summary`, `/api/budget`.

### Exit Criteria
- Server compiles cleanly and passes health check.
- All business rules enforced on API boundary with clear HTTP `400`/`404` responses.

---

## Phase 3: Frontend Design System & Responsive UI
**Goal**: Deliver a clean, warm-utilitarian ledger interface usable on both desktop and mobile with zero "vibe-coded" visual clutter.

### Tasks
1. `styles/tokens.css` & `styles/global.css`: Warm neutral paper palette (`#F7F6F2` / `#FFFFFF`), hairline borders, `tabular-nums`, accessible contrast, responsive grid/card breakpoints.
2. `api/client.ts` & `utils/format.ts`: Typed API calls, field-error parsing, `en-IN` INR formatting, and CSV export helper.
3. Overview components: `Header`, `BudgetCard` (progress bar + over-budget warning banner), `SummaryStrip`, `CategoryBreakdown` (all 6 categories + highest indicator + click-to-filter).
4. Ledger components: `FilterBar` (search by title, category, date range, clear filters), `ExpenseList` (desktop ledger rows + mobile card layout, sort selector), `EmptyState` (zero expenses vs. zero filter matches).
5. Modal workflows: `ExpenseFormModal` (Add & Edit in-place with inline validation & double-submit lock), `BudgetModal`, `ConfirmDeleteModal`.

### Exit Criteria
- Responsive desktop (`>= 900px`) and mobile (`375px`) layouts work with zero horizontal overflow.
- Every CRUD, filter, search, validation, and budget warning flow works smoothly in browser.

---

## Phase 4: Automated Tests & Problem-Solving Verification
**Goal**: Prove mathematical accuracy, edge-case handling, persistence across restarts, and the ₹5,000 student challenge scenarios.

### Tasks
1. Write unit tests (`money.test.ts`, `validation.test.ts`, `expenseService.test.ts`).
2. Write API integration tests (`api.integration.test.ts`) using an isolated SQLite DB covering:
   - Validation rejections (`amount <= 0`, whitespace title, `2026-02-30`, invalid category, `startDate > endDate`)
   - Decimal precision (`₹199.99 + ₹0.01 = ₹200.00`)
   - Edit in-place (no duplicate) & Delete updates summary
   - Problem-Solving Challenge: Initial ₹5,000 budget + 5 expenses (`₹3,300` spent, `₹1,700` remaining, `Food ₹1,450` highest) → Scenario 1 (`Lunch ₹250 → ₹300`) → Scenario 2 (`Delete Movie`) → Scenario 3 (`Add ₹3,000` → `₹6,000` spent, `-₹1,000` remaining, exceeded warning).
3. Run production builds (`tsc`, `vite build`) and live end-to-end verification against running backend + frontend, including server restart persistence check.

### Exit Criteria
- All automated tests pass (`0` failures).
- Production builds succeed with zero TypeScript errors.
- Live E2E & persistence check passes.

---

## Phase 5: Documentation & Submission Artifacts
**Goal**: Complete clear, honest documentation and test evidence ready for review.

### Tasks
1. Create `TESTING.md` documenting at least 8 concrete test scenarios (input/action, expected result, actual observed result, pass/fail).
2. Create `README.md` covering overview, tech stack & rationale, setup instructions, assumptions, completed features, known issues/limitations, answers to all 5 Independent Thinking Challenge questions, and brief AI usage disclosure.
3. Capture or verify UI screenshots if browser tooling is available, or clearly note verification steps.

### Exit Criteria
- `README.md` and `TESTING.md` are thorough, accurate, and match observed implementation & test output.
