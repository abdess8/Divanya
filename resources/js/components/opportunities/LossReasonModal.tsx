import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { LossReason } from '../../types';

interface LossReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: LossReason, notes?: string) => void;
  opportunityTitle: string;
}

const LOSS_REASONS: LossReason[] = [
  'Prix trop élevé',
  'Projet annulé',
  'Concurrent choisi',
  'Délai trop long',
  'Autre',
];

export const LossReasonModal: React.FC<LossReasonModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  opportunityTitle,
}) => {
  const [selectedReason, setSelectedReason] = useState<LossReason>('Prix trop élevé');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(selectedReason, notes.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] max-w-md w-full p-6 shadow-xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-[10px] text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 text-[#171717] dark:text-white">
          <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold">Marquer comme perdu</h3>
            <p className="text-xs text-[#7A7A7A] truncate max-w-xs">{opportunityTitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-2">
              Motif de perte principal <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-2">
              {LOSS_REASONS.map(reason => (
                <label
                  key={reason}
                  className={`flex items-center gap-3 p-3 rounded-[11px] border text-xs cursor-pointer transition-colors ${
                    selectedReason === reason
                      ? 'border-[#D99A00] bg-[#FAF8F3] dark:bg-amber-950/20 text-[#171717] dark:text-white font-medium'
                      : 'border-[#E8E5DE] dark:border-zinc-800 hover:bg-[#FAF8F3]/50 text-[#7A7A7A] dark:text-zinc-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="lossReason"
                    value={reason}
                    checked={selectedReason === reason}
                    onChange={() => setSelectedReason(reason)}
                    className="accent-[#D99A00]"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1.5">
              Précisions ou retours client (optionnel)
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ex: Le client a choisi une offre concurrente avec livraison sous 2 semaines..."
              rows={3}
              className="w-full bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] p-2.5 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8E5DE] dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#7A7A7A] hover:text-[#171717] rounded-[11px] hover:bg-[#FAF8F3] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-[11px] shadow-xs cursor-pointer"
            >
              Confirmer la clôture
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
