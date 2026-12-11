import type { CategoryTotalDTO, ExpenseCategory } from '../types/expense';
import { formatINR } from '../utils/format';
import { CATEGORY_META } from './CategoryIcon';

interface CategoryDonutProps {
  categoryTotals: CategoryTotalDTO[];
  totalSpent: number;
  totalSpentPaise: number;
  activeCategory: ExpenseCategory | 'All';
  hoveredCategory: ExpenseCategory | null;
  onHoverCategory: (category: ExpenseCategory | null) => void;
  onToggleCategory: (category: ExpenseCategory) => void;
}

export function CategoryDonut({
  categoryTotals,
  totalSpent,
  totalSpentPaise,
  activeCategory,
  hoveredCategory,
  onHoverCategory,
  onToggleCategory,
}: CategoryDonutProps) {
  const size = 176;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const nonZero = categoryTotals.filter((c) => c.amountPaise > 0);
  const focusedCategory =
    hoveredCategory ?? (activeCategory !== 'All' ? activeCategory : null);
  const focusedItem = focusedCategory
    ? categoryTotals.find((c) => c.category === focusedCategory)
    : null;

  let cumulativeFraction = 0;

  return (
    <div className="donut-wrapper">
      <div className="donut-svg-container">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Spending distribution by category"
        >
          {/* Base Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth={strokeWidth}
          />

          {totalSpentPaise > 0 &&
            nonZero.map((item) => {
              const fraction = item.amountPaise / totalSpentPaise;
              const dashLength = Math.max(0, fraction * circumference);
              const gapOffset = circumference * (1 - cumulativeFraction);
              cumulativeFraction += fraction;

              const isEmphasized =
                focusedCategory === item.category ||
                (focusedCategory === null && nonZero.length === 1);

              return (
                <circle
                  key={item.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={CATEGORY_META[item.category].color}
                  strokeWidth={isEmphasized ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={gapOffset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  style={{
                    cursor: 'pointer',
                    opacity:
                      focusedCategory && focusedCategory !== item.category
                        ? 0.35
                        : 1,
                    transition:
                      'stroke-width 0.16s ease, opacity 0.16s ease, stroke-dasharray 0.3s ease',
                  }}
                  onMouseEnter={() => onHoverCategory(item.category)}
                  onMouseLeave={() => onHoverCategory(null)}
                  onClick={() => onToggleCategory(item.category)}
                />
              );
            })}
        </svg>

        <div className="donut-center">
          <span className="donut-center-label">
            {focusedItem ? focusedItem.category : 'Total Spent'}
          </span>
          <span className="donut-center-value mono-figure">
            {formatINR(focusedItem ? focusedItem.amount : totalSpent)}
          </span>
          <span className="donut-center-sub tabular-nums">
            {focusedItem
              ? `${focusedItem.percentage.toFixed(1)}% of spend`
              : totalSpentPaise === 0
                ? 'No spend yet'
                : `${nonZero.length} active ${nonZero.length === 1 ? 'category' : 'categories'}`}
          </span>
        </div>
      </div>
    </div>
  );
}
