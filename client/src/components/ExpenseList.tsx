import { Pencil, Trash2 } from 'lucide-react';
import type { ExpenseDTO, ExpenseSortBy } from '../types/expense';
import { formatINR, formatShortDate } from '../utils/format';
import { CATEGORY_META, CategoryIcon } from './CategoryIcon';
import { EmptyState } from './EmptyState';

interface ExpenseListProps {
  expenses: ExpenseDTO[];
  totalRecordedCount: number;
  sortBy: ExpenseSortBy;
  onSortChange: (sortBy: ExpenseSortBy) => void;
  onEdit: (expense: ExpenseDTO) => void;
  onDelete: (expense: ExpenseDTO) => void;
  onAddExpense: () => void;
  onResetFilters: () => void;
  isLoading: boolean;
}

export function ExpenseList({
  expenses,
  totalRecordedCount,
  sortBy,
  onSortChange,
  onEdit,
  onDelete,
  onAddExpense,
  onResetFilters,
  isLoading,
}: ExpenseListProps) {
  return (
    <>
      <div className="panel-header">
        <h2 className="panel-title">
          Expense Ledger{' '}
          <span className="summary-subtext tabular-nums">
            ({expenses.length})
          </span>
        </h2>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.8rem',
            color: 'var(--ink-muted)',
          }}
        >
          Sort:
          <select
            className="select sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as ExpenseSortBy)}
            aria-label="Sort expenses"
          >
            <option value="date_desc">Date (Newest first)</option>
            <option value="amount_desc">Amount (High to Low)</option>
            <option value="amount_asc">Amount (Low to High)</option>
          </select>
        </label>
      </div>

      {isLoading && expenses.length === 0 ? (
        <div className="empty-state">
          <p className="empty-copy">Loading expenses...</p>
        </div>
      ) : expenses.length === 0 ? (
        <EmptyState
          variant={totalRecordedCount === 0 ? 'no-expenses' : 'no-matches'}
          onAddExpense={onAddExpense}
          onResetFilters={onResetFilters}
        />
      ) : (
        <div>
          <div className="expense-list-header" aria-hidden="true">
            <span>Date</span>
            <span>Expense</span>
            <span>Category</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Actions</span>
          </div>

          {expenses.map((expense) => {
            const meta = CATEGORY_META[expense.category];
            return (
              <div key={expense.id} className="expense-row">
                <div className="expense-main">
                  <div className="expense-title">{expense.title}</div>
                  {expense.description && (
                    <div className="expense-desc">{expense.description}</div>
                  )}
                </div>

                <div className="expense-meta-mobile">
                  <span className="expense-date tabular-nums">
                    {formatShortDate(expense.date)}
                  </span>

                  <span
                    className="category-pill"
                    style={{
                      backgroundColor: meta.tint,
                      borderColor: meta.border,
                      color: meta.color,
                    }}
                  >
                    <CategoryIcon category={expense.category} size={12} />
                    {expense.category}
                  </span>
                </div>

                <div className="expense-amount mono-figure">
                  {formatINR(expense.amount)}
                </div>

                <div className="expense-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onEdit(expense)}
                    aria-label={`Edit ${expense.title}`}
                    title="Edit expense"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => onDelete(expense)}
                    aria-label={`Delete ${expense.title}`}
                    title="Delete expense"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
