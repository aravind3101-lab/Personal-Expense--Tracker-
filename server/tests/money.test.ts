import assert from 'node:assert/strict';
import test from 'node:test';
import {
  paiseToRupees,
  parseBudgetAmountToPaise,
  parseExpenseAmountToPaise,
} from '../src/utils/money.js';

test('parseExpenseAmountToPaise handles integers and up to 2 decimal places accurately', () => {
  assert.deepEqual(parseExpenseAmountToPaise(250), { ok: true, paise: 25000 });
  assert.deepEqual(parseExpenseAmountToPaise('199.99'), {
    ok: true,
    paise: 19999,
  });
  assert.deepEqual(parseExpenseAmountToPaise('0.01'), { ok: true, paise: 1 });
  assert.deepEqual(parseExpenseAmountToPaise('  1200.5 '), {
    ok: true,
    paise: 120050,
  });

  // Avoid floating-point drift when summing decimals
  const a = parseExpenseAmountToPaise('0.10');
  const b = parseExpenseAmountToPaise('0.20');
  assert.equal(a.ok && b.ok, true);
  if (a.ok && b.ok) {
    assert.equal(paiseToRupees(a.paise + b.paise), 0.3);
  }
});

test('parseExpenseAmountToPaise rejects zero, negative, non-numeric, and >2 decimals', () => {
  assert.equal(parseExpenseAmountToPaise(0).ok, false);
  assert.equal(parseExpenseAmountToPaise('0.00').ok, false);
  assert.equal(parseExpenseAmountToPaise(-25).ok, false);
  assert.equal(parseExpenseAmountToPaise('-10.50').ok, false);
  assert.equal(parseExpenseAmountToPaise('').ok, false);
  assert.equal(parseExpenseAmountToPaise('abc').ok, false);
  assert.equal(parseExpenseAmountToPaise('10.123').ok, false);
  assert.equal(parseExpenseAmountToPaise(Number.NaN).ok, false);
});

test('parseBudgetAmountToPaise allows zero but rejects negative values', () => {
  assert.deepEqual(parseBudgetAmountToPaise(0), { ok: true, paise: 0 });
  assert.deepEqual(parseBudgetAmountToPaise('5000'), {
    ok: true,
    paise: 500000,
  });
  assert.equal(parseBudgetAmountToPaise(-1).ok, false);
});
