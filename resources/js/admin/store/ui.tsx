import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminStorePayload, storeAdminApi } from './api';

export const fieldClass =
  'mt-1 w-full rounded-lg border border-[#E6E0D6] bg-white px-3 py-2 text-sm text-[#1C1917] outline-none focus:border-[#C4A35A] disabled:bg-[#F7F4EE]';

export const StoreAdminBar: React.FC<{ description: string }> = ({ description }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <p className="max-w-2xl text-sm font-semibold text-[#1C1917]">{description}</p>
    <Link to="/boutique" target="_blank" className="text-xs font-semibold text-[#1C1917] underline">
      Voir la boutique
    </Link>
  </div>
);

export function useAdminStore() {
  const [data, setData] = useState<AdminStorePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    try {
      setData(await storeAdminApi.load());
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  return { data, loading, error, reload };
}

export const Panel: React.FC<{ title: string; children: React.ReactNode; action?: React.ReactNode }> = ({ title, children, action }) => (
  <section className="rounded-2xl border border-[#E8E5DE] bg-white p-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {action}
    </div>
    {children}
  </section>
);

export const SaveButton: React.FC<{ saving: boolean; disabled?: boolean; label?: string; onClick?: () => void }> = ({ saving, disabled, label = 'Enregistrer', onClick }) => (
  <button type={onClick ? 'button' : 'submit'} onClick={onClick} disabled={saving || disabled} className="rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
    {saving ? 'Enregistrement…' : label}
  </button>
);
