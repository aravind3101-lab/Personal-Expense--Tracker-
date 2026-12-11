import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/connection.js';

function createTestServer(dbPath: string) {
  const db = createDatabase(dbPath);
  const { app } = createApp(db);
  return new Promise<{
    baseUrl: string;
    close: () => Promise<void>;
  }>((resolve) => {
    const server = app.listen(0, () => {
      const address = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${address.port}`,
        close: () =>
          new Promise<void>((res) => {
            server.close(() => {
              db.close();
              res();
            });
          }),
      });
    });
  });
}

async function apiJson<T>(
  baseUrl: string,
  urlPath: string,
  init?: RequestInit,
): Promise<{ status: number; body: T }> {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const body = (await res.json()) as T;
  return { status: res.status, body };
}

test('Problem-solving challenge, CRUD, filtering, decimal accuracy, and persistence across restart', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expense-tracker-test-'));
  const dbPath = path.join(tempDir, 'test.db');

  let srv = await createTestServer(dbPath);

  try {
    // 1. Initial empty summary check
    const emptySummary = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(emptySummary.status, 200);
    assert.equal(emptySummary.body.expenseCount, 0);
    assert.equal(emptySummary.body.totalSpent, 0);
    assert.equal(emptySummary.body.highestSpendingCategory, null);

    // Set monthly budget to ₹5,000
    const budgetRes = await apiJson<any>(srv.baseUrl, '/api/budget', {
      method: 'PUT',
      body: JSON.stringify({ monthlyBudget: 5000 }),
    });
    assert.equal(budgetRes.status, 200);
    assert.equal(budgetRes.body.budget.monthlyBudget, 5000);

    // 2. Reject invalid inputs (empty title, <= 0 amount, invalid date)
    const badRes = await apiJson<any>(srv.baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: '   ',
        amount: -10,
        category: 'Food',
        date: '2026-02-30',
      }),
    });
    assert.equal(badRes.status, 400);
    assert.ok(badRes.body.fieldErrors.title);
    assert.ok(badRes.body.fieldErrors.amount);
    assert.ok(badRes.body.fieldErrors.date);

    // 3. Record the 5 expenses from the Problem-Solving Challenge
    const seedItems = [
      { title: 'Lunch', category: 'Food', amount: 250, date: '2026-12-01' },
      { title: 'Bus Pass', category: 'Travel', amount: 800, date: '2026-12-02' },
      { title: 'Movie', category: 'Entertainment', amount: 350, date: '2026-12-03' },
      { title: 'Groceries', category: 'Food', amount: 1200, date: '2026-12-05' },
      { title: 'Internet', category: 'Bills', amount: 700, date: '2026-12-04' },
    ];

    const createdIds: Record<string, number> = {};
    for (const item of seedItems) {
      const created = await apiJson<any>(srv.baseUrl, '/api/expenses', {
        method: 'POST',
        body: JSON.stringify(item),
      });
      assert.equal(created.status, 201);
      createdIds[item.title] = created.body.expense.id;
    }

    // Verify most-recent-first ordering (Dec 05 -> Dec 04 -> Dec 03 -> Dec 02 -> Dec 01)
    const listRes = await apiJson<any>(srv.baseUrl, '/api/expenses');
    assert.deepEqual(
      listRes.body.expenses.map((e: any) => e.title),
      ['Groceries', 'Internet', 'Movie', 'Bus Pass', 'Lunch'],
    );

    // Verify initial summary calculations
    const summary1 = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(summary1.body.totalSpent, 3300);
    assert.equal(summary1.body.expenseCount, 5);
    assert.equal(summary1.body.budget.remaining, 1700);
    assert.equal(summary1.body.budget.isExceeded, false);
    assert.equal(summary1.body.highestSpendingCategory.category, 'Food');
    assert.equal(summary1.body.highestSpendingCategory.amount, 1450);

    // Filtering & search checks
    const foodOnly = await apiJson<any>(
      srv.baseUrl,
      '/api/expenses?category=Food',
    );
    assert.equal(foodOnly.body.expenses.length, 2);

    const searchPass = await apiJson<any>(
      srv.baseUrl,
      '/api/expenses?search=pass',
    );
    assert.equal(searchPass.body.expenses.length, 1);
    assert.equal(searchPass.body.expenses[0].title, 'Bus Pass');

    const dateRange = await apiJson<any>(
      srv.baseUrl,
      '/api/expenses?startDate=2026-12-02&endDate=2026-12-04',
    );
    assert.equal(dateRange.body.expenses.length, 3);

    // Scenario 1: Change Lunch from ₹250 to ₹300 (must edit in place, no duplicate)
    const editRes = await apiJson<any>(
      srv.baseUrl,
      `/api/expenses/${createdIds['Lunch']}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          title: 'Lunch',
          category: 'Food',
          amount: 300,
          date: '2026-12-01',
        }),
      },
    );
    assert.equal(editRes.status, 200);

    const summaryAfterEdit = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(summaryAfterEdit.body.expenseCount, 5);
    assert.equal(summaryAfterEdit.body.totalSpent, 3350);
    assert.equal(summaryAfterEdit.body.budget.remaining, 1650);
    assert.equal(summaryAfterEdit.body.highestSpendingCategory.amount, 1500);

    // Scenario 2: Delete Movie (₹350)
    const delRes = await apiJson<any>(
      srv.baseUrl,
      `/api/expenses/${createdIds['Movie']}`,
      { method: 'DELETE' },
    );
    assert.equal(delRes.status, 200);

    const summaryAfterDelete = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(summaryAfterDelete.body.expenseCount, 4);
    assert.equal(summaryAfterDelete.body.totalSpent, 3000);
    assert.equal(summaryAfterDelete.body.budget.remaining, 2000);
    const entCat = summaryAfterDelete.body.categoryTotals.find(
      (c: any) => c.category === 'Entertainment',
    );
    assert.equal(entCat.amount, 0);

    // Scenario 3: Add expense of ₹3,000, exceeding ₹5,000 monthly budget
    const bigRes = await apiJson<any>(srv.baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Hostel Mess Advance',
        category: 'Others',
        amount: 3000,
        date: '2026-12-06',
      }),
    });
    assert.equal(bigRes.status, 201);

    const summaryExceeded = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(summaryExceeded.body.expenseCount, 5);
    assert.equal(summaryExceeded.body.totalSpent, 6000);
    assert.equal(summaryExceeded.body.budget.remaining, -1000);
    assert.equal(summaryExceeded.body.budget.isExceeded, true);
    assert.equal(summaryExceeded.body.budget.exceededBy, 1000);

    // Decimal accuracy check: add ₹199.99 and ₹0.01 -> +₹200.00 exact
    await apiJson<any>(srv.baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Notebook',
        category: 'Shopping',
        amount: '199.99',
        date: '2026-12-07',
      }),
    });
    await apiJson<any>(srv.baseUrl, '/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Candy',
        category: 'Food',
        amount: '0.01',
        date: '2026-12-07',
      }),
    });

    const decimalSummary = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(decimalSummary.body.totalSpent, 6200);
    assert.equal(decimalSummary.body.budget.remaining, -1200);

    // Persistence across server/DB restart
    await srv.close();
    srv = await createTestServer(dbPath);

    const afterRestart = await apiJson<any>(srv.baseUrl, '/api/summary');
    assert.equal(afterRestart.body.expenseCount, 7);
    assert.equal(afterRestart.body.totalSpent, 6200);
    assert.equal(afterRestart.body.budget.monthlyBudget, 5000);
    assert.equal(afterRestart.body.budget.isExceeded, true);
  } finally {
    await srv.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
