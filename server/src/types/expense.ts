export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel', 'Shopping',
  'Bills',
  'Entertainment',
  'Others',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type ExpenseSortBy = 'date_desc' | 'amount_desc' | 'amount_asc';

export interface ExpenseRow {
  id: number;
  title: string;
  amount_paise: number;
  category: ExpenseCategory;
  expense_date: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseDTO {
  id: number;
  title: string;
  amount: number;
  amountPaise: number;
  category: ExpenseCategory;
  date: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ValidatedExpenseInput {
  title: string;
  amountPaise: number;
  category: ExpenseCategory;
  date: string;
  description: string;
}

export interface ExpenseFilters {
  category?: ExpenseCategory;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: ExpenseSortBy;
}

export interface CategoryTotalDTO {
  category: ExpenseCategory;
  amount: number;
  amountPaise: number;
  count: number;
  percentage: number;
}

export interface BudgetStatusDTO {
  monthlyBudget: number;
  monthlyBudgetPaise: number;
  totalSpent: number;
  totalSpentPaise: number;
  remaining: number;
  remainingPaise: number;
  isExceeded: boolean;
  exceededBy: number;
  exceededByPaise: number;
  utilizationPercent: number;
  updatedAt: string;
}

export interface SummaryDTO {
  totalSpent: number;
  totalSpentPaise: number;
  expenseCount: number;
  categoryTotals: CategoryTotalDTO[];
  highestSpendingCategory: {
    category: ExpenseCategory;
    amount: number;
    amountPaise: number;
  } | null;
  tiedTopCategories: ExpenseCategory[];
  budget: BudgetStatusDTO;
}
