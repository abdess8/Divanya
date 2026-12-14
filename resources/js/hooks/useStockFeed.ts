import { useEffect, useState } from 'react';
import { api, StockFeedEntry, StockFeedPayload } from '../services/api';

// Stock lu dans le fichier Google « STOCK DIVANYA 2026 » (rafraîchi côté serveur toutes les 15 min).
let cache: { at: number; promise: Promise<StockFeedPayload> } | null = null;

const load = (): Promise<StockFeedPayload> => {
  if (!cache || Date.now() - cache.at > 5 * 60 * 1000) {
    const promise = api.getStockFeed().catch(() => ({ available: false, at: null, stock: {} }));
    cache = { at: Date.now(), promise };
  }
  return cache.promise;
};

export const normStockRef = (reference: string | undefined | null): string =>
  String(reference || '').toUpperCase().replace(/\s+/g, '').replace(/[‐-―]/g, '-');

export const useStockFeed = () => {
  const [feed, setFeed] = useState<StockFeedPayload | null>(null);

  useEffect(() => {
    let alive = true;
    load().then(data => alive && setFeed(data));
    return () => {
      alive = false;
    };
  }, []);

  const lookup = (reference: string | undefined | null): StockFeedEntry | null =>
    feed?.stock?.[normStockRef(reference)] ?? null;

  return { available: Boolean(feed?.available), loaded: feed !== null, at: feed?.at ?? null, lookup };
};
