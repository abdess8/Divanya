import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Quotation, QuotationStatus } from '../../types';
import { formatMAD, formatDateFR, calculateValidityDate } from '../../lib/formatters';
import { QuotationQuickPreviewDrawer } from './QuotationQuickPreviewDrawer';
import { KpiCard, AppButton, PageHeader, ConfirmDeleteModal, WhatsAppIcon } from '../ui';
import { useConfirmDelete } from '../../hooks/useConfirmDelete';
import {
  Search,
  Plus,
  Eye,
  Edit3,
  Copy,
  Trash2,
  LayoutList,
  Columns3,
  ChevronDown,
  FileText,
  FileCheck,
  Handshake,
  Scale,
  Download,
} from 'lucide-react';
import { downloadQuotationPdf, openQuotationPdfPreview } from '../../lib/quotationPdf';

interface StatusBadgeProps {
  status: QuotationStatus;
  onChangeStatus?: (newStatus: QuotationStatus) => void;
  canEdit?: boolean;
}

const statusTheme: Record<QuotationStatus, { label: string; dot: string; bg: string; border: string; text: string }> = {
  Brouillon: {
    label: 'Brouillon',
    dot: 'bg-zinc-400',
    bg: 'bg-zinc-100 dark:bg-zinc-800/60',
    border: 'border-zinc-200 dark:border-zinc-700',
    text: 'text-zinc-700 dark:text-zinc-300',
  },
  Envoyé: {
    label: 'Envoyé',
    dot: 'bg-sky-500',
    bg: 'bg-sky-50 dark:bg-sky-950/30',
    border: 'border-sky-200 dark:border-sky-800',
    text: 'text-sky-800 dark:text-sky-300',
  },
  Négociation: {
    label: 'Négociation',
    dot: 'bg-amber-500',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-800',
    text: 'text-amber-800 dark:text-amber-300',
  },
  Accepté: {
    label: 'Accepté',
    dot: 'bg-emerald-500',
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    border: 'border-emerald-200 dark:border-emerald-800',
    text: 'text-emerald-800 dark:text-emerald-300',
  },
  Refusé: {
    label: 'Refusé',
    dot: 'bg-rose-500',
    bg: 'bg-rose-50 dark:bg-rose-950/30',
    border: 'border-rose-200 dark:border-rose-800',
    text: 'text-rose-800 dark:text-rose-300',
  },
  Expiré: {
    label: 'Expiré',
    dot: 'bg-zinc-400',
    bg: 'bg-zinc-100 dark:bg-zinc-800',
    border: 'border-zinc-200 dark:border-zinc-700',
    text: 'text-zinc-600 dark:text-zinc-400',
  },
  Annulé: {
    label: 'Annulé',
    dot: 'bg-zinc-500',
    bg: 'bg-zinc-100 dark:bg-zinc-800',
    border: 'border-zinc-300 dark:border-zinc-700',
    text: 'text-zinc-700 dark:text-zinc-300',
  },
};

const allStatuses: QuotationStatus[] = ['Brouillon', 'Envoyé', 'Négociation', 'Accepté', 'Refusé'];

export const QuotationStatusBadge: React.FC<StatusBadgeProps> = ({ status, onChangeStatus, canEdit = false }) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const theme = statusTheme[status] || statusTheme.Brouillon;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!canEdit || !onChangeStatus) {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-[8px] border ${theme.bg} ${theme.border} ${theme.text}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
        <span>{theme.label}</span>
      </span>
    );
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={e => {
          e.stopPropagation();
          setOpen(!open);
        }}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-[8px] border ${theme.bg} ${theme.border} ${theme.text} hover:border-[#D99A00]/50 transition-colors cursor-pointer`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
        <span>{theme.label}</span>
        <ChevronDown className="w-3 h-3 text-[#7A7A7A] ml-0.5" />
      </button>

      {open && (
        <div className="absolute left-0 mt-1 w-44 bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[11px] shadow-lg z-30 py-1">
          {allStatuses.map(st => {
            const t = statusTheme[st];
            return (
              <button
                key={st}
                onClick={e => {
                  e.stopPropagation();
                  onChangeStatus(st);
                  setOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-xs flex items-center gap-2 hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 text-left transition-colors cursor-pointer ${
                  st === status ? 'text-[#D99A00] font-bold' : 'text-[#171717] dark:text-white'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const QuotationsListView: React.FC = () => {
  const {
    quotations,
    openPreview,
    openBuilder,
    prepareBuilder,
    duplicateQuotation,
    deleteQuotation,
    updateQuotation,
    shareQuotationWhatsApp,
    showToast,
    globalSearch,
  } = useApp();

  const { hasAnyPermission } = usePermissions();
  const isDirectrice = hasAnyPermission(['quotations.create', 'quotations.update', 'quotations.update_assigned', 'quotations.delete']);
  const [localSearch, setLocalSearch] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('Tous');
  const [viewMode, setViewMode] = useState<'list' | 'pipeline'>('list');

  // Drawer state
  const [selectedQuotationForDrawer, setSelectedQuotationForDrawer] = useState<Quotation | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const deleteConfirm = useConfirmDelete();

  useEffect(() => {
    if (!selectedQuotationForDrawer) return;
    const fresh = quotations.find(q => q.id === selectedQuotationForDrawer.id);
    if (fresh && fresh !== selectedQuotationForDrawer) {
      setSelectedQuotationForDrawer(fresh);
    }
  }, [quotations, selectedQuotationForDrawer]);

  const totalCount = quotations.length;
  const totalValueTTC = quotations.reduce((acc, q) => acc + (q.totalTTC || 0), 0);
  
  const acceptedQuotes = quotations.filter(q => q.status === 'Accepté');
  const acceptedCount = acceptedQuotes.length;
  const acceptedTotalTTC = acceptedQuotes.reduce((acc, q) => acc + (q.totalTTC || 0), 0);

  const negotiationQuotes = quotations.filter(q => q.status === 'Négociation');
  const negotiationCount = negotiationQuotes.length;
  const negotiationTotalTTC = negotiationQuotes.reduce((acc, q) => acc + (q.totalTTC || 0), 0);

  const effectiveSearch = (globalSearch || localSearch).trim().toLowerCase();

  const filteredQuotations = quotations.filter(q => {
    const matchStatus = selectedStatus === 'Tous' || q.status === selectedStatus;
    if (!effectiveSearch) return matchStatus;
    const matchSearch =
      q.quotationNumber.toLowerCase().includes(effectiveSearch) ||
      (q.customer?.companyName || '').toLowerCase().includes(effectiveSearch) ||
      (q.customer?.contactName || '').toLowerCase().includes(effectiveSearch) ||
      (q.projectTitle || '').toLowerCase().includes(effectiveSearch) ||
      (q.commercialName || '').toLowerCase().includes(effectiveSearch);
    return matchStatus && matchSearch;
  });

  const handleOpenDrawer = (quote: Quotation) => {
    setSelectedQuotationForDrawer(quote);
    setIsDrawerOpen(true);
  };

  const handleDuplicate = async (id: string) => {
    try {
      const copy = await duplicateQuotation(id);
      prepareBuilder(copy);
      openBuilder(copy);
    } catch (e: any) {
      showToast(e.message || 'Erreur duplication', 'error');
    }
  };

  const handleDelete = (id: string, number: string) => {
    deleteConfirm.requestDelete(id, number);
  };

  const confirmDeleteQuotation = async () => {
    await deleteConfirm.runConfirm(async pending => {
      await deleteQuotation(pending.id);
      if (selectedQuotationForDrawer?.id === pending.id) {
        setIsDrawerOpen(false);
      }
    });
  };

  const handleStatusChange = async (id: string, status: QuotationStatus) => {
    try {
      await updateQuotation(id, { status });
      if (selectedQuotationForDrawer?.id === id) {
        setSelectedQuotationForDrawer(prev => (prev ? { ...prev, status } : null));
      }
      showToast(`Statut mis à jour : ${status}`);
    } catch (e: any) {
      showToast(e.message || 'Erreur mise à jour statut', 'error');
    }
  };

  const [sharingId, setSharingId] = useState<string | null>(null);

  const handleShare = async (quote: Quotation) => {
    if (sharingId) return;
    setSharingId(quote.id);
    try {
      const payload = await shareQuotationWhatsApp(quote.id);
      if (!payload.phoneValid) {
        showToast('Le numéro WhatsApp du client est invalide. Choisissez un contact dans WhatsApp.');
      }
      if (selectedQuotationForDrawer?.id === quote.id && payload.status) {
        setSelectedQuotationForDrawer(prev =>
          prev ? { ...prev, status: payload.status as QuotationStatus, publicLinkEnabled: true } : null,
        );
      }
    } catch (e: any) {
      showToast(e?.message || 'Erreur partage WhatsApp', 'error');
    } finally {
      setSharingId(null);
    }
  };

  const actionBtnClass =
    'p-1.5 rounded-[8px] border border-[#E8E5DE] dark:border-zinc-700 bg-[#FAF8F3] dark:bg-zinc-800 text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white hover:border-[#D99A00] hover:bg-white dark:hover:bg-zinc-700 transition-colors cursor-pointer';
  const actionDangerClass =
    'p-1.5 rounded-[8px] border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer';

  return (
    <div className="p-5 sm:p-8 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Devis"
        description="Liste des devis"
        actions={
          isDirectrice ? (
            <AppButton leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => openBuilder()}>
              Nouveau devis
            </AppButton>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={<FileText className="w-4 h-4" />}
          label="Devis créés"
          value={totalCount}
          context="Showroom Casablanca"
        />
        <KpiCard
          icon={<Scale className="w-4 h-4" />}
          label="Portefeuille TTC"
          value={formatMAD(totalValueTTC)}
          context="TVA incluse"
          tone="primary"
        />
        <KpiCard
          icon={<FileCheck className="w-4 h-4" />}
          label="Devis acceptés"
          value={acceptedCount}
          context={formatMAD(acceptedTotalTTC)}
          tone="success"
        />
        <KpiCard
          icon={<Handshake className="w-4 h-4" />}
          label="En négociation"
          value={negotiationCount}
          context={formatMAD(negotiationTotalTTC)}
          tone="warning"
        />
      </div>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] p-3.5 sm:p-4 rounded-[var(--radius-lg)] flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full xl:w-auto flex-1 xl:max-w-xl">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localSearch}
              onChange={e => setLocalSearch(e.target.value)}
              placeholder="N° devis, client, projet…"
              className="app-input pl-9!"
            />
          </div>

          <div className="flex items-center bg-[#FAF8F3] dark:bg-zinc-800/60 p-1 rounded-[11px] border border-[#E8E5DE] dark:border-zinc-700 shrink-0">
            <button
              onClick={() => setViewMode('list')}
              className={`py-1 px-3 text-xs font-semibold rounded-[8px] flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-zinc-700 text-[#171717] dark:text-white shadow-xs'
                  : 'text-[#7A7A7A] hover:text-[#171717]'
              }`}
              title="Vue Tableau Liste"
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Liste</span>
            </button>
            <button
              onClick={() => setViewMode('pipeline')}
              className={`py-1 px-3 text-xs font-semibold rounded-[8px] flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'pipeline'
                  ? 'bg-white dark:bg-zinc-700 text-[#171717] dark:text-white shadow-xs'
                  : 'text-[#7A7A7A] hover:text-[#171717]'
              }`}
              title="Vue Pipeline Kanban"
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pipeline</span>
            </button>
          </div>
        </div>

        {/* Status filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap w-full xl:w-auto pb-1 sm:pb-0 scrollbar-none">
          {['Tous', 'Brouillon', 'Envoyé', 'Négociation', 'Accepté', 'Refusé'].map(st => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`py-1 px-2.5 text-[11px] font-semibold rounded-[8px] transition-colors cursor-pointer whitespace-nowrap border ${
                selectedStatus === st
                  ? 'bg-[#D99A00] text-white border-[#D99A00]'
                  : 'bg-[#FAF8F3] dark:bg-zinc-800 text-[#7A7A7A] dark:text-zinc-300 border-[#E8E5DE] dark:border-zinc-700 hover:border-[#D99A00]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Main Content: Table or Pipeline */}
      {viewMode === 'list' ? (
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF8F3] dark:bg-zinc-800/40 border-b border-[#E8E5DE] dark:border-zinc-800 text-[11px] font-semibold text-[#7A7A7A]">
                  <th className="py-3 px-3 xl:px-5">N° Devis & Date</th>
                  <th className="py-3 px-3 xl:px-5">Client / Projet</th>
                  <th className="py-3 px-3 xl:px-5 text-right">
                    Montant TTC<span className="lg:hidden"> / Statut</span>
                  </th>
                  <th className="py-3 px-3 xl:px-5 hidden xl:table-cell">Validité</th>
                  <th className="py-3 px-3 xl:px-5 text-center hidden lg:table-cell">Statut</th>
                  <th className="py-3 px-3 xl:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5DE] dark:divide-zinc-800 text-xs">
                {filteredQuotations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-[#7A7A7A]">
                      Aucune proposition commerciale ne correspond aux critères sélectionnés.
                    </td>
                  </tr>
                ) : (
                  filteredQuotations.map(quote => {
                    const validity = calculateValidityDate(quote.date || quote.createdAt, quote.validityDays || 30);

                    return (
                      <tr
                        key={quote.id}
                        onClick={() => handleOpenDrawer(quote)}
                        className="hover:bg-[#FAF8F3]/60 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer group"
                      >
                        {/* 1. N° DEVIS + DATE */}
                        <td className="py-3.5 px-3 xl:px-5 align-middle whitespace-nowrap">
                          <div className="font-mono font-bold text-[#171717] dark:text-white group-hover:text-[#D99A00] transition-colors">
                            {quote.quotationNumber}
                          </div>
                          <div className="text-[11px] text-[#7A7A7A] mt-0.5">
                            {quote.date || formatDateFR(quote.createdAt)}
                          </div>
                          {/* Validité affichée ici sur tablette (colonne dédiée à partir de xl) */}
                          <div
                            className={`xl:hidden text-[10px] font-mono mt-0.5 ${validity.isExpired ? 'text-rose-500' : validity.daysLeft <= 7 ? 'text-amber-600' : 'text-[#7A7A7A]'}`}
                          >
                            {validity.isExpired
                              ? `Expiré J+${Math.abs(validity.daysLeft)}`
                              : `Valide J-${validity.daysLeft}`}
                          </div>
                        </td>

                        {/* 2. CLIENT / PROJET */}
                        <td className="py-3.5 px-3 xl:px-5 align-middle max-w-[200px] lg:max-w-xs">
                          <div className="font-semibold text-[#171717] dark:text-white truncate">
                            {quote.customer?.companyName || 'Client Prestige'}
                          </div>
                          <div className="text-[11px] text-[#7A7A7A] truncate mt-0.5">
                            {quote.projectTitle} • {quote.customer?.city || quote.deliveryLocation || 'Casablanca'}
                          </div>
                        </td>

                        {/* 3. MONTANT TTC */}
                        <td className="py-3.5 px-3 xl:px-5 align-middle text-right whitespace-nowrap">
                          <span className="font-bold text-[#171717] dark:text-white group-hover:text-[#D99A00] transition-colors">
                            {formatMAD(quote.totalTTC)}
                          </span>
                          {/* Statut sous le montant en mode portrait (colonne dédiée à partir de lg) */}
                          <div className="lg:hidden mt-1 flex justify-end" onClick={e => e.stopPropagation()}>
                            <QuotationStatusBadge
                              status={quote.status}
                              canEdit={isDirectrice}
                              onChangeStatus={st => handleStatusChange(quote.id, st)}
                            />
                          </div>
                        </td>

                        {/* 5. VALIDITÉ */}
                        <td className="py-3.5 px-3 xl:px-5 align-middle whitespace-nowrap hidden xl:table-cell">
                          <div className="flex flex-row items-center gap-2">
                            <span className={`text-xs font-semibold ${validity.isExpired ? 'text-rose-600' : 'text-[#171717] dark:text-white'}`}>
                              {validity.formatted}
                            </span>
                            <span className={`text-[11px] font-mono ${validity.isExpired ? 'text-rose-500' : validity.daysLeft <= 7 ? 'text-amber-600' : 'text-[#7A7A7A]'}`}>
                              {validity.isExpired ? `Expiré J+${Math.abs(validity.daysLeft)}` : `J-${validity.daysLeft}`}
                            </span>
                          </div>
                        </td>

                        {/* 6. STATUT */}
                        <td
                          className="py-3.5 px-3 xl:px-5 align-middle text-center hidden lg:table-cell"
                          onClick={e => e.stopPropagation()}
                        >
                          <QuotationStatusBadge
                            status={quote.status}
                            canEdit={isDirectrice}
                            onChangeStatus={st => handleStatusChange(quote.id, st)}
                          />
                        </td>

                        {/* 7. ACTIONS */}
                        <td
                          className="py-3.5 px-3 xl:px-5 align-middle text-right"
                          onClick={e => e.stopPropagation()}
                        >
                          {/* Sur tablette : boutons sur 2 lignes de 3 pour que tout reste visible */}
                          <div className="flex flex-wrap items-center justify-end gap-1 ml-auto max-w-[96px] xl:max-w-none xl:flex-nowrap">
                            <button
                              onClick={() => openQuotationPdfPreview(quote)}
                              className={actionBtnClass}
                              title="Aperçu PDF"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  await downloadQuotationPdf(quote);
                                } catch {
                                  showToast('Impossible de générer le devis. Veuillez réessayer.', 'error');
                                }
                              }}
                              className={actionBtnClass}
                              title="Télécharger le PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleShare(quote)}
                              disabled={sharingId !== null}
                              className={`p-1.5 rounded-[8px] border border-[#25D366]/40 bg-[#25D366] text-white hover:bg-[#1ebe57] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${sharingId === quote.id ? 'animate-pulse' : ''}`}
                              title="Envoyer le devis en PDF sur WhatsApp"
                              aria-label="Envoyer le devis en PDF sur WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                            </button>
                            {isDirectrice && (
                              <>
                                <button
                                  onClick={() => openBuilder(quote)}
                                  className={actionBtnClass}
                                  title="Modifier"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDuplicate(quote.id)}
                                  className={actionBtnClass}
                                  title="Dupliquer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(quote.id, quote.quotationNumber)}
                                  className={actionDangerClass}
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* VUE PIPELINE (KANBAN) */
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
          {allStatuses.map(status => {
            const columnQuotes = filteredQuotations.filter(q => q.status === status);
            const columnTotal = columnQuotes.reduce((acc, q) => acc + (q.totalTTC || 0), 0);
            const theme = statusTheme[status];

            return (
              <div
                key={status}
                className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] shadow-xs flex flex-col min-h-[500px] overflow-hidden"
              >
                {/* Column Header */}
                <div className="p-3.5 border-b border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                    <span className="text-xs font-bold text-[#171717] dark:text-white">
                      {status}
                    </span>
                    <span className="text-[10px] font-bold text-[#7A7A7A] bg-white dark:bg-zinc-700 px-1.5 py-0.5 rounded-[6px] border border-[#E8E5DE] dark:border-zinc-600">
                      {columnQuotes.length}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-[#D99A00]">
                    {formatMAD(columnTotal)}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="p-3 space-y-3 flex-1 overflow-y-auto">
                  {columnQuotes.length === 0 ? (
                    <div className="py-10 text-center text-[#7A7A7A] text-xs">
                      Aucun devis
                    </div>
                  ) : (
                    columnQuotes.map(quote => {
                      const validity = calculateValidityDate(quote.date || quote.createdAt, quote.validityDays || 30);
                      const initials = quote.commercialName
                        ? quote.commercialName
                            .split(' ')
                            .map(w => w[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2)
                        : 'CM';

                      return (
                        <div
                          key={quote.id}
                          onClick={() => handleOpenDrawer(quote)}
                          className="bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] p-3.5 hover:border-[#D99A00] transition-all cursor-pointer group shadow-2xs space-y-2"
                        >
                          <div className="flex items-start justify-between">
                            <span className="font-mono text-xs font-bold text-[#171717] dark:text-white group-hover:text-[#D99A00] transition-colors">
                              {quote.quotationNumber}
                            </span>
                            <div className="text-right">
                              <div className="text-[10px] text-[#171717] dark:text-zinc-300">{validity.formatted}</div>
                              <span className={`text-[10px] font-mono ${validity.isExpired ? 'text-rose-500' : 'text-[#7A7A7A]'}`}>
                                {validity.isExpired ? `Expiré J+${Math.abs(validity.daysLeft)}` : `J-${validity.daysLeft}`}
                              </span>
                            </div>
                          </div>

                          <div>
                            <h5 className="text-xs font-semibold text-[#171717] dark:text-white truncate">
                              {quote.customer?.companyName || 'Client Prestige'}
                            </h5>
                            <p className="text-[11px] text-[#7A7A7A] truncate mt-0.5">
                              {quote.projectTitle}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-[#E8E5DE] dark:border-zinc-700 flex items-baseline justify-between">
                            <span className="text-[10px] font-semibold text-[#7A7A7A]">TTC</span>
                            <span className="font-bold text-[#171717] dark:text-white group-hover:text-[#D99A00] text-xs transition-colors">
                              {formatMAD(quote.totalTTC)}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-[#E8E5DE]/60 dark:border-zinc-700/60 flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-white dark:bg-zinc-700 border border-[#E8E5DE] text-[9px] font-bold text-[#D99A00] flex items-center justify-center">
                                {initials}
                              </div>
                              <span className="text-[10px] text-[#7A7A7A] truncate max-w-[90px]">
                                {quote.commercialName?.split(' ')[0] || 'Commercial'}
                              </span>
                            </div>

                            <button
                              onClick={e => {
                                e.stopPropagation();
                                openPreview(quote);
                              }}
                              className="p-1 text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white transition-colors"
                              title="Aperçu 3 Pages A4"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Preview Drawer */}
      <QuotationQuickPreviewDrawer
        quotation={selectedQuotationForDrawer}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onOpen3PagePreview={quote => {
          setIsDrawerOpen(false);
          openPreview(quote);
        }}
        onEdit={quote => {
          setIsDrawerOpen(false);
          openBuilder(quote);
        }}
        onDuplicate={id => handleDuplicate(id)}
        onDelete={(id, num) => handleDelete(id, num)}
        onStatusChange={(id, st) => handleStatusChange(id, st)}
      />

      <ConfirmDeleteModal
        open={deleteConfirm.open}
        itemName={deleteConfirm.pending ? `Devis ${deleteConfirm.pending.label}` : undefined}
        message="Cette action est irréversible. Voulez-vous vraiment supprimer ce devis ?"
        loading={deleteConfirm.loading}
        onCancel={deleteConfirm.cancel}
        onConfirm={confirmDeleteQuotation}
      />
    </div>
  );
};
