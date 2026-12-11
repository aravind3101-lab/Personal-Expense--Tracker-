import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiRequestError } from '../api/client';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseDTO,
  type ExpenseFormPayload,
} from '../types/expense';
import { getTodayIsoDate } from '../utils/format';
import { CATEGORY_META, CategoryIcon } from './CategoryIcon';

interface ExpenseFormModalProps {
  isOpen: boolean;
  editingExpense: ExpenseDTO | null;
  onClose: () => void;
  onSubmit: (payload: ExpenseFormPayload, editingId?: number) => Promise<void>;
}

function isValidIsoCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 1970 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function ExpenseFormModal({
  isOpen,
  editingExpense,
  onClose,
  onSubmit,
}: ExpenseFormModalProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [date, setDate] = useState(getTodayIsoDate());
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(editingExpense.amount.toString());
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setDescription(editingExpense.description);
    } else {
      setTitle('');
      setAmount('');
      setCategory('Food');
      setDate(getTodayIsoDate());
      setDescription('');
    }
    setFieldErrors({});
    setGeneralError(null);
    setIsSubmitting(false);
  }, [isOpen, editingExpense]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  function validateLocally(): Record<string, string> {
    const errors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      errors.title = 'Expense title cannot be empty or only spaces.';
    } else if (trimmedTitle.length > 120) {
      errors.title = 'Expense title cannot exceed 120 characters.';
    }

    const trimmedAmount = amount.trim();
    if (!trimmedAmount) {
      errors.amount = 'Amount is required.';
    } else if (!/^\d+(\.\d{1,2})?$/.test(trimmedAmount)) {
      if (/^\d+\.\d{3,}$/.test(trimmedAmount)) {
        errors.amount = 'Amount can have at most 2 decimal places.';
      } else if (trimmedAmount.startsWith('-')) {
        errors.amount = 'Amount must be greater than zero.';
      } else {
        errors.amount = 'Enter a valid numeric amount.';
      }
    } else if (Number(trimmedAmount) <= 0) {
      errors.amount = 'Amount must be greater than zero.';
    }

    if (!date.trim()) {
      errors.date = 'Expense date is required.';
    } else if (!isValidIsoCalendarDate(date.trim())) {
      errors.date = 'Please enter a valid calendar date.';
    }

    if (description.trim().length > 300) {
      errors.description = 'Description cannot exceed 300 characters.';
    }

    return errors;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    const localErrors = validateLocally();
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    setGeneralError(null);
    setIsSubmitting(true);

    try {
      await onSubmit(
        {
          title: title.trim(),
          amount: amount.trim(),
          category,
          date: date.trim(),
          description: description.trim(),
        },
        editingExpense?.id,
      );
      onClose();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (Object.keys(err.fieldErrors).length > 0) {
          setFieldErrors(err.fieldErrors);
        } else {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Unable to save expense. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h2 id="expense-modal-title" className="modal-title">
            {editingExpense ? 'Edit Expense' : 'Record New Expense'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {generalError && (
              <div className="filter-error-banner" role="alert">
                {generalError}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="expense-title" className="form-label">
                Expense Title
              </label>
              <input
                id="expense-title"
                type="text"
                className={`input ${fieldErrors.title ? 'has-error' : ''}`}
                placeholder="e.g., Campus Canteen Lunch"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
              {fieldErrors.title && (
                <span className="field-error">{fieldErrors.title}</span>
              )}
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="expense-amount" className="form-label">
                  Amount (INR)
                </label>
                <div className="input-prefix-wrap">
                  <span className="input-prefix">₹</span>
                  <input
                    id="expense-amount"
                    type="text"
                    inputMode="decimal"
                    className={`input input-with-prefix mono-figure ${
                      fieldErrors.amount ? 'has-error' : ''
                    }`}
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                {fieldErrors.amount && (
                  <span className="field-error">{fieldErrors.amount}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="expense-date" className="form-label">
                  Expense Date
                </label>
                <input
                  id="expense-date"
                  type="date"
                  className={`input tabular-nums ${fieldErrors.date ? 'has-error' : ''}`}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                {fieldErrors.date && (
                  <span className="field-error">{fieldErrors.date}</span>
                )}
              </div>
            </div>

            <div className="form-field">
              <span className="form-label" id="expense-category-label">
                Category
              </span>
              <div
                className="category-picker-grid"
                role="radiogroup"
                aria-labelledby="expense-category-label"
              >
                {EXPENSE_CATEGORIES.map((cat) => {
                  const isSelected = category === cat;
                  const meta = CATEGORY_META[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`category-picker-btn ${isSelected ? 'selected' : ''}`}
                      onClick={() => setCategory(cat)}
                    >
                      <span
                        style={{
                          color: meta.color,
                          display: 'inline-flex',
                        }}
                      >
                        <CategoryIcon category={cat} size={15} />
                      </span>
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>
              {fieldErrors.category && (
                <span className="field-error">{fieldErrors.category}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="expense-desc" className="form-label">
                Description{' '}
                <span className="form-label-muted">(Optional)</span>
              </label>
              <textarea
                id="expense-desc"
                className={`textarea ${fieldErrors.description ? 'has-error' : ''}`}
                placeholder="Optional note, e.g., Monthly metro pass recharge"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {fieldErrors.description && (
                <span className="field-error">{fieldErrors.description}</span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Saving...'
                : editingExpense
                  ? 'Save Changes'
                  : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
