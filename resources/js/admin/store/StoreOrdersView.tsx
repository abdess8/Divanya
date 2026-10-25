import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { StoreOrder } from '../../store/types';
import { StoreInquiry, storeAdminApi } from './api';
import { Panel, StoreAdminBar } from './ui';
import { displayTitle, formatPrice } from '../../store/format';

const orderStatuses = [
  ['nouveau', 'Nouveau'],
  ['confirme', 'Confirmée'],
  ['prepare', 'En préparation'],
  ['expedie', 'Expédiée'],
  ['livre', 'Livrée'],
  ['annule', 'Annulée'],
] as const;

export const StoreOrdersView: React.FC = () => {
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('store.orders') || hasPermission('store.update');
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    storeAdminApi.orders().then(setOrders).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Chargement impossible.'));
  }, []);

  const update = async (order: StoreOrder, status: string) => {
    try {
      const payload = await storeAdminApi.updateOrder(order.id, status) as { order: StoreOrder };
      setOrders(current => current.map(item => (item.id === order.id ? payload.order : item)));
      showToast('Commande mise à jour.');
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Mise à jour impossible.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6 sm:p-8">
      <StoreAdminBar description="Commandes passées depuis la boutique. Les prix viennent du catalogue." />
      <Panel title="Commandes">
        {error && <p className="text-sm">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-[#8A8175]">
              <tr>
                <th className="py-2">Référence</th>
                <th>Client</th>
                <th>Total</th>
                <th>Articles</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id} className="border-t border-[#E8E5DE]">
                  <td className="py-3 font-medium">{order.reference}</td>
                  <td>
                    <div>{order.customerName}</div>
                    <div className="text-xs text-[#8A8175]">{order.email} · {order.city}</div>
                  </td>
                  <td>{formatPrice(order.totalTTC)}</td>
                  <td className="text-xs text-[#57534E]">
                    {order.items.map(item => `${item.quantity} × ${displayTitle(item.title)}`).join(', ')}
                  </td>
                  <td>
                    <select className="rounded-lg border border-[#E6E0D6] px-2 py-1 text-xs" value={order.status} disabled={!canEdit} onChange={event => void update(order, event.target.value)}>
                      {orderStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-sm text-[#8A8175]">Aucune commande pour le moment.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};

export const StoreInquiriesView: React.FC = () => {
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('store.orders') || hasPermission('store.update');
  const [rows, setRows] = useState<StoreInquiry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    storeAdminApi.inquiries().then(setRows).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Chargement impossible.'));
  }, []);

  const update = async (row: StoreInquiry, status: string) => {
    try {
      const payload = await storeAdminApi.updateInquiry(row.id, status) as { inquiry: StoreInquiry };
      setRows(current => current.map(item => (item.id === row.id ? payload.inquiry : item)));
      showToast('Demande mise à jour.');
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Mise à jour impossible.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
      <StoreAdminBar description="Messages de contact et demandes de devis professionnels." />
      <Panel title="Demandes">
        {error && <p className="text-sm">{error}</p>}
        <div className="space-y-3">
          {rows.map(row => (
            <article key={row.id} className="rounded-xl border border-[#E8E5DE] p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{row.name} · {row.type === 'devis_pro' ? 'Devis pro' : 'Contact'}</p>
                  <p className="text-xs text-[#8A8175]">{row.email} · {row.phone}{row.company ? ` · ${row.company}` : ''}</p>
                </div>
                <select className="rounded-lg border border-[#E6E0D6] px-2 py-1 text-xs" value={row.status} disabled={!canEdit} onChange={event => void update(row, event.target.value)}>
                  <option value="nouveau">Nouveau</option>
                  <option value="traite">Traité</option>
                </select>
              </div>
              <p className="mt-3 whitespace-pre-line text-[#3F3832]">{row.message}</p>
            </article>
          ))}
          {rows.length === 0 && <p className="text-sm text-[#8A8175]">Aucune demande pour le moment.</p>}
        </div>
      </Panel>
    </div>
  );
};
