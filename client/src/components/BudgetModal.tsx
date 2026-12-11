import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiRequestError } from '../api/client';
import { formatINR } from '../utils/format';

interface BudgetModalProps {
  isOpen: boolean;
  currentBudget: number;
  currentSpent: number;
  onClose: () => void;
  onSave: (monthlyBudget: string) => Promise<void>;
}

export function BudgetModal({
  isOpen,
  currentBudget,
  currentSpent,
  onClose,
  onSave,
}: BudgetModalProps) {
  const [budgetInput, setBudgetInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setBudgetInput(currentBudget.toString());
    setError(null);
    setIsSaving(false);
  }, [isOpen, currentBudget]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isSaving) {
      return;
    }

    const trimmed = budgetInput.trim();
    if (!trimmed) {
      setError('Monthly budget is required.');
      return;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      if (trimmed.startsWith('-')) {
        setError('Monthly budget cannot be negative.');
      } else if (/^\d+\.\d{3,}$/.test(trimmed)) {
        setError('Monthly budget can have at most 2 decimal places.');
      } else {
        setError('Enter a valid monthly budget amount.');
      }
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSave(trimmed);
      onClose();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.fieldErrors.monthlyBudget ?? err.message);
      } else {
        setError('Failed to update monthly budget.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h2 id="budget-modal-title" className="modal-title">
            Set Monthly Budget
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <p className="empty-copy" style={{ maxWidth: 'none', margin: 0 }}>
              Current recorded spending is{' '}
              <strong className="tabular-nums">
                {formatINR(currentSpent)}
              </strong>
              . Setting a budget below your current spending will trigger an
              over-budget warning.
            </p>

            <div className="form-field">
              <label htmlFor="monthly-budget-input" className="form-label">
                Monthly Budget Limit (INR)
              </label>
              <div className="input-prefix-wrap">
                <span className="input-prefix">₹</span>
                <input
                  id="monthly-budget-input"
                  type="text"
                  inputMode="decimal"
                  className={`input input-with-prefix tabular-nums ${
                    error ? 'has-error' : ''
                  }`}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  autoFocus
                />
              </div>
              {error && <span className="field-error">{error}</span>}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
