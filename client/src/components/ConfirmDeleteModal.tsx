import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ExpenseDTO } from '../types/expense';
import { formatINR, formatShortDate } from '../utils/format';

interface ConfirmDeleteModalProps {
  expense: ExpenseDTO | null;
  onCancel: () => void;
  onConfirm: (id: number) => Promise<void>;
}

export function ConfirmDeleteModal({
  expense,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setIsDeleting(false);
  }, [expense]);

  useEffect(() => {
    if (!expense) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expense, isDeleting, onCancel]);

  if (!expense) {
    return null;
  }

  async function handleConfirm() {
    if (!expense || isDeleting) {
      return;
    }
    setIsDeleting(true);
    try {
      await onConfirm(expense.id);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h2 id="delete-modal-title" className="modal-title">
            Delete Expense
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ margin: 0, fontSize: '0.92rem' }}>
            Are you sure you want to delete this expense? Your spending summary
            and remaining budget will update immediately.
          </p>

          <div className="delete-preview-box">
            <div>
              <div style={{ fontWeight: 600 }}>{expense.title}</div>
              <div className="summary-subtext tabular-nums">
                {expense.category} · {formatShortDate(expense.date)}
              </div>
            </div>
            <div className="tabular-nums" style={{ fontWeight: 700 }}>
              {formatINR(expense.amount)}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
            autoFocus
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete Expense'}
          </button>
        </div>
      </div>
    </div>
  );
}
