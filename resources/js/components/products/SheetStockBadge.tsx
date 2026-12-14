import React from 'react';
import { StockFeedEntry } from '../../services/api';

// Stock du fichier STOCK DIVANYA : quantité, rupture ou sur commande.
export const SheetStockBadge: React.FC<{ entry: StockFeedEntry | null; loaded: boolean; className?: string }> = ({
  entry,
  loaded,
  className = '',
}) => {
  if (!loaded) return null;

  let label = 'Hors fichier stock';
  let tone = 'text-zinc-500 border-zinc-500/30 bg-zinc-500/10';
  if (entry) {
    if (entry.q > 0) {
      label = `${entry.q} en stock`;
      tone = 'text-emerald-600 border-emerald-500/40 bg-emerald-500/10';
    } else if (entry.c) {
      label = 'Sur commande';
      tone = 'text-sky-600 border-sky-500/40 bg-sky-500/10';
    } else {
      label = 'Rupture (0)';
      tone = 'text-red-600 border-red-500/40 bg-red-500/10';
    }
  }

  return (
    <span
      title="Quantité du fichier STOCK DIVANYA 2026"
      className={`inline-flex items-center px-1.5 py-0.5 border text-[10px] font-medium whitespace-nowrap ${tone} ${className}`}
    >
      {label}
    </span>
  );
};
