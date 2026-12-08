import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { formatMAD } from '../../lib/formatters';
import { KpiCard, StatusBadge, AppButton, EmptyState } from '../ui';
import {
  Briefcase,
  Percent,
  FileCheck2,
  Package,
  ArrowUpRight,
  Plus,
  Users,
  Calendar,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type PeriodPreset = 'all' | 'today' | 'yesterday' | 'last_month' | 'custom';

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function parseEntityDate(value?: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolvePeriodRange(
  preset: PeriodPreset,
  customFrom: string,
  customTo: string
): { from: Date | null; to: Date | null } {
  const now = new Date();

  if (preset === 'today') {
    return { from: startOfDay(now), to: endOfDay(now) };
  }

  if (preset === 'yesterday') {
    const day = new Date(now);
    day.setDate(day.getDate() - 1);
    return { from: startOfDay(day), to: endOfDay(day) };
  }

  if (preset === 'last_month') {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { from, to };
  }

  if (preset === 'custom') {
    return {
      from: customFrom ? startOfDay(new Date(customFrom)) : null,
      to: customTo ? endOfDay(new Date(customTo)) : null,
    };
  }

  return { from: null, to: null };
}

function inPeriod(date: Date | null, from: Date | null, to: Date | null): boolean {
  if (!from && !to) return true;
  if (!date) return false;
  if (from && date < from) return false;
  if (to && date > to) return false;
  return true;
}

export const DashboardView: React.FC = () => {
  const {
    quotations,
    opportunities,
    products,
    customers,
    openPreview,
    openBuilder,
    setActiveSection,
  } = useApp();

  const { hasPermission } = usePermissions();
  const canCreateQuote = hasPermission('quotations.create');

  const [period, setPeriod] = useState<PeriodPreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const { from: periodFrom, to: periodTo } = resolvePeriodRange(period, customFrom, customTo);

  const filteredQuotations = quotations.filter(q =>
    inPeriod(parseEntityDate(q.createdAt || q.date), periodFrom, periodTo)
  );

  const filteredOpportunities = opportunities.filter(o =>
    inPeriod(parseEntityDate(o.createdAt || o.createdDate || o.updatedAt), periodFrom, periodTo)
  );

  const acceptedQuotes = filteredQuotations.filter(q => q.status === 'Accepté');
  const acceptedValueTTC = acceptedQuotes.reduce((acc, q) => acc + q.totalTTC, 0);

  const activeOpportunities = filteredOpportunities.filter(
    o => !o.archived && o.status !== 'Gagné' && o.status !== 'Perdu'
  );
  const totalPipelineTTC = activeOpportunities.reduce(
    (acc, o) => acc + (o.estimatedAmountTTC || o.estimatedValue || 0),
    0
  );
  const totalWeightedPipeline = activeOpportunities.reduce(
    (acc, o) => acc + (o.weightedValue || 0),
    0
  );

  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  const monthlyBuckets = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: months[date.getMonth()],
      montant: 0,
    };
  });
  for (const quote of filteredQuotations) {
    const date = parseEntityDate(quote.createdAt || quote.date);
    if (!date) continue;
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const bucket = monthlyBuckets.find(item => item.key === key);
    if (bucket) bucket.montant += quote.totalTTC || 0;
  }
  const monthlyData = monthlyBuckets.map(({ month, montant }) => ({ month, montant }));

  const pipelineData = [
    {
      name: 'Nouveau',
      fullName: 'Nouveau contact',
      count: filteredOpportunities.filter(o => o.status === 'Nouveau contact' && !o.archived).length,
    },
    {
      name: 'Discussion',
      fullName: 'En discussion',
      count: filteredOpportunities.filter(o => o.status === 'En discussion' && !o.archived).length,
    },
    {
      name: 'À préparer',
      fullName: 'Devis à préparer',
      count: filteredOpportunities.filter(o => o.status === 'Devis à préparer' && !o.archived).length,
    },
    {
      name: 'Envoyé',
      fullName: 'Devis envoyé',
      count: filteredOpportunities.filter(o => o.status === 'Devis envoyé' && !o.archived).length,
    },
    {
      name: 'Négociation',
      fullName: 'Négociation',
      count: filteredOpportunities.filter(o => o.status === 'Négociation' && !o.archived).length,
    },
    {
      name: 'Gagné',
      fullName: 'Gagné',
      count: filteredOpportunities.filter(o => o.status === 'Gagné' && !o.archived).length,
    },
  ];

  const recentQuotes = filteredQuotations.slice(0, 6);
  const topOpportunities = [...activeOpportunities]
    .sort(
      (a, b) =>
        (b.estimatedAmountTTC || b.estimatedValue || 0) -
        (a.estimatedAmountTTC || a.estimatedValue || 0)
    )
    .slice(0, 5);

  const periodLabel =
    period === 'today'
      ? "Aujourd'hui"
      : period === 'yesterday'
      ? 'Hier'
      : period === 'last_month'
        ? 'Mois dernier'
        : period === 'custom'
          ? 'Période personnalisée'
          : 'Toute la période';

  const chartTooltipStyle = {
    backgroundColor: 'var(--color-bg-elevated)',
    borderColor: 'var(--color-border)',
    borderRadius: '8px',
    fontSize: '11px',
    color: 'var(--color-text)',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid var(--color-border)',
  };

  const todayLabel = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="p-5 sm:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <p className="text-sm text-[var(--color-text-secondary)] capitalize">{todayLabel}</p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-text-muted)] mr-0.5">
                <Calendar className="w-3.5 h-3.5" />
                Période
              </span>
              {(
                [
                  { id: 'all', label: 'Tout' },
                  { id: 'today', label: "Aujourd'hui" },
                  { id: 'yesterday', label: 'Hier' },
                  { id: 'last_month', label: 'Mois dernier' },
                  { id: 'custom', label: 'Calendrier' },
                ] as const
              ).map(option => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPeriod(option.id)}
                  className={`h-8 px-2.5 rounded-[var(--radius-md)] text-[11px] font-medium border transition-colors cursor-pointer ${
                    period === option.id
                      ? 'bg-[var(--color-primary-muted)] border-[var(--color-primary)] text-[var(--color-text)]'
                      : 'bg-[var(--color-bg-elevated)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <AppButton variant="secondary" size="sm" onClick={() => setActiveSection('opportunities')}>
                Voir le pipeline
              </AppButton>
              {canCreateQuote && (
                <AppButton
                  id="dashboard-new-quote-btn"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => openBuilder()}
                >
                  Nouveau devis
                </AppButton>
              )}
            </div>
          </div>
        </div>
        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 justify-end">
            <label className="text-[11px] text-[var(--color-text-muted)] flex items-center gap-1.5">
              Du
              <input
                type="date"
                value={customFrom}
                onChange={e => setCustomFrom(e.target.value)}
                className="app-input h-8 text-[11px] w-[140px]"
              />
            </label>
            <label className="text-[11px] text-[var(--color-text-muted)] flex items-center gap-1.5">
              Au
              <input
                type="date"
                value={customTo}
                onChange={e => setCustomTo(e.target.value)}
                className="app-input h-8 text-[11px] w-[140px]"
              />
            </label>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          icon={<Briefcase className="w-4 h-4" />}
          label="Pipeline totale"
          value={formatMAD(totalPipelineTTC)}
          context={`${activeOpportunities.length} affaires actives`}
          tone="default"
        />
        <KpiCard
          icon={<Percent className="w-4 h-4" />}
          label="Valeur pondérée"
          value={formatMAD(totalWeightedPipeline)}
          context="Selon les étapes"
          tone="primary"
        />
        <KpiCard
          icon={<FileCheck2 className="w-4 h-4" />}
          label="Devis conclus"
          value={formatMAD(acceptedValueTTC)}
          context={`${acceptedQuotes.length} proposition${acceptedQuotes.length !== 1 ? 's' : ''} validée${acceptedQuotes.length !== 1 ? 's' : ''}`}
          tone="success"
        />
        <KpiCard
          icon={<Package className="w-4 h-4" />}
          label="Catalogue & réseau"
          value={products.length}
          context={
            <span className="inline-flex items-center gap-1">
              <Users className="w-3 h-3" />
              {customers.length} clients suivis · modèles actifs
            </span>
          }
          tone="default"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-5 sm:p-6">
          <div className="flex items-start justify-between mb-5 gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-text)]">
                Évolution commerciale
              </h3>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                Volume devis (MAD)
              </p>
            </div>
            <span className="text-[10px] font-medium text-[var(--color-text-muted)] bg-[var(--color-bg-subtle)] px-2 py-1 rounded-[var(--radius-sm)]">
              {periodLabel}
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="month"
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  tickFormatter={v => `${v / 1000}k`}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number | string) => [
                    `${Number(value).toLocaleString('fr-FR')} MAD`,
                    'Volume',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="montant"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#goldAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-5 sm:p-6">
          <div className="flex items-start justify-between mb-5 gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Pipeline</h3>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                Affaires par étape
              </p>
            </div>
            <button
              onClick={() => setActiveSection('opportunities')}
              className="text-[11px] text-[var(--color-primary)] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Voir tout
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--color-text-muted)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(val: number | string, _name: string, item: { payload?: { fullName?: string } }) => [
                    `${val} — ${item.payload?.fullName || ''}`,
                    'Affaires',
                  ]}
                />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="px-5 py-4 flex justify-between items-center border-b border-[var(--color-border)]">
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Derniers devis</h3>
              <p className="text-[11px] text-[var(--color-text-muted)]">Activité récente</p>
            </div>
            <button
              onClick={() => setActiveSection('quotations')}
              className="text-[11px] text-[var(--color-primary)] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Tous les devis
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentQuotes.length === 0 ? (
            <EmptyState
              className="border-0 rounded-none"
              title="Aucun devis"
              description="Créez votre première proposition commerciale."
              action={
                canCreateQuote ? (
                  <AppButton size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => openBuilder()}>
                    Nouveau devis
                  </AppButton>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>Référence</th>
                    <th>Client</th>
                    <th className="text-right">Montant TTC</th>
                    <th className="text-center">Statut</th>
                    <th className="text-right" />
                  </tr>
                </thead>
                <tbody>
                  {recentQuotes.map(q => (
                    <tr key={q.id}>
                      <td className="font-mono font-semibold text-[var(--color-text)]">
                        {q.quotationNumber}
                      </td>
                      <td>
                        <div className="font-medium text-[var(--color-text)]">
                          {q.customer.companyName}
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)] truncate max-w-[200px]">
                          {q.projectTitle}
                        </div>
                      </td>
                      <td className="text-right font-semibold tabular-nums">
                        {formatMAD(q.totalTTC)}
                      </td>
                      <td className="text-center">
                        <StatusBadge status={q.status} />
                      </td>
                      <td className="text-right">
                        <button
                          onClick={() => openPreview(q)}
                          className="text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                        >
                          Aperçu
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--color-border)] flex justify-between items-center">
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-text)]">
                Top opportunités
              </h3>
              <p className="text-[11px] text-[var(--color-text-muted)]">Par montant estimé</p>
            </div>
            <button
              onClick={() => setActiveSection('opportunities')}
              className="text-[11px] text-[var(--color-primary)] font-semibold hover:underline cursor-pointer"
            >
              Pipeline
            </button>
          </div>

          {topOpportunities.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--color-text-muted)]">
              Aucune affaire active
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {topOpportunities.map(opp => (
                <li key={opp.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--color-text)] truncate">
                      {opp.title || opp.projectName || 'Sans titre'}
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5 truncate">
                      {opp.customerName || opp.clientName || '—'}
                    </div>
                    <div className="mt-1.5">
                      <StatusBadge status={opp.status} />
                    </div>
                  </div>
                  <div className="text-xs font-semibold tabular-nums text-[var(--color-text)] shrink-0">
                    {formatMAD(opp.estimatedAmountTTC || opp.estimatedValue || 0)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
