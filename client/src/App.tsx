import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  createExpense,
  deleteExpense,
  fetchExpenses,
  fetchSummary,
  updateBudget,
  updateExpense,
} from './api/client';
import { BudgetCard } from './components/BudgetCard';
import { BudgetModal } from './components/BudgetModal';
import { CategoryBreakdown } from './components/CategoryBreakdown';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { ExpenseFormModal } from './components/ExpenseFormModal';
import { ExpenseList } from './components/ExpenseList';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { SummaryStrip } from './components/SummaryStrip';
import type {
  ExpenseCategory,
  ExpenseDTO,
  ExpenseFilters,
  ExpenseFormPayload,
  SummaryDTO,
} from './types/expense';
import { exportExpensesToCsv, formatINR } from './utils/format';

const INITIAL_FILTERS: ExpenseFilters = {
  category: 'All',
  search: '',
  startDate: '',
  endDate: '',
  sortBy: 'date_desc',
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = window.localStorage.getItem('pocketledger-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [expenses, setExpenses] = useState<ExpenseDTO[]>([]);
  const [summary, setSummary] = useState<SummaryDTO | null>(null);
  const [filters, setFilters] = useState<ExpenseFilters>(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseDTO | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<ExpenseDTO | null>(
    null,
  );
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('pocketledger-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const dateRangeError = useMemo(() => {
    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      return 'Start date cannot be after end date.';
    }
    return null;
  }, [filters.startDate, filters.endDate]);

  const effectiveFilters = useMemo<ExpenseFilters>(
    () => ({
      ...filters,
      search: debouncedSearch,
    }),
    [filters, debouncedSearch],
  );

  const loadSummary = useCallback(async () => {
    const summaryData = await fetchSummary();
    setSummary(summaryData);
  }, []);

  const loadExpenses = useCallback(async () => {
    if (dateRangeError) {
      return;
    }
    const listData = await fetchExpenses(effectiveFilters);
    setExpenses(listData);
  }, [effectiveFilters, dateRangeError]);

  const refreshAll = useCallback(async () => {
    setErrorBanner(null);
    try {
      await Promise.all([loadExpenses(), loadSummary()]);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Failed to load data from the server.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [loadExpenses, loadSummary]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const filteredTotalRupees = useMemo(() => {
    const totalPaise = expenses.reduce((sum, item) => sum + item.amountPaise, 0);
    return Number((totalPaise / 100).toFixed(2));
  }, [expenses]);

  function handleOpenAddModal() {
    setEditingExpense(null);
    setIsExpenseModalOpen(true);
  }

  function handleOpenEditModal(expense: ExpenseDTO) {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  }

  async function handleSaveExpense(
    payload: ExpenseFormPayload,
    editingId?: number,
  ) {
    if (editingId !== undefined) {
      const updated = await updateExpense(editingId, payload);
      setToastMessage(
        `Updated "${updated.title}" · ${formatINR(updated.amount)}`,
      );
    } else {
      const created = await createExpense(payload);
      setToastMessage(
        `Added "${created.title}" · ${formatINR(created.amount)}`,
      );
    }
    await refreshAll();
  }

  async function handleConfirmDelete(id: number) {
    const deletedTitle = deletingExpense?.title ?? 'Expense';
    try {
      await deleteExpense(id);
      setDeletingExpense(null);
      setToastMessage(`Deleted "${deletedTitle}"`);
      await refreshAll();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to delete expense.',
      );
      setDeletingExpense(null);
    }
  }

  async function handleSaveBudget(monthlyBudget: string) {
    const updated = await updateBudget(monthlyBudget);
    await loadSummary();
    setToastMessage(
      `Monthly budget updated to ${formatINR(updated.monthlyBudget)}`,
    );
  }

  function handleToggleCategoryFilter(category: ExpenseCategory) {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? 'All' : category,
    }));
  }

  function handleResetFilters() {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      sortBy: prev.sortBy,
    }));
  }

  function handleExportCsv() {
    exportExpensesToCsv(expenses);
    setToastMessage(`Exported ${expenses.length} expenses to CSV`);
  }

  return (
    <div className="app-shell">
      <Header
        onAddExpense={handleOpenAddModal}
        onEditBudget={() => setIsBudgetModalOpen(true)}
        onExportCsv={handleExportCsv}
        canExport={expenses.length > 0}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
      />

      {errorBanner && (
        <div className="global-error" role="alert">
          <span>{errorBanner}</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={refreshAll}
          >
            Retry
          </button>
        </div>
      )}

      {summary && (
        <div className="overview-grid">
          <BudgetCard
            budget={summary.budget}
            categoryTotals={summary.categoryTotals}
            expenseCount={summary.expenseCount}
            onEditBudget={() => setIsBudgetModalOpen(true)}
          />
          <SummaryStrip summary={summary} />
        </div>
      )}

      <main className="workspace-grid">
        <section className="surface-card" aria-label="Expense ledger">
          <FilterBar
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
            filteredCount={expenses.length}
            filteredTotalRupees={filteredTotalRupees}
            dateRangeError={dateRangeError}
          />

          <ExpenseList
            expenses={expenses}
            totalRecordedCount={summary?.expenseCount ?? 0}
            sortBy={filters.sortBy}
            onSortChange={(sortBy) =>
              setFilters((prev) => ({ ...prev, sortBy }))
            }
            onEdit={handleOpenEditModal}
            onDelete={setDeletingExpense}
            onAddExpense={handleOpenAddModal}
            onResetFilters={handleResetFilters}
            isLoading={isLoading}
          />
        </section>

        {summary && (
          <CategoryBreakdown
            categoryTotals={summary.categoryTotals}
            totalSpent={summary.totalSpent}
            totalSpentPaise={summary.totalSpentPaise}
            tiedTopCategories={summary.tiedTopCategories}
            activeCategory={filters.category}
            onToggleCategory={handleToggleCategoryFilter}
          />
        )}
      </main>

      <ExpenseFormModal
        isOpen={isExpenseModalOpen}
        editingExpense={editingExpense}
        onClose={() => setIsExpenseModalOpen(false)}
        onSubmit={handleSaveExpense}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        currentBudget={summary?.budget.monthlyBudget ?? 5000}
        currentSpent={summary?.totalSpent ?? 0}
        onClose={() => setIsBudgetModalOpen(false)}
        onSave={handleSaveBudget}
      />

      <ConfirmDeleteModal
        expense={deletingExpense}
        onCancel={() => setDeletingExpense(null)}
        onConfirm={handleConfirmDelete}
      />

      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          <Check size={15} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
