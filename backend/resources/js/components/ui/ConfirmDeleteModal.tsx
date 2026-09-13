import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { AppButton } from './AppButton';

export interface ConfirmDeleteModalProps {
  open: boolean;
  title?: string;
  message?: string;
  itemName?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  open,
  title = 'Êtes-vous sûr ?',
  message = 'Cette action est irréversible. Voulez-vous vraiment supprimer cet élément ?',
  itemName,
  confirmLabel = 'Oui, supprimer',
  cancelLabel = 'Retour',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-80 flex items-center justify-center p-4 bg-[#2E2A25]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="bg-[var(--color-bg-elevated,#fff)] border border-[var(--color-border,#E9DFCE)] rounded-[16px] w-full max-w-md shadow-xl p-6 space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[11px] bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="confirm-delete-title"
                className="text-sm font-bold uppercase tracking-wider text-[var(--color-text,#2E2A25)]"
              >
                {title}
              </h3>
              {itemName ? (
                <p className="mt-1 text-xs font-semibold text-[var(--color-text,#2E2A25)]">
                  {itemName}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="p-1 text-[var(--color-text-muted,#8B8172)] hover:text-[var(--color-text,#2E2A25)] cursor-pointer disabled:opacity-50"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--color-text-muted,#8B8172)] leading-relaxed">{message}</p>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <AppButton
            variant="secondary"
            onClick={onCancel}
            disabled={loading}
            className="rounded-[11px]"
          >
            {cancelLabel}
          </AppButton>
          <AppButton
            variant="danger"
            onClick={() => void onConfirm()}
            disabled={loading}
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            className="rounded-[11px] bg-rose-600 text-white border-rose-600 hover:bg-rose-700"
          >
            {loading ? 'Suppression...' : confirmLabel}
          </AppButton>
        </div>
      </div>
    </div>
  );
};
