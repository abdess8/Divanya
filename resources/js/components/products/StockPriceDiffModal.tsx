import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { api, StockPriceDifference } from '../../services/api';
import { formatMAD } from '../../lib/formatters';
import { AppButton } from '../ui';

interface Props {
  onClose: () => void;
  onApplied: (count: number) => void;
}

// Produits dont le prix du tableau de bord diffère du fichier STOCK (PRIX FINAL, sinon PRIX).
export const StockPriceDiffModal: React.FC<Props> = ({ onClose, onApplied }) => {
  const [items, setItems] = useState<StockPriceDifference[] | null>(null);
  const [available, setAvailable] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const load = () => {
    setItems(null);
    setError('');
    api
      .getStockPriceDifferences()
      .then(data => {
        setAvailable(data.available);
        setItems(data.items);
        setSelected(new Set());
      })
      .catch(e => {
        setError(e?.message || 'Erreur de chargement.');
        setItems([]);
      });
  };

  useEffect(load, []);

  const allSelected = useMemo(() => Boolean(items?.length) && selected.size === items?.length, [items, selected]);

  const toggle = (id: string) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const apply = async () => {
    if (!selected.size) return;
    setBusy(true);
    try {
      const { updated } = await api.applyStockPrices(Array.from(selected));
      onApplied(updated);
      load();
    } catch (e: any) {
      setError(e?.message || 'Erreur.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-zinc-800 w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-zinc-900/60 border-b border-zinc-800 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Écarts avec le fichier stock</h3>
            <p className="text-[11px] text-zinc-400 mt-1">
              Prix du fichier STOCK DIVANYA 2026 : PRIX FINAL s’il est rempli, sinon PRIX. Les devis déjà
              enregistrés gardent leurs prix.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-white cursor-pointer" aria-label="Fermer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {items === null ? (
            <div className="py-16 text-center text-xs text-zinc-400">Lecture du fichier stock…</div>
          ) : error ? (
            <div className="py-16 text-center text-xs text-red-300">{error}</div>
          ) : !available ? (
            <div className="py-16 text-center text-xs text-zinc-400">Fichier stock indisponible pour le moment. Réessayez plus tard.</div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-xs text-zinc-400">Tous les prix correspondent au fichier stock.</div>
          ) : (
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-[#0a0a0a] text-zinc-400 uppercase text-[10px] tracking-wider">
                <tr className="border-b border-zinc-800">
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? new Set() : new Set(items.map(i => i.id)))}
                      aria-label="Tout sélectionner"
                    />
                  </th>
                  <th className="p-3 text-left">Produit</th>
                  <th className="p-3 text-right">Tableau de bord</th>
                  <th className="p-3 text-right">Fichier stock</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => {
                  const up = item.sheetPrice > item.currentTTC;
                  return (
                    <tr key={item.id} className="border-b border-zinc-900 hover:bg-zinc-900/40">
                      <td className="p-3 text-center">
                        <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} aria-label={item.reference} />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img src={item.image} alt="" className="w-10 h-10 object-cover bg-black border border-zinc-800 shrink-0" referrerPolicy="no-referrer" />
                          <div className="min-w-0">
                            <span className="text-[10px] font-mono text-[#C9A227] block">{item.reference}</span>
                            <span className="text-white truncate block">{item.title}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-right tabular-nums text-zinc-300">{formatMAD(item.currentTTC)}</td>
                      <td className="p-3 text-right tabular-nums">
                        <span className={`font-semibold ${up ? 'text-amber-300' : 'text-emerald-300'}`}>{formatMAD(item.sheetPrice)}</span>
                        {item.sheetPrixFinal && item.sheetPrix && item.sheetPrix !== item.sheetPrixFinal ? (
                          <span className="block text-[10px] text-zinc-500">
                            PRIX {formatMAD(item.sheetPrix)} → PRIX FINAL
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="px-6 py-3 border-t border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-400">
            {items && items.length > 0 ? `${items.length} écart${items.length > 1 ? 's' : ''} · ${selected.size} sélectionné${selected.size > 1 ? 's' : ''}` : ''}
          </span>
          <div className="flex items-center gap-2">
            <AppButton variant="secondary" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={load} disabled={busy}>
              Actualiser
            </AppButton>
            <AppButton onClick={apply} disabled={busy || selected.size === 0}>
              {busy ? 'Application…' : 'Prendre le prix du fichier'}
            </AppButton>
          </div>
        </div>
      </div>
    </div>
  );
};
