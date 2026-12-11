import { BudgetRepository } from '../repositories/budgetRepository.js';
import { ExpenseRepository } from '../repositories/expenseRepository.js';
import type { BudgetStatusDTO } from '../types/expense.js';
import { paiseToRupees } from '../utils/money.js';
import { validateBudgetPayload } from '../utils/validation.js';

export class BudgetService {
  constructor(
    private readonly budgetRepo: BudgetRepository,
    private readonly expenseRepo: ExpenseRepository,
  ) {}

  getBudgetStatus(): BudgetStatusDTO {
    const budgetRow = this.budgetRepo.getBudget();
    const { total_paise: totalSpentPaise } = this.expenseRepo.getOverallTotals();
    return this.computeStatus(
      budgetRow.monthly_budget_paise,
      totalSpentPaise,
      budgetRow.updated_at,
    );
  }

  updateMonthlyBudget(payload: unknown): BudgetStatusDTO {
    const budgetPaise = validateBudgetPayload(payload);
    const updated = this.budgetRepo.updateBudget(budgetPaise);
    const { total_paise: totalSpentPaise } = this.expenseRepo.getOverallTotals();
    return this.computeStatus(
      updated.monthly_budget_paise,
      totalSpentPaise,
      updated.updated_at,
    );
  }

  computeStatus(
    monthlyBudgetPaise: number,
    totalSpentPaise: number,
    updatedAt: string,
  ): BudgetStatusDTO {
    const remainingPaise = monthlyBudgetPaise - totalSpentPaise;
    const isExceeded = remainingPaise < 0;
    const exceededByPaise = isExceeded ? Math.abs(remainingPaise) : 0;

    let utilizationPercent = 0;
    if (monthlyBudgetPaise > 0) {
      utilizationPercent = Number(
        ((totalSpentPaise / monthlyBudgetPaise) * 100).toFixed(1),
      );
    } else if (totalSpentPaise > 0) {
      utilizationPercent = 100;
    }

    return {
      monthlyBudget: paiseToRupees(monthlyBudgetPaise),
      monthlyBudgetPaise,
      totalSpent: paiseToRupees(totalSpentPaise),
      totalSpentPaise,
      remaining: paiseToRupees(remainingPaise),
      remainingPaise,
      isExceeded,
      exceededBy: paiseToRupees(exceededByPaise),
      exceededByPaise,
      utilizationPercent,
      updatedAt,
    };
  }
}
