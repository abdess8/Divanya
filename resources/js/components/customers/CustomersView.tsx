import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { ClientType, Customer } from '../../types';
import { AppButton, EmptyState, PageHeader, AppBadge, ConfirmDeleteModal } from '../ui';
import { useConfirmDelete } from '../../hooks/useConfirmDelete';
import {
  Users,
  Search,
  Plus,
  MoreHorizontal,
  FileText,
  Edit3,
  Trash2,
  X,
  SlidersHorizontal,
} from 'lucide-react';

const CLIENT_TYPES: Array<ClientType | 'Tous'> = [
  'Tous',
  'Particulier',
  'Architecte',
  'Décorateur',
  'Entreprise',
  'Hôtel',
  'Restaurant',
  'Promoteur',
  'Autre',
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map(p => p[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

function formatDateShort(iso?: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export const CustomersView: React.FC = () => {
  const {
    customers,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    openBuilder,
    showToast,
    globalSearch,
  } = useApp();

  const { hasAnyPermission, hasPermission } = usePermissions();
  const canManage = hasAnyPermission([
    'customers.create',
    'customers.update',
    'customers.update_assigned',
    'customers.delete',
  ]);
  const canCreate = hasPermission('customers.create');
  const canCreateQuote = hasPermission('quotations.create');

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<ClientType | 'Tous'>('Tous');
  const [cityFilter, setCityFilter] = useState('Tous');
  const [showFilters, setShowFilters] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Casablanca');
  const [ice, setIce] = useState('');
  const [if_num, setIfNum] = useState('');
  const [clientType, setClientType] = useState<ClientType>('Entreprise');
  const deleteConfirm = useConfirmDelete();

  const cities = useMemo(() => {
    const set = new Set(customers.map(c => c.city).filter(Boolean));
    return ['Tous', ...Array.from(set).sort()];
  }, [customers]);

  const effectiveSearch = (searchTerm || globalSearch || '').toLowerCase().trim();

  const filteredCustomers = customers.filter(c => {
    const type = c.type || c.clientType || 'Autre';
    const matchType = typeFilter === 'Tous' || type === typeFilter;
    const matchCity = cityFilter === 'Tous' || c.city === cityFilter;
    const matchSearch =
      !effectiveSearch ||
      c.companyName.toLowerCase().includes(effectiveSearch) ||
      c.contactName.toLowerCase().includes(effectiveSearch) ||
      c.email.toLowerCase().includes(effectiveSearch) ||
      c.city.toLowerCase().includes(effectiveSearch) ||
      (c.phone || '').toLowerCase().includes(effectiveSearch);
    return matchType && matchCity && matchSearch;
  });

  const activeFilterCount =
    (typeFilter !== 'Tous' ? 1 : 0) + (cityFilter !== 'Tous' ? 1 : 0);

  const openCreate = () => {
    setEditingCustomer(null);
    setCompanyName('');
    setContactName('');
    setPhone('+212 ');
    setEmail('');
    setAddress('');
    setCity('Casablanca');
    setIce('');
    setIfNum('');
    setClientType('Entreprise');
    setShowModal(true);
  };

  const openEdit = (c: Customer) => {
    setEditingCustomer(c);
    setCompanyName(c.companyName);
    setContactName(c.contactName);
    setPhone(c.phone);
    setEmail(c.email);
    setAddress(c.address);
    setCity(c.city);
    setIce(c.ice || '');
    setIfNum(c.if_num || '');
    setClientType(c.type || c.clientType || 'Entreprise');
    setShowModal(true);
    setMenuOpenId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() && !contactName.trim()) {
      showToast('Veuillez renseigner le nom du client ou de la société', 'error');
      return;
    }
    try {
      const payload: Partial<Customer> = {
        companyName: companyName.trim() || contactName.trim(),
        contactName: contactName.trim() || companyName.trim(),
        phone: phone.trim() || '-',
        email: email.trim() && email.trim() !== 'client@divanya.ma' ? email.trim() : '-',
        address,
        city,
        ice: ice || undefined,
        if_num: if_num || undefined,
        type: clientType,
        clientType,
      };

      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, payload);
      } else {
        await createCustomer(payload);
      }
      setShowModal(false);
      setEditingCustomer(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur enregistrement client';
      showToast(message, 'error');
    }
  };

  const handleDelete = (id: string, name: string) => {
    setMenuOpenId(null);
    deleteConfirm.requestDelete(id, name);
  };

  const confirmDeleteCustomer = async () => {
    await deleteConfirm.runConfirm(async pending => {
      await deleteCustomer(pending.id);
    });
  };

  return (
    <div className="p-5 sm:p-8 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Clients"
        description="Registre des Clients et Prospects"
        meta={`${customers.length} fiche${customers.length !== 1 ? 's' : ''}`}
        actions={
          canCreate ? (
            <AppButton
              id="new-customer-btn"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={openCreate}
            >
              Nouveau client
            </AppButton>
          ) : undefined
        }
      />

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Rechercher un client…"
              aria-label="Rechercher un client"
              className="app-input pl-9!"
            />
          </div>

          <div className="flex items-center gap-2">
            <AppButton
              variant="secondary"
              size="sm"
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
              onClick={() => setShowFilters(v => !v)}
              aria-expanded={showFilters}
            >
              Filtres
              {activeFilterCount > 0 && (
                <span className="ml-1 w-4 h-4 rounded-full bg-[var(--color-primary)] text-white text-[9px] flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </AppButton>
            <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
              {filteredCustomers.length} résultat{filteredCustomers.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-3 border-t border-[var(--color-border)]">
            <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
              Type
              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value as ClientType | 'Tous')}
                className="app-input min-w-[140px]"
              >
                {CLIENT_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-semibold text-[var(--color-text-muted)]">
              Ville
              <select
                value={cityFilter}
                onChange={e => setCityFilter(e.target.value)}
                className="app-input min-w-[140px]"
              >
                {cities.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2">
            {typeFilter !== 'Tous' && (
              <button
                type="button"
                onClick={() => setTypeFilter('Tous')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-primary-muted)] text-[var(--color-primary)] cursor-pointer"
              >
                Type : {typeFilter}
                <X className="w-3 h-3" />
              </button>
            )}
            {cityFilter !== 'Tous' && (
              <button
                type="button"
                onClick={() => setCityFilter('Tous')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-primary-muted)] text-[var(--color-primary)] cursor-pointer"
              >
                Ville : {cityFilter}
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {filteredCustomers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="Aucun client"
          description={
            customers.length === 0
              ? 'Ajoutez votre premier client pour commencer.'
              : 'Aucun résultat pour ces critères.'
          }
          action={
            canCreate && customers.length === 0 ? (
              <AppButton leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={openCreate}>
                Nouveau client
              </AppButton>
            ) : undefined
          }
        />
      ) : (
        <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="app-table min-w-[600px] lg:min-w-[720px]">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Contact</th>
                  <th className="hidden lg:table-cell">Ville</th>
                  <th className="hidden lg:table-cell">Créé le</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map(cust => {
                  const type = cust.type || cust.clientType || '—';
                  return (
                    <tr key={cust.id}>
                      <td>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border)] flex items-center justify-center text-[10px] font-semibold text-[var(--color-text-secondary)] shrink-0">
                            {initials(cust.companyName || cust.contactName || '?')}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--color-text)] truncate">
                              {cust.contactName}
                            </div>
                            <div className="text-[10px] text-[var(--color-text-muted)] truncate">
                              {cust.companyName}
                            </div>
                            {cust.city && (
                              <div className="lg:hidden text-[10px] text-[var(--color-text-muted)] truncate">
                                {cust.city}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <AppBadge tone="neutral">{type}</AppBadge>
                      </td>
                      <td>
                        <div className="text-[var(--color-text)]">{cust.phone}</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] truncate max-w-[180px]">
                          {cust.email?.trim() && cust.email !== 'client@divanya.ma' ? cust.email : '-'}
                        </div>
                      </td>
                      <td className="text-[var(--color-text-secondary)] hidden lg:table-cell">{cust.city || '—'}</td>
                      <td className="text-[var(--color-text-muted)] tabular-nums hidden lg:table-cell">
                        {formatDateShort(cust.createdAt)}
                      </td>
                      <td className="text-right relative">
                        <button
                          type="button"
                          onClick={() =>
                            setMenuOpenId(menuOpenId === cust.id ? null : cust.id)
                          }
                          className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] rounded-[var(--radius-sm)] cursor-pointer"
                          aria-label={`Actions pour ${cust.companyName}`}
                          aria-haspopup="menu"
                          aria-expanded={menuOpenId === cust.id}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {menuOpenId === cust.id && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setMenuOpenId(null)}
                            />
                            <div
                              role="menu"
                              className="absolute right-4 top-10 z-50 w-44 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-md)] py-1 text-left"
                            >
                              {canCreateQuote && (
                                <button
                                  role="menuitem"
                                  type="button"
                                  className="w-full px-3 py-2 text-xs flex items-center gap-2 hover:bg-[var(--color-bg-subtle)] cursor-pointer text-[var(--color-text)]"
                                  onClick={() => {
                                    setMenuOpenId(null);
                                    openBuilder(undefined, undefined, cust.id);
                                  }}
                                >
                                  <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                  Créer un devis
                                </button>
                              )}
                              {canManage && (
                                <button
                                  role="menuitem"
                                  type="button"
                                  className="w-full px-3 py-2 text-xs flex items-center gap-2 hover:bg-[var(--color-bg-subtle)] cursor-pointer text-[var(--color-text)]"
                                  onClick={() => openEdit(cust)}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Modifier
                                </button>
                              )}
                              {hasPermission('customers.delete') && (
                                <button
                                  role="menuitem"
                                  type="button"
                                  className="w-full px-3 py-2 text-xs flex items-center gap-2 hover:bg-[var(--color-danger-bg)] cursor-pointer text-[var(--color-danger)]"
                                  onClick={() => handleDelete(cust.id, cust.companyName)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Supprimer
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-modal-title"
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] w-full max-w-lg shadow-[var(--shadow-md)] p-6 text-xs space-y-4"
          >
            <h3 id="customer-modal-title" className="text-base font-semibold text-[var(--color-text)]">
              {editingCustomer ? 'Modifier le client' : 'Nouveau client'}
            </h3>

            <form onSubmit={handleSave} noValidate className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    Société *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="app-input"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    Contact *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={e => setContactName(e.target.value)}
                    className="app-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                  Type
                </label>
                <select
                  value={clientType}
                  onChange={e => setClientType(e.target.value as ClientType)}
                  className="app-input"
                >
                  {CLIENT_TYPES.filter(t => t !== 'Tous').map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    Téléphone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="app-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    Email
                  </label>
                  <input
                    type="text"
                    name="customer_email"
                    autoComplete="off"
                    required={false}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="-"
                    className="app-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    Adresse
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="app-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    Ville
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="app-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    ICE
                  </label>
                  <input
                    type="text"
                    value={ice}
                    onChange={e => setIce(e.target.value)}
                    className="app-input font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    IF
                  </label>
                  <input
                    type="text"
                    value={if_num}
                    onChange={e => setIfNum(e.target.value)}
                    className="app-input font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                <AppButton variant="secondary" onClick={() => setShowModal(false)}>
                  Annuler
                </AppButton>
                <AppButton type="submit">Enregistrer</AppButton>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={deleteConfirm.open}
        itemName={deleteConfirm.pending?.label}
        message="Cette action est irréversible. Voulez-vous vraiment supprimer cet élément ?"
        loading={deleteConfirm.loading}
        onCancel={deleteConfirm.cancel}
        onConfirm={confirmDeleteCustomer}
      />
    </div>
  );
};
