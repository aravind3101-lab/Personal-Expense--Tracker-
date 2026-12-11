import type {
  BudgetStatusDTO,
  ExpenseDTO,
  ExpenseFilters,
  ExpenseFormPayload,
  SummaryDTO,
} from '../types/expense';

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    const fieldErrors =
      data?.fieldErrors && typeof data.fieldErrors === 'object'
        ? (data.fieldErrors as Record<string, string>)
        : {};
    throw new ApiRequestError(message, response.status, fieldErrors);
  }

  return data as T;
}

export async function fetchExpenses(
  filters: ExpenseFilters,
): Promise<ExpenseDTO[]> {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== 'All') {
    params.set('category', filters.category);
  }
  if (filters.search.trim()) {
    params.set('search', filters.search.trim());
  }
  if (filters.startDate) {
    params.set('startDate', filters.startDate);
  }
  if (filters.endDate) {
    params.set('endDate', filters.endDate);
  }
  if (filters.sortBy) {
    params.set('sortBy', filters.sortBy);
  }

  const query = params.toString();
  const data = await requestJson<{ expenses: ExpenseDTO[] }>(
    `/api/expenses${query ? `?${query}` : ''}`,
  );
  return data.expenses;
}

export async function createExpense(
  payload: ExpenseFormPayload,
): Promise<ExpenseDTO> {
  const data = await requestJson<{ expense: ExpenseDTO }>('/api/expenses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.expense;
}

export async function updateExpense(
  id: number,
  payload: ExpenseFormPayload,
): Promise<ExpenseDTO> {
  const data = await requestJson<{ expense: ExpenseDTO }>(
    `/api/expenses/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
  return data.expense;
}

export async function deleteExpense(id: number): Promise<void> {
  await requestJson<{ deleted: boolean }>(`/api/expenses/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchSummary(): Promise<SummaryDTO> {
  return requestJson<SummaryDTO>('/api/summary');
}

export async function updateBudget(
  monthlyBudget: string,
): Promise<BudgetStatusDTO> {
  const data = await requestJson<{ budget: BudgetStatusDTO }>('/api/budget', {
    method: 'PUT',
    body: JSON.stringify({ monthlyBudget }),
  });
  return data.budget;
}
