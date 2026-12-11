import type { ExpenseCategory, ExpenseDTO } from '../types/expense';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatShortDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate;
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return dateFormatter.format(utcDate);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const CATEGORY_COLOR_MAP: Record<ExpenseCategory, string> = {
  Food: '#15803d',
  Travel: '#0369a1',
  Shopping: '#6d28d9',
  Bills: '#b45309',
  Entertainment: '#be185d',
  Others: '#52525b',
};

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportExpensesToCsv(expenses: ExpenseDTO[]): void {
  const headers = ['Date', 'Title', 'Category', 'Amount (INR)', 'Description'];
  const rows = expenses.map((item) => [
    escapeCsvCell(item.date),
    escapeCsvCell(item.title),
    escapeCsvCell(item.category),
    escapeCsvCell(item.amount.toFixed(2)),
    escapeCsvCell(item.description),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join(
    '\r\n',
  );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `expenses-${getTodayIsoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
