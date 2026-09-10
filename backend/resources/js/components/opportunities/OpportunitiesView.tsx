import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Opportunity, OpportunityStatus, LossReason } from '../../types';
import { formatMAD } from '../../lib/formatters';
import { OpportunityDetailDrawer } from './OpportunityDetailDrawer';
import { OpportunityFormModal } from './OpportunityFormModal';
import { LossReasonModal } from './LossReasonModal';
import { KpiCard, AppButton, PageHeader } from '../ui';
import {
  Briefcase,
  Plus,
  Search,
  Columns,
  List as ListIcon,
  MoreVertical,
  Building,
  FileText,
  Copy,
  Archive,
  Percent,
  CheckCircle2,
  Target,
  Clock,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';

interface StageConfig {
  status: OpportunityStatus;
  label: string;
  badgeColor: string;
  borderColor: string;
}

const STAGES: StageConfig[] = [
  { status: 'Nouveau contact', label: 'Nouveau contact', badgeColor: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300', borderColor: 'border-zinc-300' },
  { status: 'En discussion', label: 'En discussion', badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300', borderColor: 'border-blue-300' },
  { status: 'Devis à préparer', label: 'Devis à préparer', badgeColor: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300', borderColor: 'border-amber-400' },
  { status: 'Devis envoyé', label: 'Devis envoyé', badgeColor: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300', borderColor: 'border-purple-300' },
  { status: 'Négociation', label: 'Négociation', badgeColor: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300', borderColor: 'border-indigo-400' },
  { status: 'Gagné', label: 'Gagné', badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', borderColor: 'border-emerald-500' },
  { status: 'Perdu', label: 'Perdu', badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300', borderColor: 'border-rose-400' },
];

const getStageBadgeClasses = (status: OpportunityStatus) => {
  const stage = STAGES.find(s => s.status === status);
  if (!stage) {
    return 'bg-[#FAF8F3] text-[#7A7A7A] border border-[#E8E5DE] dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
  }
  return `${stage.badgeColor} border ${stage.borderColor}`;
};

export const OpportunitiesView: React.FC = () => {
  const {
    opportunities,
    updateOpportunity,
    duplicateOpportunity,
    archiveOpportunity,
    deleteOpportunity,
    openBuilder,
    showToast,
    globalSearch,
  } = useApp();

  const { hasAnyPermission, hasPermission } = usePermissions();
  const isDirectrice = hasAnyPermission(['opportunities.create', 'opportunities.update', 'opportunities.update_assigned']);
  const canDelete = hasPermission('opportunities.delete');

  // State
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchFilter, setSearchFilter] = useState('');
  const [commercialFilter, setCommercialFilter] = useState<string>('all');
  const [clientTypeFilter, setClientTypeFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);

  // Modals & Drawers
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [oppToEdit, setOppToEdit] = useState<Opportunity | null>(null);

  // Loss Reason Prompt
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [oppForLoss, setOppForLoss] = useState<Opportunity | null>(null);

  // Card action menu active id
  const [activeMenuOppId, setActiveMenuOppId] = useState<string | null>(null);

  // Drag and Drop
  const [draggedOppId, setDraggedOppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<OpportunityStatus | null>(null);

  // Combined Search: globalSearch + local search
  const effectiveSearch = (globalSearch || searchFilter).toLowerCase().trim();

  // Filtered Opportunities
  const visibleOpportunities = opportunities.filter(opp => {
    if (!showArchived && opp.archived) return false;
    if (showArchived && !opp.archived) return false;

    if (commercialFilter !== 'all' && opp.commercialName !== commercialFilter) {
      return false;
    }
    if (clientTypeFilter !== 'all' && opp.clientType !== clientTypeFilter) {
      return false;
    }

    if (effectiveSearch) {
      const matchProject = (opp.projectName || opp.title || '').toLowerCase().includes(effectiveSearch);
      const matchClient = (opp.clientName || opp.customerName || '').toLowerCase().includes(effectiveSearch);
      const matchCommercial = (opp.commercialName || '').toLowerCase().includes(effectiveSearch);
      const matchDesc = (opp.description || '').toLowerCase().includes(effectiveSearch);
      if (!matchProject && !matchClient && !matchCommercial && !matchDesc) return false;
    }

    return true;
  });

  // Global Pipeline Metrics
  const activeOpps = opportunities.filter(o => !o.archived && o.status !== 'Perdu');
  const totalPipelineTTC = activeOpps.reduce((sum, o) => sum + (o.estimatedAmountTTC || o.estimatedValue || 0), 0);
  const totalWeightedValue = activeOpps.reduce((sum, o) => sum + (o.weightedValue || 0), 0);
  const wonOpps = opportunities.filter(o => o.status === 'Gagné' && !o.archived);
  const wonAmountTTC = wonOpps.reduce((sum, o) => sum + (o.estimatedAmountTTC || o.estimatedValue || 0), 0);
  const totalDeals = activeOpps.length;
  const winRate = opportunities.length > 0 ? Math.round((wonOpps.length / opportunities.length) * 100) : 0;

  // Handlers
  const handleOpenDetail = (opp: Opportunity) => {
    setSelectedOpportunity(opp);
    setActiveMenuOppId(null);
  };

  const handleEditOpp = (opp: Opportunity) => {
    setOppToEdit(opp);
    setIsFormOpen(true);
    setActiveMenuOppId(null);
  };

  const handleCreateNew = () => {
    setOppToEdit(null);
    setIsFormOpen(true);
  };

  const handlePromptLoss = (opp: Opportunity) => {
    setOppForLoss(opp);
    setLossModalOpen(true);
    setActiveMenuOppId(null);
  };

  const handleConfirmLoss = async (reason: LossReason, notes?: string) => {
    if (!oppForLoss) return;
    try {
      await updateOpportunity(oppForLoss.id, {
        status: 'Perdu',
        lossReason: reason,
        notes: notes ? `${oppForLoss.notes ? oppForLoss.notes + '\n' : ''}[Motif perte: ${reason}] ${notes}` : oppForLoss.notes,
      });
      showToast(`Opportunité marquée comme perdue (${reason})`);
      setLossModalOpen(false);
      setOppForLoss(null);
    } catch (err: any) {
      showToast(err.message || 'Erreur clôture opportunité', 'error');
    }
  };

  const handleMoveStage = async (oppId: string, targetStage: OpportunityStatus) => {
    if (!isDirectrice) {
      showToast('Action réservée à la Directrice Commerciale', 'error');
      return;
    }

    const targetOpp = opportunities.find(o => o.id === oppId);
    if (!targetOpp) return;

    if (targetStage === 'Perdu') {
      handlePromptLoss(targetOpp);
      return;
    }

    try {
      await updateOpportunity(oppId, { status: targetStage });
    } catch (err: any) {
      showToast(err.message || 'Erreur déplacement opportunité', 'error');
    }
  };

  // Drag & Drop Handlers
  const onDragStart = (e: React.DragEvent, oppId: string) => {
    if (!isDirectrice) {
      e.preventDefault();
      return;
    }
    setDraggedOppId(oppId);
    e.dataTransfer.setData('text/plain', oppId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (e: React.DragEvent, stage: OpportunityStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) setDragOverStage(stage);
  };

  const onDragLeave = () => {
    setDragOverStage(null);
  };

  const onDrop = async (e: React.DragEvent, targetStage: OpportunityStatus) => {
    e.preventDefault();
    setDragOverStage(null);
    const oppId = e.dataTransfer.getData('text/plain') || draggedOppId;
    if (!oppId) return;

    const opp = opportunities.find(o => o.id === oppId);
    if (!opp || opp.status === targetStage) return;

    if (targetStage === 'Perdu') {
      handlePromptLoss(opp);
      return;
    }

    try {
      await updateOpportunity(oppId, { status: targetStage });
    } catch (err: any) {
      showToast(err.message || 'Erreur déplacement opportunité', 'error');
    } finally {
      setDraggedOppId(null);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateOpportunity(id);
      setActiveMenuOppId(null);
    } catch (err: any) {
      showToast(err.message || 'Erreur duplication', 'error');
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await archiveOpportunity(id);
      setActiveMenuOppId(null);
    } catch (err: any) {
      showToast(err.message || 'Erreur archivage', 'error');
    }
  };

  const handleDelete = async (opp: Opportunity) => {
    const label = opp.projectName || opp.title || 'cette opportunité';
    if (!confirm(`Supprimer définitivement « ${label} » ? Cette action est irréversible.`)) {
      return;
    }
    try {
      await deleteOpportunity(opp.id);
      if (selectedOpportunity?.id === opp.id) {
        setSelectedOpportunity(null);
      }
      setActiveMenuOppId(null);
    } catch (err: any) {
      showToast(err.message || 'Erreur suppression', 'error');
    }
  };

  const liveSelectedOpportunity = selectedOpportunity
    ? opportunities.find(o => o.id === selectedOpportunity.id) ?? null
    : null;

  return (
    <div className="p-5 sm:p-8 space-y-5 max-w-full">
      <PageHeader
        title="Opportunités"
        description="Pipeline Commercial"
        actions={
          isDirectrice ? (
            <AppButton
              id="new-opportunity-btn"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={handleCreateNew}
            >
              Nouvelle opportunité
            </AppButton>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={<Briefcase className="w-4 h-4" />}
          label="Pipeline actif"
          value={formatMAD(totalPipelineTTC)}
          context={`${totalDeals} affaires en cours`}
        />
        <KpiCard
          icon={<Percent className="w-4 h-4" />}
          label="Valeur pondérée"
          value={formatMAD(totalWeightedValue)}
          context="Selon probabilités"
          tone="primary"
        />
        <KpiCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          label="Affaires gagnées"
          value={formatMAD(wonAmountTTC)}
          context={`${wonOpps.length} projets conclus`}
          tone="success"
        />
        <KpiCard
          icon={<Target className="w-4 h-4" />}
          label="Taux de concrétisation"
          value={`${winRate}%`}
          context="Ratio de succès"
        />
      </div>

      <div className="bg-[var(--color-bg-elevated)] px-2.5 py-2 sm:px-3 rounded-[var(--radius-lg)] border border-[var(--color-border)]">
        <div className="flex items-center gap-1.5 w-full min-w-0">
          <div className="relative flex-1 min-w-0 max-w-[200px]">
            <Search className="w-3 h-3 text-[var(--color-text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value)}
              placeholder="Filtrer…"
              className="app-input pl-7 pr-2 h-8 text-[11px] w-full"
            />
          </div>

          <select
            value={commercialFilter}
            onChange={e => setCommercialFilter(e.target.value)}
            className="app-input h-8 text-[11px] w-[140px] max-w-[28%] shrink min-w-0"
          >
            <option value="all">Commerciaux</option>
            <option value="Salma Benjelloun">Salma Benjelloun</option>
            <option value="Yassine Mansouri">Yassine Mansouri</option>
          </select>

          <select
            value={clientTypeFilter}
            onChange={e => setClientTypeFilter(e.target.value)}
            className="app-input h-8 text-[11px] w-[120px] max-w-[24%] shrink min-w-0"
          >
            <option value="all">Types clients</option>
            <option value="Architecte">Architecte</option>
            <option value="Promoteur">Promoteur</option>
            <option value="Particulier">Particulier</option>
            <option value="Hôtellerie">Hôtellerie</option>
            <option value="Entreprise">Entreprise</option>
          </select>

          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className={`h-8 px-2 rounded-[var(--radius-md)] text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
              showArchived
                ? 'bg-[var(--color-primary-muted)] border-[var(--color-primary-border)] text-[var(--color-primary)]'
                : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {showArchived ? 'Archivés' : 'Archivés'}
          </button>

          <div className="ml-auto flex items-center p-0.5 bg-[var(--color-bg-subtle)] rounded-[var(--radius-md)] border border-[var(--color-border)] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`p-1 rounded-[var(--radius-sm)] transition-all cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Vue Kanban"
              aria-pressed={viewMode === 'kanban'}
            >
              <Columns className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1 rounded-[var(--radius-sm)] transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Vue Liste"
              aria-pressed={viewMode === 'list'}
            >
              <ListIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. KANBAN PIPELINE VIEW */}
      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4 pt-1 min-h-[600px] items-start">
          {STAGES.map(stage => {
            const stageOpps = visibleOpportunities.filter(o => o.status === stage.status);
            const stageTotalTTC = stageOpps.reduce(
              (sum, o) => sum + (o.estimatedAmountTTC || o.estimatedValue || 0),
              0
            );
            const isDropTarget = dragOverStage === stage.status;

            return (
              <div
                key={stage.status}
                onDragOver={e => onDragOver(e, stage.status)}
                onDragLeave={onDragLeave}
                onDrop={e => onDrop(e, stage.status)}
                className={`w-72 shrink-0 rounded-[16px] bg-[#FAF8F3] dark:bg-[#111827] border transition-all flex flex-col max-h-[82vh] ${
                  isDropTarget
                    ? 'border-[#D99A00] ring-2 ring-[#D99A00]/20 bg-[#FAF8F3]/90'
                    : 'border-[#E8E5DE] dark:border-zinc-800'
                }`}
              >
                {/* Column Header */}
                <div className="p-3.5 border-b border-[#E8E5DE] dark:border-zinc-800 bg-white/70 dark:bg-zinc-800/40 rounded-t-[16px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#171717] dark:text-white truncate">
                      {stage.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white dark:bg-zinc-700 text-[#7A7A7A] dark:text-zinc-300 border border-[#E8E5DE] dark:border-zinc-700">
                      {stageOpps.length}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-[#D99A00] mt-1">
                    {formatMAD(stageTotalTTC)}
                  </div>
                </div>

                {/* Cards Container */}
                <div className="p-3 space-y-3 overflow-y-auto flex-1">
                  {stageOpps.length === 0 ? (
                    <div className="p-6 text-center border-2 border-dashed border-[#E8E5DE] dark:border-zinc-800 rounded-[12px] text-[#7A7A7A] text-xs">
                      Aucune affaire
                    </div>
                  ) : (
                    stageOpps.map(opp => {
                      const isMenuOpen = activeMenuOppId === opp.id;
                      const weighted = opp.weightedValue || Math.round((opp.estimatedAmountTTC || opp.estimatedValue || 0) * ((opp.probability || 50) / 100));

                      return (
                        <div
                          key={opp.id}
                          draggable={isDirectrice}
                          onDragStart={e => onDragStart(e, opp.id)}
                          onClick={() => handleOpenDetail(opp)}
                          className="bg-white dark:bg-[#161c24] p-4 rounded-[14px] border border-[#E8E5DE] dark:border-zinc-800 shadow-xs hover:shadow-md hover:border-[#D99A00] transition-all cursor-pointer relative group"
                        >
                          {/* Top Row: Client Type Badge & 3-dots Menu */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-[#FAF8F3] dark:bg-zinc-800 text-[#7A7A7A] dark:text-zinc-300 border border-[#E8E5DE] dark:border-zinc-700">
                              {opp.clientType || 'Architecte'}
                            </span>

                            <div
                              className="relative"
                              onClick={e => e.stopPropagation()}
                            >
                              <button
                                onClick={() =>
                                  setActiveMenuOppId(isMenuOpen ? null : opp.id)
                                }
                                className="p-1 rounded-[6px] text-[#7A7A7A] hover:text-[#171717] hover:bg-[#FAF8F3] cursor-pointer"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {isMenuOpen && (
                                <div className="absolute right-0 top-6 w-44 bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[12px] shadow-xl py-1 z-30 text-xs">
                                  <button
                                    onClick={() => handleOpenDetail(opp)}
                                    className="w-full px-3 py-2 text-left text-[#171717] dark:text-white hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 flex items-center gap-2"
                                  >
                                    <span>Ouvrir détail</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      openBuilder(undefined, opp);
                                      setActiveMenuOppId(null);
                                    }}
                                    className="w-full px-3 py-2 text-left text-[#171717] dark:text-white hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 flex items-center gap-2"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-[#D99A00]" />
                                    <span>Créer devis</span>
                                  </button>
                                  {isDirectrice && (
                                    <>
                                      <button
                                        onClick={() => handleDuplicate(opp.id)}
                                        className="w-full px-3 py-2 text-left text-[#171717] dark:text-white hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 flex items-center gap-2"
                                      >
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Dupliquer</span>
                                      </button>
                                      <button
                                        onClick={() => handleArchive(opp.id)}
                                        className="w-full px-3 py-2 text-left text-[#171717] dark:text-white hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 flex items-center gap-2"
                                      >
                                        <Archive className="w-3.5 h-3.5" />
                                        <span>{opp.archived ? 'Désarchiver' : 'Archiver'}</span>
                                      </button>
                                      <div className="border-t border-[#E8E5DE] dark:border-zinc-800 my-1" />
                                      <button
                                        onClick={() => handlePromptLoss(opp)}
                                        className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                                      >
                                        <span>Marquer comme perdu</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Project Name (Strong & Elegant) */}
                          <h4 className="text-xs font-bold text-[#171717] dark:text-white leading-snug line-clamp-2">
                            {opp.projectName || opp.title}
                          </h4>

                          {/* Client Name */}
                          <div className="text-[11px] text-[#7A7A7A] mt-0.5 truncate flex items-center gap-1">
                            <Building className="w-3 h-3 shrink-0" />
                            <span>{opp.clientName || opp.customerName}</span>
                          </div>

                          {/* Financial Metric Block */}
                          <div className="mt-3 pt-2.5 border-t border-[#E8E5DE] dark:border-zinc-800">
                            <div className="flex items-baseline justify-between">
                              <span className="text-sm font-bold text-[#171717] dark:text-white">
                                {formatMAD(opp.estimatedAmountTTC || opp.estimatedValue)}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#D99A00]/15 text-[#D99A00]">
                                {opp.probability !== undefined ? opp.probability : 50}%
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[10px] text-[#7A7A7A] mt-0.5">
                              <span>Pondéré : {formatMAD(weighted)}</span>
                              <span className="truncate max-w-[90px]">{opp.commercialName?.split(' ')[0]}</span>
                            </div>
                          </div>

                          {/* Footer: Last Activity & Target Date */}
                          <div className="flex items-center justify-between text-[9px] text-[#7A7A7A] mt-2 pt-2 border-t border-[#E8E5DE]/60 dark:border-zinc-800">
                            <span className="flex items-center gap-1 truncate">
                              <Clock className="w-3 h-3 text-[#D99A00]" />
                              <span>{opp.lastActivity || 'Récemment'}</span>
                            </span>
                            <span>{opp.expectedClosingDate || ''}</span>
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

      {/* 4. LIST / TABLE VIEW */}
      {viewMode === 'list' && (
        <div className="bg-white dark:bg-[#111827] rounded-[16px] border border-[#E8E5DE] dark:border-zinc-800 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40 text-[#7A7A7A]">
                <th className="py-3 px-4 font-semibold">Projet / Référence</th>
                <th className="py-3 px-4 font-semibold">Client & Type</th>
                <th className="py-3 px-4 font-semibold">Étape</th>
                <th className="py-3 px-4 font-semibold text-right">Montant TTC</th>
                <th className="py-3 px-4 font-semibold text-center">Probabilité</th>
                <th className="py-3 px-4 font-semibold text-right">Valeur Pondérée</th>
                <th className="py-3 px-4 font-semibold">Commercial</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E5DE] dark:divide-zinc-800">
              {visibleOpportunities.map(opp => (
                <tr
                  key={opp.id}
                  onClick={() => handleOpenDetail(opp)}
                  className="hover:bg-[#FAF8F3]/60 dark:hover:bg-zinc-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-semibold text-[#171717] dark:text-white">
                    {opp.projectName || opp.title}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#171717] dark:text-white">
                      {opp.clientName || opp.customerName}
                    </div>
                    <div className="text-[10px] text-[#7A7A7A]">{opp.clientType}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${getStageBadgeClasses(opp.status)}`}
                    >
                      {opp.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-[#171717] dark:text-white">
                    {formatMAD(opp.estimatedAmountTTC || opp.estimatedValue)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D99A00]/15 text-[#D99A00]">
                      {opp.probability !== undefined ? opp.probability : 50}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-[#D99A00]">
                    {formatMAD(opp.weightedValue || 0)}
                  </td>
                  <td className="py-3 px-4 text-[#7A7A7A]">{opp.commercialName}</td>
                  <td className="py-3 px-4 text-right" onClick={e => e.stopPropagation()}>
                    <div className="inline-flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(opp)}
                        className="p-1.5 rounded-md text-[#7A7A7A] hover:text-[#D99A00] hover:bg-[#D99A00]/10 transition-colors cursor-pointer"
                        title="Voir"
                        aria-label="Voir l'opportunité"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {isDirectrice && (
                        <button
                          type="button"
                          onClick={() => handleEditOpp(opp)}
                          className="p-1.5 rounded-md text-[#7A7A7A] hover:text-[#171717] hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          title="Modifier"
                          aria-label="Modifier l'opportunité"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(opp)}
                          className="p-1.5 rounded-md text-[#7A7A7A] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                          title="Supprimer"
                          aria-label="Supprimer l'opportunité"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. MULTI-TAB OPPORTUNITY DETAIL DRAWER */}
      <OpportunityDetailDrawer
        opportunity={liveSelectedOpportunity}
        onClose={() => setSelectedOpportunity(null)}
        onEdit={opp => {
          setSelectedOpportunity(null);
          handleEditOpp(opp);
        }}
        onPromptLoss={opp => {
          setSelectedOpportunity(null);
          handlePromptLoss(opp);
        }}
      />

      {/* 6. CREATE / EDIT MODAL */}
      <OpportunityFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setOppToEdit(null);
        }}
        opportunityToEdit={oppToEdit}
      />

      {/* 7. LOSS REASON MODAL */}
      <LossReasonModal
        isOpen={lossModalOpen}
        onClose={() => {
          setLossModalOpen(false);
          setOppForLoss(null);
        }}
        onConfirm={handleConfirmLoss}
        opportunityTitle={oppForLoss?.projectName || oppForLoss?.title || ''}
      />
    </div>
  );
};
