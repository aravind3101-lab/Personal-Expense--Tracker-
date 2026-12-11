import { AlertTriangle, CheckCircle2, Pencil } from 'lucide-react';
import type { BudgetStatusDTO, CategoryTotalDTO } from '../types/expense';
import { formatINR } from '../utils/format';
import { CATEGORY_META } from './CategoryIcon';

interface BudgetCardProps {
  budget: BudgetStatusDTO;
  categoryTotals: CategoryTotalDTO[];
  expenseCount: number;
  onEditBudget: () => void;
}

export function BudgetCard({
  budget,
  categoryTotals,
  expenseCount,
  onEditBudget,
}: BudgetCardProps) {
  const isNearLimit =
    !budget.isExceeded &&
    budget.monthlyBudgetPaise > 0 &&
    budget.utilizationPercent >= 80;

  const statusTone = budget.isExceeded
    ? 'exceeded'
    : isNearLimit
      ? 'warning'
      : 'healthy';

  const activeSegments = categoryTotals
    .filter((c) => c.amountPaise > 0)
    .sort((a, b) => b.amountPaise - a.amountPaise);

  const denominatorPaise =
    budget.monthlyBudgetPaise > 0
      ? Math.max(budget.monthlyBudgetPaise, budget.totalSpentPaise)
      : budget.totalSpentPaise;

  const avgExpenseRupees =
    expenseCount > 0 ? budget.totalSpent / expenseCount : 0;

  return (
    <section
      className="surface-card budget-card"
      aria-label="Monthly budget overview"
    >
      <div className="budget-header">
        <div>
          <p className="section-kicker">Monthly Budget Runway</p>
          <div className="budget-figures">
            <span className="budget-spent mono-figure">
              {formatINR(budget.totalSpent)}
            </span>
            <span className="budget-limit tabular-nums">
              of {formatINR(budget.monthlyBudget)} limit
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onEditBudget}
          aria-label="Edit monthly budget"
        >
          <Pencil size={14} />
          Edit Limit
        </button>
      </div>

      <div
        className="segmented-track"
        role="progressbar"
        aria-valuenow={Math.min(100, Math.round(budget.utilizationPercent))}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Monthly budget allocation by category"
      >
        {denominatorPaise > 0 &&
          activeSegments.map((item) => {
            const widthPct = (item.amountPaise / denominatorPaise) * 100;
            return (
              <div
                key={item.category}
                className="segmented-slice"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: budget.isExceeded
                    ? 'var(--danger-bar)'
                    : CATEGORY_META[item.category].color,
                }}
                title={`${item.category}: ${formatINR(item.amount)} (${item.percentage.toFixed(1)}%)`}
              />
            );
          })}
      </div>

      <div className="budget-footer">
        <span className={`budget-remaining tabular-nums ${statusTone}`}>
          {budget.isExceeded
            ? `${formatINR(budget.remaining)} remaining · Over by ${formatINR(budget.exceededBy)}`
            : `${formatINR(budget.remaining)} remaining`}
        </span>
        <span className="budget-pill-meta tabular-nums">
          <span>
            {budget.monthlyBudgetPaise === 0 && budget.totalSpentPaise > 0
              ? '₹0 budget set'
              : `${budget.utilizationPercent.toFixed(1)}% used`}
          </span>
          {expenseCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Avg {formatINR(avgExpenseRupees)}/entry</span>
            </>
          )}
        </span>
      </div>

      {budget.isExceeded ? (
        <div className="budget-alert exceeded" role="alert">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Budget exceeded:</strong> You have spent{' '}
            <strong className="mono-figure">
              {formatINR(budget.exceededBy)}
            </strong>{' '}
            above your {formatINR(budget.monthlyBudget)} monthly budget.
          </span>
        </div>
      ) : isNearLimit ? (
        <div className="budget-alert warning" role="status">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Approaching limit: You have used{' '}
            <strong className="mono-figure">
              {budget.utilizationPercent.toFixed(1)}%
            </strong>{' '}
            of your monthly budget.
          </span>
        </div>
      ) : (
        <div
          className="budget-pill-meta"
          style={{
            color: 'var(--accent-primary)',
            fontSize: '0.8rem',
            fontWeight: 500,
          }}
        >
          <CheckCircle2 size={15} />
          <span>
            {budget.totalSpentPaise === 0
              ? 'Budget ready — record your first expense to track allocation.'
              : 'On track — your spending is within your monthly limit.'}
          </span>
        </div>
      )}
    </section>
  );
}
