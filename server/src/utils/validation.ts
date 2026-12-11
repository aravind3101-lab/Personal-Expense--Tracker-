import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseFilters,
  type ExpenseSortBy,
  type ValidatedExpenseInput,
} from '../types/expense.js';
import { type FieldErrors, ValidationError } from './errors.js';
import { parseBudgetAmountToPaise, parseExpenseAmountToPaise } from './money.js';

const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 300;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  if (!ISO_DATE_REGEX.test(trimmed)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function isValidCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === 'string' &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(value)
  );
}

export function parseExpenseId(rawId: unknown): number {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError('Invalid expense ID.');
  }
  return num;
}

export function validateExpensePayload(payload: unknown): ValidatedExpenseInput {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid request payload.');
  }

  const body = payload as Record<string, unknown>;
  const fieldErrors: FieldErrors = {};

  // Title validation
  const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
  if (!rawTitle) {
    fieldErrors.title = 'Expense title cannot be empty or only spaces.';
  } else if (rawTitle.length > MAX_TITLE_LENGTH) {
    fieldErrors.title = `Expense title cannot exceed ${MAX_TITLE_LENGTH} characters.`;
  }

  // Amount validation
  const amountResult = parseExpenseAmountToPaise(body.amount);
  if (!amountResult.ok) {
    fieldErrors.amount = amountResult.error;
  }

  // Category validation
  if (!isValidCategory(body.category)) {
    fieldErrors.category = `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}.`;
  }

  // Date validation
  const rawDate = typeof body.date === 'string' ? body.date.trim() : '';
  if (!rawDate) {
    fieldErrors.date = 'Expense date is required.';
  } else if (!isValidCalendarDate(rawDate)) {
    fieldErrors.date = 'Please enter a valid calendar date (YYYY-MM-DD).';
  }

  // Optional description validation
  let description = '';
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      fieldErrors.description = 'Description must be text.';
    } else {
      description = body.description.trim();
      if (description.length > MAX_DESCRIPTION_LENGTH) {
        fieldErrors.description = `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError('Please fix the highlighted fields.', fieldErrors);
  }

  return {
    title: rawTitle,
    amountPaise: (amountResult as { ok: true; paise: number }).paise,
    category: body.category as ExpenseCategory,
    date: rawDate,
    description,
  };
}

export function validateBudgetPayload(payload: unknown): number {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid budget payload.');
  }
  const body = payload as Record<string, unknown>;
  const result = parseBudgetAmountToPaise(body.monthlyBudget);
  if (!result.ok) {
    throw new ValidationError(result.error, { monthlyBudget: result.error });
  }
  return result.paise;
}

export function validateExpenseFilters(query: Record<string, unknown>): ExpenseFilters {
  const filters: ExpenseFilters = {};
  const fieldErrors: FieldErrors = {};

  if (typeof query.category === 'string' && query.category.trim() !== '' && query.category !== 'All') {
    if (!isValidCategory(query.category)) {
      fieldErrors.category = 'Invalid category filter.';
    } else {
      filters.category = query.category;
    }
  }

  if (typeof query.search === 'string') {
    const trimmedSearch = query.search.trim();
    if (trimmedSearch.length > 0) {
      filters.search = trimmedSearch;
    }
  }

  if (typeof query.startDate === 'string' && query.startDate.trim() !== '') {
    const startDate = query.startDate.trim();
    if (!isValidCalendarDate(startDate)) {
      fieldErrors.startDate = 'Invalid start date.';
    } else {
      filters.startDate = startDate;
    }
  }

  if (typeof query.endDate === 'string' && query.endDate.trim() !== '') {
    const endDate = query.endDate.trim();
    if (!isValidCalendarDate(endDate)) {
      fieldErrors.endDate = 'Invalid end date.';
    } else {
      filters.endDate = endDate;
    }
  }

  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    fieldErrors.dateRange = 'Start date cannot be after end date.';
  }

  if (typeof query.sortBy === 'string' && query.sortBy.trim() !== '') {
    const allowed: ExpenseSortBy[] = ['date_desc', 'amount_desc', 'amount_asc'];
    if (allowed.includes(query.sortBy as ExpenseSortBy)) {
      filters.sortBy = query.sortBy as ExpenseSortBy;
    } else {
      fieldErrors.sortBy = 'Invalid sort option.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError('Invalid filter parameters.', fieldErrors);
  }

  return filters;
}
