import {
  Download,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
  Wallet,
} from 'lucide-react';

interface HeaderProps {
  onAddExpense: () => void;
  onEditBudget: () => void;
  onExportCsv: () => void;
  canExport: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Header({
  onAddExpense,
  onEditBudget,
  onExportCsv,
  canExport,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="brand-group">
        <div className="brand-mark" aria-hidden="true">
          <Wallet size={20} strokeWidth={2} />
        </div>
        <div>
          <h1 className="brand-title">
            PocketLedger
            <span className="brand-badge">Student Edition</span>
          </h1>
          <p className="brand-subtitle">
            Personal monthly expense &amp; budget ledger
          </p>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="icon-btn icon-btn-outlined"
          onClick={onToggleTheme}
          aria-label={
            theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
          }
          title={theme === 'light' ? 'Dark mode' : 'Light mode'}
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onExportCsv}
          disabled={!canExport}
          title={
            canExport
              ? 'Export currently visible expenses to CSV'
              : 'Add expenses to export'
          }
        >
          <Download size={16} />
          Export CSV
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onEditBudget}
        >
          <SlidersHorizontal size={16} />
          Set Budget
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onAddExpense}
        >
          <Plus size={16} />
          Add Expense
        </button>
      </div>
    </header>
  );
}
