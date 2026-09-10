import React, { useEffect, useState } from 'react';
import { TaxRate } from '../../types';
import { api } from '../../services/api';
import { usePermissions } from '../../hooks/usePermissions';
import { useApp } from '../../context/AppContext';

export const TaxRatesView: React.FC = () => {
  const { showToast, refreshAllData } = useApp();
  const { hasPermission } = usePermissions();
  const [rates, setRates] = useState<TaxRate[]>([]);
  const [name, setName] = useState('TVA 20%');
  const [rate, setRate] = useState(20);

  const load = () => api.getTaxRates().then(setRates);

  useEffect(() => { load().catch(error => showToast(error.message, 'error')); }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await api.createTaxRate({ name, rate: rate / 100, isDefault: rates.length === 0 });
      showToast('Taux ajouté');
      await load();
      await refreshAllData();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-3xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#171717] dark:text-white">TVA</h1>
      <div className="bg-white border border-[#E8E5DE] rounded-[16px] divide-y">
        {rates.map(item => (
          <div key={item.id} className="p-4 flex items-center justify-between text-sm">
            <div>
              <div className="font-semibold">{item.name}</div>
              <div className="text-xs text-[#7A7A7A]">{Math.round(item.rate * 100)} %</div>
            </div>
            {item.isDefault && <span className="text-[10px] text-[#D99A00] font-bold">PAR DÉFAUT</span>}
          </div>
        ))}
      </div>
      {hasPermission('tax_rates.create') && (
        <form onSubmit={save} className="flex gap-2">
          <input value={name} onChange={e => setName(e.target.value)} className="flex-1 border rounded-[11px] px-3 py-2 text-xs" />
          <input type="number" value={rate} onChange={e => setRate(Number(e.target.value))} className="w-24 border rounded-[11px] px-3 py-2 text-xs" />
          <button className="btn-gold-cta px-4 text-xs">Ajouter</button>
        </form>
      )}
    </div>
  );
};
