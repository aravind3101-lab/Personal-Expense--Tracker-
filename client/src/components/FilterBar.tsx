import { RotateCcw, Search, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type ExpenseFilters,
} from '../types/expense';
import { formatINR } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface FilterBarProps {
  filters: ExpenseFilters;
  onChange: (next: ExpenseFilters) => void;
  onReset: () => void;
  filteredCount: number;
  filteredTotalRupees: number;
  dateRangeError: string | null;
}

export function FilterBar({
  filters,
  onChange,
  onReset,
  filteredCount,
  filteredTotalRupees,
  dateRangeError,
}: FilterBarProps) {
  const hasActiveFilters =
    filters.category !== 'All' ||
    filters.search.trim() !== '' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  return (
    <div className="filter-bar">
      <div
        className="category-chip-strip"
        role="group"
        aria-label="Filter expenses by category"
      >
        <button
          type="button"
          className={`filter-chip ${filters.category === 'All' ? 'active' : ''}`}
          onClick={() => onChange({ ...filters, category: 'All' })}
          aria-pressed={filters.category === 'All'}
        >
          All Categories
        </button>

        {EXPENSE_CATEGORIES.map((category) => {
          const isActive = filters.category === category;
          return (
            <button
              key={category}
              type="button"
              className={`filter-chip ${isActive ? 'active' : ''}`}
              onClick={() =>
                onChange({
                  ...filters,
                  category: isActive ? 'All' : category,
                })
              }
              aria-pressed={isActive}
            >
              <CategoryIcon category={category} size={13} />
              {category}
            </button>
          );
        })}
      </div>

      <div className="filter-controls">
        <div className="field-wrap">
          <label htmlFor="filter-search" className="field-label-mini">
            Search Title
          </label>
          <div className="search-input-wrap">
            <Search size={15} className="search-icon" />
            <input
              id="filter-search"
              type="text"
              className="input search-input"
              placeholder="e.g., Lunch, Bus Pass..."
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
            />
            {filters.search && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => onChange({ ...filters, search: '' })}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="field-wrap">
          <label htmlFor="filter-start-date" className="field-label-mini">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            className={`input tabular-nums ${dateRangeError ? 'has-error' : ''}`}
            value={filters.startDate}
            onChange={(e) =>
              onChange({ ...filters, startDate: e.target.value })
            }
          />
        </div>

        <div className="field-wrap">
          <label htmlFor="filter-end-date" className="field-label-mini">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            className={`input tabular-nums ${dateRangeError ? 'has-error' : ''}`}
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
          />
        </div>
      </div>

      {dateRangeError && (
        <div className="filter-error-banner" role="alert">
          {dateRangeError}
        </div>
      )}

      {hasActiveFilters && (
        <div className="filter-meta">
          <span className="tabular-nums">
            Showing <strong>{filteredCount}</strong> matching{' '}
            {filteredCount === 1 ? 'expense' : 'expenses'} · Filtered subtotal:{' '}
            <strong className="mono-figure">
              {formatINR(filteredTotalRupees)}
            </strong>
          </span>
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            <RotateCcw size={13} />
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
