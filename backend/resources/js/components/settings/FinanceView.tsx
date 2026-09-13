import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Banknote,
  Check,
  CreditCard,
  Percent,
  Pencil,
  Plus,
  Save,
  Trash2,
  Wallet,
} from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { PageHeader, AppButton, ConfirmDeleteModal } from '../ui';
import { useConfirmDelete } from '../../hooks/useConfirmDelete';
import {
  DiscountRule,
  FinanceOverview,
  FinanceSettings,
  PaymentMethod,
  PaymentTerm,
  TaxRate,
} from '../../types';
import {
  FINANCE_INTERNAL_TO_PATH,
  FINANCE_TAB_TO_INTERNAL,
  FinancePathTab,
  paths,
} from '../../routing/paths';

type FinanceTab = 'taxes' | 'pricing' | 'discounts' | 'payments' | 'conditions';

const TABS: { id: FinanceTab; label: string; path: FinancePathTab }[] = [
  { id: 'taxes', label: 'Taxes', path: 'taxes' },
  { id: 'pricing', label: 'Tarifs', path: 'tarifs' },
  { id: 'discounts', label: 'Remises', path: 'remises' },
  { id: 'payments', label: 'Paiements', path: 'paiements' },
  { id: 'conditions', label: 'Conditions', path: 'conditions' },
];

const emptyOverview = (): FinanceOverview => ({
  summary: {
    defaultVat: 0.2,
    defaultVatLabel: 'TVA 20%',
    currency: 'MAD',
    currencySymbol: 'MAD',
    maxDiscountSales: 0.05,
    quotationValidity: 30,
    defaultPaymentTerm: '50 / 50',
    quotationPrefix: 'DEV',
  },
  settings: {
    currency: 'MAD',
    currencySymbol: 'MAD',
    currencyPosition: 'after',
    decimalPlaces: 2,
    decimalSeparator: ',',
    thousandsSeparator: ' ',
    priceMode: 'ht',
    displayHt: true,
    displayVat: true,
    displayTtc: true,
    defaultPaymentTermId: null,
    defaultPaymentMethodId: null,
    defaultDiscount: 0,
    quotationValidity: 30,
    quotationPrefix: 'DEV',
    quotationNumberPadding: 4,
    quotationStartNumber: 1,
    defaultDeliveryTerms: '',
    defaultPaymentTerms: '',
    deliveryIncludedDefault: false,
    defaultDeliveryFee: 0,
    deliveryTaxable: true,
    roundingMode: 'round',
    discountBeforeVat: true,
    defaultDepositPercentage: 50,
    defaultVat: 0.2,
  },
  taxRates: [],
  paymentMethods: [],
  paymentTerms: [],
  discountRules: [],
  companyLegal: {},
});

export const FinanceView: React.FC = () => {
  const { showToast, refreshAllData } = useApp();
  const { hasAnyPermission } = usePermissions();
  const canEdit = hasAnyPermission(['finance.update', 'tax_rates.update', 'tax_rates.create', 'settings.update']);
  const navigate = useNavigate();
  const { tab: tabParam } = useParams<{ tab?: string }>();

  const tab: FinanceTab = (() => {
    const pathTab = (tabParam || 'taxes') as FinancePathTab;
    const internal = FINANCE_TAB_TO_INTERNAL[pathTab];
    return (internal as FinanceTab) || 'taxes';
  })();

  useEffect(() => {
    if (!tabParam) return;
    if (!FINANCE_TAB_TO_INTERNAL[tabParam as FinancePathTab]) {
      navigate(paths.financeTab('taxes'), { replace: true });
    }
  }, [tabParam, navigate]);

  const setTab = (next: FinanceTab) => {
    const pathTab = FINANCE_INTERNAL_TO_PATH[next] || 'taxes';
    navigate(paths.financeTab(pathTab));
  };

  const [data, setData] = useState<FinanceOverview>(emptyOverview());
  const [settingsForm, setSettingsForm] = useState<FinanceSettings>(emptyOverview().settings);
  const [loading, setLoading] = useState(true);

  // Tax form
  const [taxEdit, setTaxEdit] = useState<Partial<TaxRate> | null>(null);
  const [taxPercent, setTaxPercent] = useState(20);

  // Payment method form
  const [methodEdit, setMethodEdit] = useState<Partial<PaymentMethod> | null>(null);

  // Payment term form
  const [termEdit, setTermEdit] = useState<Partial<PaymentTerm> | null>(null);

  // Discount form
  const [discountEdit, setDiscountEdit] = useState<Partial<DiscountRule> | null>(null);
  const [discountPercent, setDiscountPercent] = useState(5);
  const deleteConfirm = useConfirmDelete<{ kind: 'tax' | 'method' | 'term' | 'discount' }>();

  const load = useCallback(async () => {
    try {
      const overview = await api.getFinanceOverview();
      setData(overview);
      setSettingsForm(overview.settings);
    } catch (error: any) {
      showToast(error.message || 'Erreur chargement Finance', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const pct = (rate: number | null | undefined) =>
    rate === null || rate === undefined ? '—' : `${Math.round(rate * 1000) / 10} %`;

  const saveSettings = async () => {
    try {
      const res = await api.updateFinanceSettings(settingsForm);
      setSettingsForm(res.settings);
      showToast('Configuration financière enregistrée');
      await load();
      await refreshAllData();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  // ── Taxes ─────────────────────────────────────────────────────
  const openNewTax = () => {
    setTaxEdit({ name: 'TVA ', rate: 0.2, isDefault: false, status: 'active' });
    setTaxPercent(20);
  };

  const saveTax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taxEdit) return;
    try {
      const payload = {
        name: taxEdit.name || '',
        rate: taxPercent / 100,
        description: taxEdit.description,
        isDefault: !!taxEdit.isDefault,
        status: taxEdit.status || 'active',
      };
      if (taxEdit.id) {
        await api.updateTaxRate(taxEdit.id, payload);
        showToast('Taux mis à jour');
      } else {
        await api.createTaxRate(payload);
        showToast('Taux créé');
      }
      setTaxEdit(null);
      await load();
      await refreshAllData();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  const toggleTaxStatus = async (rate: TaxRate) => {
    try {
      await api.updateTaxRate(rate.id, {
        status: rate.status === 'active' ? 'inactive' : 'active',
      });
      await load();
      await refreshAllData();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  const setDefaultTax = async (rate: TaxRate) => {
    try {
      await api.updateTaxRate(rate.id, { isDefault: true, status: 'active' });
      showToast(`${rate.name} défini par défaut`);
      await load();
      await refreshAllData();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  const deleteTax = (rate: TaxRate) => {
    deleteConfirm.requestDelete(String(rate.id), rate.name, { kind: 'tax' });
  };

  // ── Payment methods ───────────────────────────────────────────
  const saveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!methodEdit?.name || !methodEdit?.code) return;
    try {
      if (methodEdit.id) {
        await api.updatePaymentMethod(methodEdit.id, methodEdit);
        showToast('Mode de paiement mis à jour');
      } else {
        await api.createPaymentMethod(methodEdit);
        showToast('Mode de paiement créé');
      }
      setMethodEdit(null);
      await load();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  const deleteMethod = (m: PaymentMethod) => {
    deleteConfirm.requestDelete(String(m.id), m.name, { kind: 'method' });
  };

  // ── Payment terms ─────────────────────────────────────────────
  const saveTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termEdit?.name || !termEdit?.code) return;
    try {
      const payload = {
        ...termEdit,
        installments: termEdit.installments?.length
          ? termEdit.installments
          : [{ percent: 100, label: 'à la commande', timing: 'order' }],
      };
      if (termEdit.id) {
        await api.updatePaymentTerm(termEdit.id, payload);
        showToast('Conditions mises à jour');
      } else {
        await api.createPaymentTerm(payload);
        showToast('Conditions créées');
      }
      setTermEdit(null);
      await load();
      await refreshAllData();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  const deleteTerm = (t: PaymentTerm) => {
    deleteConfirm.requestDelete(String(t.id), t.name, { kind: 'term' });
  };

  // ── Discounts ─────────────────────────────────────────────────
  const saveDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountEdit?.name || !discountEdit?.type) return;
    try {
      const payload = {
        ...discountEdit,
        value:
          discountEdit.type === 'fixed'
            ? Number(discountEdit.value || 0)
            : discountPercent / 100,
      };
      if (discountEdit.id) {
        await api.updateDiscountRule(discountEdit.id, payload);
        showToast('Règle de remise mise à jour');
      } else {
        await api.createDiscountRule(payload);
        showToast('Règle de remise créée');
      }
      setDiscountEdit(null);
      await load();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  const deleteDiscount = (d: DiscountRule) => {
    deleteConfirm.requestDelete(String(d.id), d.name, { kind: 'discount' });
  };

  const confirmFinanceDelete = async () => {
    await deleteConfirm.runConfirm(async pending => {
      const id = Number(pending.id);
      const kind = pending.payload?.kind;
      try {
        if (kind === 'tax') {
          await api.deleteTaxRate(id);
          showToast('Taux supprimé');
        } else if (kind === 'method') {
          await api.deletePaymentMethod(id);
          showToast('Mode de paiement supprimé');
        } else if (kind === 'term') {
          await api.deletePaymentTerm(id);
          showToast('Conditions supprimées');
        } else if (kind === 'discount') {
          await api.deleteDiscountRule(id);
          showToast('Règle supprimée');
        }
        await load();
      } catch (error: any) {
        showToast(error.message || 'Impossible de supprimer cet élément.', 'error');
        throw error;
      }
    });
  };

  if (loading) {
    return (
      <div className="p-8 text-sm text-[var(--color-text-muted)]">Chargement Finance…</div>
    );
  }

  const { summary } = data;

  return (
    <div className="p-5 sm:p-8 max-w-6xl mx-auto space-y-5">
      <PageHeader
        title="Finance"
        description="Taxes, tarifs, remises et règles de paiement"
      />

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'TVA par défaut', value: summary.defaultVatLabel || pct(summary.defaultVat) },
          { label: 'Devise', value: summary.currency },
          {
            label: 'Remise max. Commercial',
            value: pct(summary.maxDiscountSales),
          },
          { label: 'Validité devis', value: `${summary.quotationValidity} jours` },
        ].map(card => (
          <div
            key={card.label}
            className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-3.5"
          >
            <div className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] font-medium">
              {card.label}
            </div>
            <div className="mt-1 text-sm font-bold text-[var(--color-text)]">{card.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--color-border)] overflow-x-auto">
        {TABS.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TAXES ─────────────────────────────────────────────── */}
      {tab === 'taxes' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--color-text-muted)]">
              Les devis stockent le taux TVA appliqué. Modifier un taux n’impacte pas les anciens devis.
            </p>
            {canEdit && (
              <AppButton leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={openNewTax}>
                Nouveau taux
              </AppButton>
            )}
          </div>

          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-[var(--color-text-muted)]">
                  <th className="py-2.5 px-4 font-semibold">Nom</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Taux</th>
                  <th className="py-2.5 px-4 font-semibold">Défaut</th>
                  <th className="py-2.5 px-4 font-semibold">Statut</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {data.taxRates.map(rate => (
                  <tr key={rate.id}>
                    <td className="py-2.5 px-4 font-semibold text-[var(--color-text)]">{rate.name}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{pct(rate.rate)}</td>
                    <td className="py-2.5 px-4">
                      {rate.isDefault ? (
                        <span className="text-[10px] font-bold text-[var(--color-primary)]">PAR DÉFAUT</span>
                      ) : canEdit ? (
                        <button
                          type="button"
                          onClick={() => setDefaultTax(rate)}
                          className="text-[10px] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] cursor-pointer"
                        >
                          Définir
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          rate.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                      >
                        {rate.status === 'active' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {canEdit && (
                        <div className="inline-flex gap-0.5">
                          <button
                            type="button"
                            title="Modifier"
                            className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                            onClick={() => {
                              setTaxEdit(rate);
                              setTaxPercent(Math.round(rate.rate * 10000) / 100);
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={rate.status === 'active' ? 'Désactiver' : 'Activer'}
                            className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                            onClick={() => toggleTaxStatus(rate)}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          {!rate.isDefault && (
                            <button
                              type="button"
                              title="Supprimer"
                              className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-rose-600 cursor-pointer"
                              onClick={() => deleteTax(rate)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {taxEdit && (
            <form
              onSubmit={saveTax}
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 space-y-3"
            >
              <div className="text-xs font-bold">{taxEdit.id ? 'Modifier le taux' : 'Nouveau taux TVA'}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Nom"
                  value={taxEdit.name || ''}
                  onChange={e => setTaxEdit({ ...taxEdit, name: e.target.value })}
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  className="app-input h-8 text-xs"
                  placeholder="% "
                  value={taxPercent}
                  onChange={e => setTaxPercent(Number(e.target.value))}
                  required
                />
                <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={!!taxEdit.isDefault}
                    onChange={e => setTaxEdit({ ...taxEdit, isDefault: e.target.checked })}
                  />
                  Par défaut
                </label>
              </div>
              <div className="flex gap-2 justify-end">
                <button type="button" className="text-xs px-3 py-1.5 cursor-pointer" onClick={() => setTaxEdit(null)}>
                  Annuler
                </button>
                <AppButton type="submit" leftIcon={<Save className="w-3.5 h-3.5" />}>
                  Enregistrer
                </AppButton>
              </div>
            </form>
          )}
        </section>
      )}

      {/* ── PRICING ───────────────────────────────────────────── */}
      {tab === 'pricing' && (
        <section className="space-y-4">
          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
              <Wallet className="w-4 h-4 text-[var(--color-primary)]" />
              Devise & affichage
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Field label="Code devise">
                <input
                  className="app-input h-8 text-xs"
                  value={settingsForm.currency}
                  disabled={!canEdit}
                  onChange={e => setSettingsForm({ ...settingsForm, currency: e.target.value })}
                />
              </Field>
              <Field label="Symbole">
                <input
                  className="app-input h-8 text-xs"
                  value={settingsForm.currencySymbol}
                  disabled={!canEdit}
                  onChange={e => setSettingsForm({ ...settingsForm, currencySymbol: e.target.value })}
                />
              </Field>
              <Field label="Position">
                <select
                  className="app-input h-8 text-xs"
                  value={settingsForm.currencyPosition}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      currencyPosition: e.target.value as 'before' | 'after',
                    })
                  }
                >
                  <option value="after">Après (12 500,00 MAD)</option>
                  <option value="before">Avant (MAD 12 500,00)</option>
                </select>
              </Field>
              <Field label="Décimales">
                <input
                  type="number"
                  min={0}
                  max={4}
                  className="app-input h-8 text-xs"
                  value={settingsForm.decimalPlaces}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({ ...settingsForm, decimalPlaces: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Séparateur décimal">
                <input
                  className="app-input h-8 text-xs"
                  value={settingsForm.decimalSeparator}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({ ...settingsForm, decimalSeparator: e.target.value })
                  }
                />
              </Field>
              <Field label="Séparateur milliers">
                <input
                  className="app-input h-8 text-xs"
                  value={settingsForm.thousandsSeparator === ' ' ? 'espace' : settingsForm.thousandsSeparator}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      thousandsSeparator: e.target.value === 'espace' ? ' ' : e.target.value,
                    })
                  }
                />
              </Field>
              <Field label="Saisie des prix">
                <select
                  className="app-input h-8 text-xs"
                  value={settingsForm.priceMode}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({ ...settingsForm, priceMode: e.target.value as 'ht' | 'ttc' })
                  }
                >
                  <option value="ht">HT (recommandé)</option>
                  <option value="ttc">TTC</option>
                </select>
              </Field>
              <Field label="Arrondi">
                <select
                  className="app-input h-8 text-xs"
                  value={settingsForm.roundingMode}
                  disabled={!canEdit}
                  onChange={e => setSettingsForm({ ...settingsForm, roundingMode: e.target.value })}
                >
                  <option value="round">Arrondi classique</option>
                  <option value="floor">Inférieur</option>
                  <option value="ceil">Supérieur</option>
                </select>
              </Field>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              {(
                [
                  ['displayHt', 'Afficher HT'],
                  ['displayVat', 'Afficher TVA'],
                  ['displayTtc', 'Afficher TTC'],
                  ['discountBeforeVat', 'Remise avant TVA'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={!!settingsForm[key]}
                    onChange={e => setSettingsForm({ ...settingsForm, [key]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>
            {canEdit && (
              <div className="flex justify-end">
                <AppButton leftIcon={<Save className="w-3.5 h-3.5" />} onClick={saveSettings}>
                  Enregistrer
                </AppButton>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── DISCOUNTS ─────────────────────────────────────────── */}
      {tab === 'discounts' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--color-text-muted)]">
              Plafonds par rôle : un commercial ne peut pas dépasser sa limite autorisée.
            </p>
            {canEdit && (
              <AppButton
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setDiscountEdit({
                    name: 'Nouvelle règle',
                    type: 'role_max',
                    value: 0.05,
                    roleSlug: 'sales',
                    status: 'active',
                  });
                  setDiscountPercent(5);
                }}
              >
                Nouvelle règle
              </AppButton>
            )}
          </div>

          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-[var(--color-text-muted)]">
                  <th className="py-2.5 px-4 font-semibold">Nom</th>
                  <th className="py-2.5 px-4 font-semibold">Type</th>
                  <th className="py-2.5 px-4 font-semibold">Rôle</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Valeur</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {data.discountRules.map(rule => (
                  <tr key={rule.id}>
                    <td className="py-2.5 px-4 font-semibold">{rule.name}</td>
                    <td className="py-2.5 px-4">
                      {rule.type === 'role_max'
                        ? 'Plafond rôle'
                        : rule.type === 'percent'
                          ? 'Pourcentage'
                          : 'Montant fixe'}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--color-text-muted)]">{rule.roleSlug || '—'}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {rule.type === 'fixed' ? `${rule.value} MAD` : pct(rule.value)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {canEdit && (
                        <div className="inline-flex gap-0.5">
                          <button
                            type="button"
                            className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                            onClick={() => {
                              setDiscountEdit(rule);
                              setDiscountPercent(
                                rule.type === 'fixed' ? rule.value : Math.round(rule.value * 10000) / 100
                              );
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-rose-600 cursor-pointer"
                            onClick={() => deleteDiscount(rule)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {discountEdit && (
            <form
              onSubmit={saveDiscount}
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Nom"
                  value={discountEdit.name || ''}
                  onChange={e => setDiscountEdit({ ...discountEdit, name: e.target.value })}
                  required
                />
                <select
                  className="app-input h-8 text-xs"
                  value={discountEdit.type || 'percent'}
                  onChange={e =>
                    setDiscountEdit({
                      ...discountEdit,
                      type: e.target.value as DiscountRule['type'],
                    })
                  }
                >
                  <option value="percent">Pourcentage</option>
                  <option value="fixed">Montant fixe</option>
                  <option value="role_max">Plafond rôle</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  className="app-input h-8 text-xs"
                  placeholder={discountEdit.type === 'fixed' ? 'MAD' : '%'}
                  value={discountPercent}
                  onChange={e => setDiscountPercent(Number(e.target.value))}
                />
                <select
                  className="app-input h-8 text-xs"
                  value={discountEdit.roleSlug || ''}
                  onChange={e => setDiscountEdit({ ...discountEdit, roleSlug: e.target.value || null })}
                >
                  <option value="">Aucun rôle</option>
                  <option value="sales">Commercial</option>
                  <option value="sales_manager">Responsable commercial</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </div>
              <div className="flex gap-2 justify-end">
                <button type="button" className="text-xs px-3 py-1.5 cursor-pointer" onClick={() => setDiscountEdit(null)}>
                  Annuler
                </button>
                <AppButton type="submit">Enregistrer</AppButton>
              </div>
            </form>
          )}
        </section>
      )}

      {/* ── PAYMENTS ──────────────────────────────────────────── */}
      {tab === 'payments' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold">
              <CreditCard className="w-4 h-4 text-[var(--color-primary)]" />
              Modes de paiement
            </div>
            {canEdit && (
              <AppButton
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() =>
                  setMethodEdit({ name: '', code: '', status: 'active', isDefault: false })
                }
              >
                Ajouter
              </AppButton>
            )}
          </div>

          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] divide-y divide-[var(--color-border)]">
            {data.paymentMethods.map(m => (
              <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-[var(--color-text)]">
                    {m.name}{' '}
                    {m.isDefault && (
                      <span className="text-[10px] text-[var(--color-primary)] font-bold">DÉFAUT</span>
                    )}
                  </div>
                  <div className="text-[var(--color-text-muted)]">
                    {m.code}
                    {m.description ? ` · ${m.description}` : ''}
                  </div>
                </div>
                {canEdit && (
                  <div className="inline-flex gap-0.5">
                    <button
                      type="button"
                      className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                      onClick={() => setMethodEdit(m)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {!m.isDefault && (
                      <button
                        type="button"
                        className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-rose-600 cursor-pointer"
                        onClick={() => deleteMethod(m)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {methodEdit && (
            <form
              onSubmit={saveMethod}
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Nom"
                  value={methodEdit.name || ''}
                  onChange={e => setMethodEdit({ ...methodEdit, name: e.target.value })}
                  required
                />
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Code"
                  value={methodEdit.code || ''}
                  onChange={e => setMethodEdit({ ...methodEdit, code: e.target.value })}
                  required
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={!!methodEdit.isDefault}
                    onChange={e => setMethodEdit({ ...methodEdit, isDefault: e.target.checked })}
                  />
                  Par défaut
                </label>
              </div>
              <div className="flex gap-2 justify-end">
                <button type="button" className="text-xs px-3 py-1.5 cursor-pointer" onClick={() => setMethodEdit(null)}>
                  Annuler
                </button>
                <AppButton type="submit">Enregistrer</AppButton>
              </div>
            </form>
          )}
        </section>
      )}

      {/* ── CONDITIONS (terms + quotation finance) ─────────────── */}
      {tab === 'conditions' && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Banknote className="w-4 h-4 text-[var(--color-primary)]" />
              Conditions de paiement
            </div>
            {canEdit && (
              <AppButton
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() =>
                  setTermEdit({
                    name: '',
                    code: '',
                    description: '',
                    installments: [{ percent: 50, label: 'à la commande', timing: 'order' }],
                    isDefault: false,
                    status: 'active',
                  })
                }
              >
                Ajouter
              </AppButton>
            )}
          </div>

          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] divide-y divide-[var(--color-border)]">
            {data.paymentTerms.map(t => (
              <div key={t.id} className="px-4 py-3 flex items-start justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-[var(--color-text)]">
                    {t.name}{' '}
                    {t.isDefault && (
                      <span className="text-[10px] text-[var(--color-primary)] font-bold">DÉFAUT</span>
                    )}
                  </div>
                  <div className="text-[var(--color-text-muted)] mt-0.5">
                    {t.description ||
                      t.installments
                        ?.map(i => `${i.percent}% ${i.label}`)
                        .join(' / ')}
                  </div>
                </div>
                {canEdit && (
                  <div className="inline-flex gap-0.5 shrink-0">
                    <button
                      type="button"
                      className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                      onClick={() => setTermEdit(t)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {!t.isDefault && (
                      <button
                        type="button"
                        className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-rose-600 cursor-pointer"
                        onClick={() => deleteTerm(t)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {termEdit && (
            <form
              onSubmit={saveTerm}
              className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Nom"
                  value={termEdit.name || ''}
                  onChange={e => setTermEdit({ ...termEdit, name: e.target.value })}
                  required
                />
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Code"
                  value={termEdit.code || ''}
                  onChange={e => setTermEdit({ ...termEdit, code: e.target.value })}
                  required
                />
                <input
                  className="app-input h-8 text-xs"
                  placeholder="Description"
                  value={termEdit.description || ''}
                  onChange={e => setTermEdit({ ...termEdit, description: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={!!termEdit.isDefault}
                  onChange={e => setTermEdit({ ...termEdit, isDefault: e.target.checked })}
                />
                Conditions par défaut
              </label>
              <div className="flex gap-2 justify-end">
                <button type="button" className="text-xs px-3 py-1.5 cursor-pointer" onClick={() => setTermEdit(null)}>
                  Annuler
                </button>
                <AppButton type="submit">Enregistrer</AppButton>
              </div>
            </form>
          )}

          <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Percent className="w-4 h-4 text-[var(--color-primary)]" />
              Finance devis & numérotation
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Field label="Validité (jours)">
                <input
                  type="number"
                  className="app-input h-8 text-xs"
                  value={settingsForm.quotationValidity}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({ ...settingsForm, quotationValidity: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Préfixe">
                <input
                  className="app-input h-8 text-xs"
                  value={settingsForm.quotationPrefix}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({ ...settingsForm, quotationPrefix: e.target.value })
                  }
                />
              </Field>
              <Field label="Padding n°">
                <input
                  type="number"
                  min={1}
                  max={8}
                  className="app-input h-8 text-xs"
                  value={settingsForm.quotationNumberPadding}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      quotationNumberPadding: Number(e.target.value),
                    })
                  }
                />
              </Field>
              <Field label="N° de départ">
                <input
                  type="number"
                  min={1}
                  className="app-input h-8 text-xs"
                  value={settingsForm.quotationStartNumber}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      quotationStartNumber: Number(e.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Acompte (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  className="app-input h-8 text-xs"
                  value={settingsForm.defaultDepositPercentage}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultDepositPercentage: Number(e.target.value),
                    })
                  }
                />
              </Field>
              <Field label="Frais livraison">
                <input
                  type="number"
                  min={0}
                  className="app-input h-8 text-xs"
                  value={settingsForm.defaultDeliveryFee}
                  disabled={!canEdit}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      defaultDeliveryFee: Number(e.target.value),
                    })
                  }
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={settingsForm.deliveryIncludedDefault}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      deliveryIncludedDefault: e.target.checked,
                    })
                  }
                />
                Livraison incluse par défaut
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={settingsForm.deliveryTaxable}
                  onChange={e =>
                    setSettingsForm({ ...settingsForm, deliveryTaxable: e.target.checked })
                  }
                />
                Livraison taxable
              </label>
            </div>
            <p className="text-[10px] text-[var(--color-text-muted)]">
              Exemple numéro : {settingsForm.quotationPrefix}-{new Date().getFullYear()}-
              {String(settingsForm.quotationStartNumber).padStart(
                settingsForm.quotationNumberPadding,
                '0'
              )}
            </p>
            {data.companyLegal?.ice && (
              <p className="text-[10px] text-[var(--color-text-muted)] border-t border-[var(--color-border)] pt-3">
                Mentions légales (lecture seule — modifiables dans Entreprise) : ICE {data.companyLegal.ice}
                {data.companyLegal.rc ? ` · RC ${data.companyLegal.rc}` : ''}
                {data.companyLegal.if_num ? ` · IF ${data.companyLegal.if_num}` : ''}
              </p>
            )}
            {canEdit && (
              <div className="flex justify-end">
                <AppButton leftIcon={<Save className="w-3.5 h-3.5" />} onClick={saveSettings}>
                  Enregistrer
                </AppButton>
              </div>
            )}
          </div>
        </section>
      )}

      <ConfirmDeleteModal
        open={deleteConfirm.open}
        itemName={deleteConfirm.pending?.label}
        message="Cette action est irréversible. Voulez-vous vraiment supprimer cet élément ?"
        loading={deleteConfirm.loading}
        onCancel={deleteConfirm.cancel}
        onConfirm={confirmFinanceDelete}
      />
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="text-[10px] font-medium text-[var(--color-text-muted)] uppercase tracking-wide">
      {label}
    </span>
    {children}
  </label>
);
