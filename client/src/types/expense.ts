export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Entertainment',
  'Others',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type ExpenseSortBy = 'date_desc' | 'amount_desc' | 'amount_asc';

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

export interface ExpenseFilters {
  category: ExpenseCategory | 'All';
  search: string;
  startDate: string;
  endDate: string;
  sortBy: ExpenseSortBy;
}

export interface ExpenseFormPayload {
  title: string;
  amount: string;
  category: ExpenseCategory;
  date: string;
  description: string;
}
