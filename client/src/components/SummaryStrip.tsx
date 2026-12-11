import type { SummaryDTO } from '../types/expense';
import { formatINR } from '../utils/format';

interface SummaryStripProps {
  summary: SummaryDTO;
}

export function SummaryStrip({ summary }: SummaryStripProps) {
  const topLabel = (() => {
    if (!summary.highestSpendingCategory) {
      return '—';
    }
    if (summary.tiedTopCategories.length > 1) {
      return summary.tiedTopCategories.join(' & ');
    }
    return summary.highestSpendingCategory.category;
  })();

  const topSubtext = summary.highestSpendingCategory
    ? `${formatINR(summary.highestSpendingCategory.amount)} spent`
    : 'No expenses recorded';

  return (
    <section
      className="surface-card summary-strip"
      aria-label="Expense summary metrics"
    >
      <div className="summary-cell">
        <span className="section-kicker">Total Spent</span>
        <span className="summary-value mono-figure">
          {formatINR(summary.totalSpent)}
        </span>
        <span className="summary-subtext">All recorded expenses</span>
      </div>

      <div className="summary-cell">
        <span className="section-kicker">Total Expenses</span>
        <span className="summary-value mono-figure">
          {summary.expenseCount}
        </span>
        <span className="summary-subtext">
          {summary.expenseCount === 1 ? 'entry logged' : 'entries logged'}
        </span>
      </div>

      <div className="summary-cell">
        <span className="section-kicker">Highest Category</span>
        <span className="summary-value">{topLabel}</span>
        <span className="summary-subtext mono-figure">{topSubtext}</span>
      </div>

      <div className="summary-cell">
        <span className="section-kicker">
          {summary.budget.isExceeded ? 'Over Budget By' : 'Remaining Budget'}
        </span>
        <span
          className="summary-value mono-figure"
          style={{
            color: summary.budget.isExceeded
              ? 'var(--danger-ink)'
              : 'var(--accent-primary)',
          }}
        >
          {summary.budget.isExceeded
            ? formatINR(summary.budget.exceededBy)
            : formatINR(summary.budget.remaining)}
        </span>
        <span className="summary-subtext tabular-nums">
          Budget: {formatINR(summary.budget.monthlyBudget)}
        </span>
      </div>
    </section>
  );
}
