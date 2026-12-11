import { ExpenseRepository } from '../repositories/expenseRepository.js';
import {
  EXPENSE_CATEGORIES,
  type CategoryTotalDTO,
  type ExpenseCategory,
  type ExpenseDTO,
  type ExpenseRow,
  type SummaryDTO,
} from '../types/expense.js';
import { NotFoundError } from '../utils/errors.js';
import { paiseToRupees } from '../utils/money.js';
import {
  parseExpenseId,
  validateExpenseFilters,
  validateExpensePayload,
} from '../utils/validation.js';
import { BudgetService } from './budgetService.js';

function toExpenseDTO(row: ExpenseRow): ExpenseDTO {
  return {
    id: row.id,
    title: row.title,
    amount: paiseToRupees(row.amount_paise),
    amountPaise: row.amount_paise,
    category: row.category,
    date: row.expense_date,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ExpenseService {
  constructor(
    private readonly expenseRepo: ExpenseRepository,
    private readonly budgetService: BudgetService,
  ) {}

  listExpenses(rawQuery: Record<string, unknown>): ExpenseDTO[] {
    const filters = validateExpenseFilters(rawQuery);
    const rows = this.expenseRepo.findAll(filters);
    return rows.map(toExpenseDTO);
  }

  createExpense(payload: unknown): ExpenseDTO {
    const validated = validateExpensePayload(payload);
    const created = this.expenseRepo.create(validated);
    return toExpenseDTO(created);
  }

  updateExpense(rawId: unknown, payload: unknown): ExpenseDTO {
    const id = parseExpenseId(rawId);
    const validated = validateExpensePayload(payload);
    const updated = this.expenseRepo.update(id, validated);
    if (!updated) {
      throw new NotFoundError(`Expense with ID ${id} was not found.`);
    }
    return toExpenseDTO(updated);
  }

  deleteExpense(rawId: unknown): void {
    const id = parseExpenseId(rawId);
    const deleted = this.expenseRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Expense with ID ${id} was not found.`);
    }
  }

  getSummary(): SummaryDTO {
    const totals = this.expenseRepo.getOverallTotals();
    const rawAggregates = this.expenseRepo.getCategoryAggregates();

    const aggregateMap = new Map<
      ExpenseCategory,
      { totalPaise: number; count: number }
    >();
    for (const row of rawAggregates) {
      aggregateMap.set(row.category as ExpenseCategory, {
        totalPaise: row.total_paise,
        count: row.expense_count,
      });
    }

    const totalSpentPaise = totals.total_paise;
    const categoryTotals: CategoryTotalDTO[] = EXPENSE_CATEGORIES.map(
      (category) => {
        const entry = aggregateMap.get(category) ?? { totalPaise: 0, count: 0 };
        const percentage =
          totalSpentPaise > 0
            ? Number(((entry.totalPaise / totalSpentPaise) * 100).toFixed(1))
            : 0;

        return {
          category,
          amount: paiseToRupees(entry.totalPaise),
          amountPaise: entry.totalPaise,
          count: entry.count,
          percentage,
        };
      },
    );

    let maxPaise = 0;
    for (const item of categoryTotals) {
      if (item.amountPaise > maxPaise) {
        maxPaise = item.amountPaise;
      }
    }

    const tiedTopCategories =
      maxPaise > 0
        ? categoryTotals
            .filter((item) => item.amountPaise === maxPaise)
            .map((item) => item.category)
        : [];

    const highestSpendingCategory =
      tiedTopCategories.length > 0
        ? {
            category: tiedTopCategories[0],
            amount: paiseToRupees(maxPaise),
            amountPaise: maxPaise,
          }
        : null;

    const budget = this.budgetService.getBudgetStatus();

    return {
      totalSpent: paiseToRupees(totalSpentPaise),
      totalSpentPaise,
      expenseCount: totals.expense_count,
      categoryTotals,
      highestSpendingCategory,
      tiedTopCategories,
      budget,
    };
  }
}
