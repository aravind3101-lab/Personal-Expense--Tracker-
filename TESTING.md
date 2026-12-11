# Testing Documentation

## 1. Automated Test Suite

Automated unit and API integration tests are implemented using Node's built-in test runner (`node:test`) and verified with:

```bash
npm test
```

Latest verified run: **7/7 tests passed, 0 failed** (`951.5 ms`).
- [server/tests/money.test.ts](server/tests/money.test.ts): Integer paise parsing, decimal precision, zero/negative/excess-decimal rejection, and budget bounds.
- [server/tests/validation.test.ts](server/tests/validation.test.ts): Whitespace title rejection, strict calendar date validation (including leap-year vs invalid dates like `2026-02-30`), category enforcement, and date-range validation.
- [server/tests/api.integration.test.ts](server/tests/api.integration.test.ts): End-to-end HTTP API tests against an isolated SQLite database covering empty states, CRUD, ordering, filtering, decimal accuracy, the ₹5,000 Problem-Solving Challenge (Scenarios 1–3), and persistence across server restart.

---

## 2. Documented Test Scenarios

| # | Scenario Tested | Input / Action Performed | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| 1 | **Empty State Handling** | Query `GET /api/summary` and `GET /api/expenses` on a fresh database with zero expenses. | Returns `expenseCount: 0`, `totalSpent: 0`, `highestSpendingCategory: null`, and UI displays a helpful empty-state message instead of a broken view. | `GET /api/summary` returned `expenseCount: 0`, `totalSpent: 0`, `highestSpendingCategory: null`; live probe returned HTTP `200` with `budget: 5000, count: 0`. | **Passed** |
| 2 | **Input Validation (Title, Amount, Date)** | `POST /api/expenses` with `title: "   "`, `amount: -10`, `category: "Food"`, `date: "2026-02-30"`. | Request rejected with HTTP `400` and field-level errors on `title`, `amount`, and `date`; no record created. | API returned HTTP `400` with `fieldErrors.title`, `fieldErrors.amount`, and `fieldErrors.date`. Zero invalid records persisted. | **Passed** |
| 3 | **Problem-Solving Challenge: Initial Calculations & Date Ordering** | Set budget to `₹5,000`. Add: `Lunch` (`Food`, `₹250`, `2026-12-01`), `Bus Pass` (`Travel`, `₹800`, `2026-12-02`), `Movie` (`Entertainment`, `₹350`, `2026-12-03`), `Internet` (`Bills`, `₹700`, `2026-12-04`), `Groceries` (`Food`, `₹1,200`, `2026-12-05`). | Ordered most-recent-first (`Groceries` → `Internet` → `Movie` → `Bus Pass` → `Lunch`). Total spent `₹3,300`, Remaining `₹1,700`, Highest category `Food` (`₹1,450`). | Exact ordering confirmed; `totalSpent: 3300`, `expenseCount: 5`, `budget.remaining: 1700`, `highestSpendingCategory: { category: 'Food', amount: 1450 }`. | **Passed** |
| 4 | **Scenario 1: Edit Expense Without Duplication** | `PUT /api/expenses/:id` on `Lunch` changing amount from `250` to `300`. | Existing record updated in-place; count stays `5`; Total spent becomes `₹3,350`, Remaining `₹1,650`, `Food` total `₹1,500`. | `PUT` returned HTTP `200`; `expenseCount` remained `5`, `totalSpent: 3350`, `budget.remaining: 1650`, `Food` total `1500`. | **Passed** |
| 5 | **Scenario 2: Delete Expense Updates Summary** | `DELETE /api/expenses/:id` for `Movie` (`₹350`, `Entertainment`). | Expense removed; count drops to `4`; Total spent becomes `₹3,000`, Remaining `₹2,000`, `Entertainment` total drops to `₹0`. | `DELETE` returned HTTP `200`; `expenseCount: 4`, `totalSpent: 3000`, `budget.remaining: 2000`, `Entertainment` total `0`. | **Passed** |
| 6 | **Scenario 3: Exceeding Monthly Budget** | `POST /api/expenses` adding `Hostel Mess Advance` (`Others`, `₹3,000`, `2026-12-06`). | Total spent becomes `₹6,000`, Remaining becomes `-₹1,000`, `isExceeded: true`, `exceededBy: 1000`, warning displayed. | `POST` returned `201`; `totalSpent: 6000`, `budget.remaining: -1000`, `budget.isExceeded: true`, `budget.exceededBy: 1000`. | **Passed** |
| 7 | **Filtering & Searching** | Query `/api/expenses?category=Food`, `/api/expenses?search=pass`, and `/api/expenses?startDate=2026-12-02&endDate=2026-12-04`. | Category filter returns `2` Food items; search returns `Bus Pass`; date range returns `3` items within inclusive range. Reversed date range rejected with `400`. | All 3 filter queries returned exact expected subsets; reversed date range (`startDate > endDate`) threw `ValidationError`. | **Passed** |
| 8 | **Decimal Arithmetic Accuracy** | Add `₹199.99` (`Notebook`) and `₹0.01` (`Candy`) on top of `₹6,000.00`. | Total spent becomes exactly `₹6,200.00` (`6200`) with zero IEEE-754 floating-point drift (e.g., `0.10 + 0.20 === 0.30`). | `totalSpent` evaluated to exact `6200` and `0.10 + 0.20` unit test evaluated to exact `0.3`. | **Passed** |
| 9 | **Persistence Across Server Restart** | Close SQLite database & Express server, reopen a new server instance pointing to the same SQLite `.db` file, and query `/api/summary`. | All `7` expenses (`₹6,200`) and `₹5,000` budget persist identically across restart. | Reopened instance returned `expenseCount: 7`, `totalSpent: 6200`, `monthlyBudget: 5000`, `isExceeded: true`. | **Passed** |
