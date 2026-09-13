import { useCallback, useState } from 'react';

export interface PendingDelete<T = unknown> {
  id: string;
  label: string;
  payload?: T;
}

export function useConfirmDelete<T = unknown>() {
  const [pending, setPending] = useState<PendingDelete<T> | null>(null);
  const [loading, setLoading] = useState(false);

  const requestDelete = useCallback((id: string, label: string, payload?: T) => {
    setPending({ id, label, payload });
  }, []);

  const cancel = useCallback(() => {
    if (loading) return;
    setPending(null);
  }, [loading]);

  const runConfirm = useCallback(
    async (action: (pending: PendingDelete<T>) => Promise<void>) => {
      if (!pending || loading) return;
      setLoading(true);
      try {
        await action(pending);
        setPending(null);
      } finally {
        setLoading(false);
      }
    },
    [pending, loading]
  );

  return {
    pending,
    loading,
    open: pending !== null,
    requestDelete,
    cancel,
    runConfirm,
  };
}
