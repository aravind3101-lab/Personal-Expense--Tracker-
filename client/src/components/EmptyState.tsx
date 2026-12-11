import { ReceiptText, SearchX } from 'lucide-react';

interface EmptyStateProps {
  variant: 'no-expenses' | 'no-matches';
  onAddExpense: () => void;
  onResetFilters: () => void;
}

export function EmptyState({
  variant,
  onAddExpense,
  onResetFilters,
}: EmptyStateProps) {
  if (variant === 'no-matches') {
    return (
      <div className="empty-state">
        <div className="empty-icon-box">
          <SearchX size={20} />
        </div>
        <h3 className="empty-title">No matching expenses found</h3>
        <p className="empty-copy">
          Try adjusting your search query, category selection, or date range.
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onResetFilters}
        >
          Reset filters
        </button>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <div className="empty-icon-box">
        <ReceiptText size={20} />
      </div>
      <h3 className="empty-title">No expenses recorded yet</h3>
      <p className="empty-copy">
        Start tracking your daily spending to see category breakdowns and how
        much of your monthly budget remains.
      </p>
      <button type="button" className="btn btn-primary" onClick={onAddExpense}>
        Add your first expense
      </button>
    </div>
  );
}
