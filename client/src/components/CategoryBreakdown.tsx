import { useState } from 'react';
import type { CategoryTotalDTO, ExpenseCategory } from '../types/expense';
import { formatINR } from '../utils/format';
import { CategoryDonut } from './CategoryDonut';
import { CATEGORY_META, CategoryIcon } from './CategoryIcon';

interface CategoryBreakdownProps {
  categoryTotals: CategoryTotalDTO[];
  totalSpent: number;
  totalSpentPaise: number;
  tiedTopCategories: ExpenseCategory[];
  activeCategory: ExpenseCategory | 'All';
  onToggleCategory: (category: ExpenseCategory) => void;
}

export function CategoryBreakdown({
  categoryTotals,
  totalSpent,
  totalSpentPaise,
  tiedTopCategories,
  activeCategory,
  onToggleCategory,
}: CategoryBreakdownProps) {
  const [hoveredCategory, setHoveredCategory] =
    useState<ExpenseCategory | null>(null);

  const sorted = [...categoryTotals].sort(
    (a, b) => b.amountPaise - a.amountPaise,
  );

  return (
    <aside className="surface-card" aria-label="Spending by category">
      <div className="panel-header">
        <h2 className="panel-title">Spending by Category</h2>
        {activeCategory !== 'All' && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onToggleCategory(activeCategory)}
          >
            Show all
          </button>
        )}
      </div>

      <CategoryDonut
        categoryTotals={categoryTotals}
        totalSpent={totalSpent}
        totalSpentPaise={totalSpentPaise}
        activeCategory={activeCategory}
        hoveredCategory={hoveredCategory}
        onHoverCategory={setHoveredCategory}
        onToggleCategory={onToggleCategory}
      />

      <div className="category-list">
        {sorted.map((item) => {
          const isTop = tiedTopCategories.includes(item.category);
          const isActive = activeCategory === item.category;
          const meta = CATEGORY_META[item.category];

          return (
            <button
              key={item.category}
              type="button"
              className={`category-row-btn ${isActive ? 'active' : ''}`}
              onClick={() => onToggleCategory(item.category)}
              onMouseEnter={() => setHoveredCategory(item.category)}
              onMouseLeave={() => setHoveredCategory(null)}
              aria-pressed={isActive}
              title={`Filter ledger by ${item.category}`}
            >
              <div className="category-row-top">
                <span className="category-name-wrap">
                  <span
                    className="category-icon-badge"
                    style={{
                      backgroundColor: meta.tint,
                      color: meta.color,
                    }}
                  >
                    <CategoryIcon category={item.category} size={13} />
                  </span>
                  <span>{item.category}</span>
                  {isTop && <span className="top-badge">Highest</span>}
                </span>

                <span className="mono-figure" style={{ fontWeight: 600 }}>
                  {formatINR(item.amount)}
                </span>
              </div>

              <div className="category-bar-track">
                <div
                  className="category-bar-fill"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: meta.color,
                  }}
                />
              </div>

              <div
                className="category-row-top"
                style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}
              >
                <span className="tabular-nums">
                  {item.count} {item.count === 1 ? 'expense' : 'expenses'}
                </span>
                <span className="tabular-nums">
                  {item.percentage.toFixed(1)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
