import assert from 'node:assert/strict';
import test from 'node:test';
import { ValidationError } from '../src/utils/errors.js';
import {
  isValidCalendarDate,
  validateExpenseFilters,
  validateExpensePayload,
} from '../src/utils/validation.js';

test('isValidCalendarDate validates strict calendar dates', () => {
  assert.equal(isValidCalendarDate('2026-12-11'), true);
  assert.equal(isValidCalendarDate('2024-02-29'), true); // leap year
  assert.equal(isValidCalendarDate('2026-02-29'), false); // non-leap year
  assert.equal(isValidCalendarDate('2026-02-30'), false);
  assert.equal(isValidCalendarDate('2026-04-31'), false);
  assert.equal(isValidCalendarDate('2026-13-01'), false);
  assert.equal(isValidCalendarDate('11-12-2026'), false);
  assert.equal(isValidCalendarDate('invalid-date'), false);
});

test('validateExpensePayload enforces title, amount, category, and date rules', () => {
  const valid = validateExpensePayload({
    title: '  Lunch at Mess  ',
    amount: '250.50',
    category: 'Food',
    date: '2026-12-10',
    description: '  Thali  ',
  });
  assert.equal(valid.title, 'Lunch at Mess');
  assert.equal(valid.amountPaise, 25050);
  assert.equal(valid.description, 'Thali');

  assert.throws(
    () =>
      validateExpensePayload({
        title: '    ',
        amount: 100,
        category: 'Food',
        date: '2026-12-10',
      }),
    (err: unknown) =>
      err instanceof ValidationError && Boolean(err.fieldErrors?.title),
  );

  assert.throws(
    () =>
      validateExpensePayload({
        title: 'Coffee',
        amount: 0,
        category: 'Food',
        date: '2026-12-10',
      }),
    (err: unknown) =>
      err instanceof ValidationError && Boolean(err.fieldErrors?.amount),
  );

  assert.throws(
    () =>
      validateExpensePayload({
        title: 'Coffee',
        amount: 50,
        category: 'InvalidCat',
        date: '2026-02-30',
      }),
    (err: unknown) =>
      err instanceof ValidationError &&
      Boolean(err.fieldErrors?.category) &&
      Boolean(err.fieldErrors?.date),
  );
});

test('validateExpenseFilters rejects reversed date ranges', () => {
  assert.throws(
    () =>
      validateExpenseFilters({
        startDate: '2026-12-15',
        endDate: '2026-12-01',
      }),
    (err: unknown) =>
      err instanceof ValidationError && Boolean(err.fieldErrors?.dateRange),
  );
});
