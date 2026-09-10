import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Opportunity, OpportunityStatus, OpportunityActivity } from '../../types';
import { formatMAD } from '../../lib/formatters';
import {
  X,
  Plus,
  FileText,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Users,
  Paperclip,
  TrendingUp,
  Tag,
  ExternalLink,
  Trash2,
  Edit2,
  Copy,
  Archive,
  ChevronRight,
  Package,
} from 'lucide-react';
import { PIPELINE_STAGES, SalesforceStylePipeline } from './SalesforceStylePipeline';

interface OpportunityDetailDrawerProps {
  opportunity: Opportunity | null;
  onClose: () => void;
  onEdit: (opp: Opportunity) => void;
  onPromptLoss: (opp: Opportunity) => void;
}

type DetailTab = 'overview' | 'activity' | 'products' | 'quotations' | 'documents' | 'notes';

export const OpportunityDetailDrawer: React.FC<OpportunityDetailDrawerProps> = ({
  opportunity,
  onClose,
  onEdit,
  onPromptLoss,
}) => {
  const {
    quotations,
    products,
    updateOpportunity,
    addOpportunityActivity,
    duplicateOpportunity,
    archiveOpportunity,
    openBuilder,
    openPreview,
    showToast,
  } = useApp();

  const { hasAnyPermission } = usePermissions();
  const isDirectrice = hasAnyPermission(['opportunities.update', 'opportunities.update_assigned', 'opportunities.create']);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  // New activity form
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [activityType, setActivityType] = useState<'note' | 'appel' | 'reunion' | 'email'>('note');
  const [activityTitle, setActivityTitle] = useState('');
  const [activityDesc, setActivityDesc] = useState('');

  // Internal note quick input
  const [internalNoteInput, setInternalNoteInput] = useState('');

  if (!opportunity) return null;

  const currentStageIndex = PIPELINE_STAGES.indexOf(opportunity.status);

  // Filter linked quotations
  const linkedQuotations = quotations.filter(
    q =>
      (opportunity.quotationIds && opportunity.quotationIds.includes(q.id)) ||
      (q.opportunityId && q.opportunityId === opportunity.id) ||
      (q.customerId && q.customerId === (opportunity.clientId || opportunity.customerId))
  );

  const handleStageClick = async (targetStage: OpportunityStatus) => {
    if (!isDirectrice) {
      showToast('Action réservée à la Directrice Commerciale', 'error');
      return;
    }
    if (targetStage === opportunity.status) return;
    if (targetStage === 'Perdu') {
      onPromptLoss(opportunity);
      return;
    }

    try {
      // Backend logs status change activity automatically
      await updateOpportunity(opportunity.id, { status: targetStage });
    } catch (err: any) {
      showToast(err.message || 'Erreur changement étape', 'error');
    }
  };

  const handleMarkStageComplete = () => {
    if (currentStageIndex < 0 || currentStageIndex >= PIPELINE_STAGES.length - 2) return;
    const next = PIPELINE_STAGES[currentStageIndex + 1];
    void handleStageClick(next);
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityTitle.trim()) return;
    try {
      await addOpportunityActivity(opportunity.id, {
        type: activityType,
        title: activityTitle.trim(),
        description: activityDesc.trim(),
      });
      setActivityTitle('');
      setActivityDesc('');
      setShowAddActivity(false);
    } catch (err: any) {
      showToast(err.message || 'Erreur ajout activité', 'error');
    }
  };

  const handleSaveInternalNote = async () => {
    if (!internalNoteInput.trim()) return;
    const existingNotes = opportunity.notes ? `${opportunity.notes}\n\n` : '';
    const newNotes = `${existingNotes}[${new Date().toLocaleDateString('fr-FR')}] ${internalNoteInput.trim()}`;
    try {
      await updateOpportunity(opportunity.id, { notes: newNotes });
      await addOpportunityActivity(opportunity.id, {
        type: 'note',
        title: 'Note interne ajoutée',
        description: internalNoteInput.trim(),
      });
      setInternalNoteInput('');
      showToast('Note enregistrée');
    } catch (err: any) {
      showToast(err.message || 'Erreur enregistrement note', 'error');
    }
  };

  const handleCreateQuotationForOpp = () => {
    openBuilder(undefined, opportunity);
    onClose();
  };

  const handleDuplicate = async () => {
    try {
      await duplicateOpportunity(opportunity.id);
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Erreur duplication', 'error');
    }
  };

  const handleToggleArchive = async () => {
    try {
      await archiveOpportunity(opportunity.id);
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Erreur archivage', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
      <div className="w-full max-w-4xl bg-white dark:bg-[#111827] h-full shadow-2xl flex flex-col border-l border-[#E8E5DE] dark:border-zinc-800 animate-in slide-in-from-right duration-200">
        {/* Top Header */}
        <div className="p-6 border-b border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D99A00]/15 text-[#D99A00]">
                  {opportunity.clientType || 'Architecte'}
                </span>
                <span className="text-xs text-[#7A7A7A]">•</span>
                <span className="text-xs text-[#7A7A7A]">{opportunity.source || 'Showroom'}</span>
                {opportunity.priority && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      opportunity.priority === 'Urgente' || opportunity.priority === 'Haute'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400'
                        : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    Priorité {opportunity.priority}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-[#171717] dark:text-white flex items-center gap-2">
                <span>{opportunity.projectName || opportunity.title}</span>
                {isDirectrice && (
                  <button
                    onClick={() => onEdit(opportunity)}
                    className="p-1 text-[#7A7A7A] hover:text-[#D99A00] cursor-pointer"
                    title="Modifier"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
              </h2>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[#7A7A7A] dark:text-zinc-400">
                <span className="font-semibold text-[#171717] dark:text-white">
                  {opportunity.clientName || opportunity.customerName}
                </span>
                {opportunity.clientPhone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {opportunity.clientPhone}
                  </span>
                )}
                {opportunity.clientEmail && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {opportunity.clientEmail}
                  </span>
                )}
                {opportunity.projectLocation && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {opportunity.projectLocation}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isDirectrice && (
                <>
                  <button
                    onClick={handleDuplicate}
                    className="p-2 rounded-[10px] border border-[#E8E5DE] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                    title="Dupliquer l'opportunité"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleToggleArchive}
                    className="p-2 rounded-[10px] border border-[#E8E5DE] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                    title={opportunity.archived ? 'Désarchiver' : 'Archiver'}
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-[10px] border border-[#E8E5DE] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Key Metrics Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[#E8E5DE] dark:border-zinc-700/80">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A7A7A]">Montant TTC</div>
              <div className="text-base font-bold text-[#171717] dark:text-white">
                {formatMAD(opportunity.estimatedAmountTTC || opportunity.estimatedValue)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A7A7A]">Probabilité</div>
              <div className="text-base font-bold text-[#D99A00]">
                {opportunity.probability !== undefined ? opportunity.probability : 50}%
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A7A7A]">Valeur Pondérée</div>
              <div className="text-base font-bold text-[#171717] dark:text-white">
                {formatMAD(opportunity.weightedValue || 0)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7A7A7A]">Commercial</div>
              <div className="text-xs font-semibold text-[#171717] dark:text-white truncate">
                {opportunity.commercialName}
              </div>
            </div>
          </div>

          {/* Quick Action Bar */}
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-[#E8E5DE] dark:border-zinc-700/80">
            <button
              onClick={handleCreateQuotationForOpp}
              className="btn-gold-cta py-1.5 px-3 text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>+ Créer un devis</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('activity');
                setShowAddActivity(true);
                setActivityType('reunion');
                setActivityTitle('Rendez-vous Showroom');
              }}
              className="py-1.5 px-3 text-xs font-medium bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 hover:bg-[#FAF8F3] text-[#171717] dark:text-white rounded-[11px] flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#D99A00]" />
              <span>Planifier rendez-vous</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('activity');
                setShowAddActivity(true);
                setActivityType('note');
                setActivityTitle('Note de suivi');
              }}
              className="py-1.5 px-3 text-xs font-medium bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 hover:bg-[#FAF8F3] text-[#171717] dark:text-white rounded-[11px] flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#D99A00]" />
              <span>Ajouter une note</span>
            </button>
          </div>

          <SalesforceStylePipeline
            currentStatus={opportunity.status}
            onStageClick={handleStageClick}
            canEdit={isDirectrice}
            onMarkComplete={handleMarkStageComplete}
          />
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#E8E5DE] dark:border-zinc-800 px-6 bg-white dark:bg-[#111827] overflow-x-auto">
          {[
            { id: 'overview', label: "Vue d'ensemble" },
            {
              id: 'activity',
              label: 'Activité & Historique',
              count: opportunity.activities?.length || 0,
            },
            { id: 'products', label: 'Mobilier pressenti' },
            { id: 'quotations', label: 'Devis associés', count: linkedQuotations.length },
            {
              id: 'documents',
              label: 'Plans & Moodboards',
              count: opportunity.attachments?.length || 0,
            },
            { id: 'notes', label: 'Notes internes' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as DetailTab)}
              className={`py-3 px-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'border-[#D99A00] text-[#D99A00]'
                  : 'border-transparent text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#FAF8F3] dark:bg-zinc-800 text-[#7A7A7A]">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 p-6 overflow-y-auto bg-white dark:bg-[#111827]">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6 max-w-2xl">
              <div>
                <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider mb-2">
                  Détail du projet
                </h4>
                <div className="p-4 rounded-[14px] border border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40 space-y-3 text-xs">
                  <p className="text-[#171717] dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                    {opportunity.description || 'Aucune description spécifique renseignée.'}
                  </p>
                  <div className="pt-2 border-t border-[#E8E5DE] dark:border-zinc-700/80 grid grid-cols-2 gap-2 text-[#7A7A7A]">
                    <div>
                      Date de création :{' '}
                      <span className="text-[#171717] dark:text-white font-medium">
                        {opportunity.createdDate || opportunity.createdAt}
                      </span>
                    </div>
                    <div>
                      Date cible de closing :{' '}
                      <span className="text-[#171717] dark:text-white font-medium">
                        {opportunity.expectedClosingDate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {opportunity.lossReason && (
                <div className="p-4 rounded-[14px] border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/20 text-xs">
                  <div className="font-semibold text-rose-700 dark:text-rose-400 mb-1 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    <span>Motif de clôture / Perte</span>
                  </div>
                  <div className="font-medium text-[#171717] dark:text-white">
                    {opportunity.lossReason}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider mb-2">
                  Dernières activités
                </h4>
                <div className="space-y-2">
                  {(opportunity.activities || []).slice(0, 3).map(act => (
                    <div
                      key={act.id}
                      className="p-3 rounded-[11px] border border-[#E8E5DE] dark:border-zinc-800 flex items-start gap-3 text-xs"
                    >
                      <div className="w-2 h-2 rounded-full bg-[#D99A00] mt-1.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-[#171717] dark:text-white">
                          {act.title}
                        </div>
                        <div className="text-[#7A7A7A] mt-0.5">{act.description}</div>
                      </div>
                      <div className="text-[10px] text-[#7A7A7A] shrink-0">{act.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ACTIVITY TIMELINE */}
          {activeTab === 'activity' && (
            <div className="space-y-6 max-w-2xl">
              <div className="flex items-center justify-between">
                <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider">
                  Journal d'interaction showroom & client
                </h4>
                <button
                  onClick={() => setShowAddActivity(!showAddActivity)}
                  className="btn-gold-cta py-1.5 px-3 text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Consigner une activité</span>
                </button>
              </div>

              {showAddActivity && (
                <form
                  onSubmit={handleCreateActivity}
                  className="p-4 rounded-[14px] border border-[#D99A00]/40 bg-[#FAF8F3] dark:bg-zinc-800/60 space-y-3"
                >
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { type: 'note', label: 'Note' },
                      { type: 'appel', label: 'Appel' },
                      { type: 'reunion', label: 'Rendez-vous' },
                      { type: 'email', label: 'Email' },
                    ].map(t => (
                      <button
                        key={t.type}
                        type="button"
                        onClick={() => setActivityType(t.type as any)}
                        className={`py-1.5 text-xs font-semibold rounded-[8px] cursor-pointer ${
                          activityType === t.type
                            ? 'bg-[#D99A00] text-white'
                            : 'bg-white dark:bg-zinc-800 text-[#7A7A7A] border border-[#E8E5DE] dark:border-zinc-700'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    required
                    value={activityTitle}
                    onChange={e => setActivityTitle(e.target.value)}
                    placeholder="Titre de l'activité (ex: Appel de suivi mobilier salon)"
                    className="w-full bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 rounded-[10px] px-3 py-2 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
                  />

                  <textarea
                    rows={2}
                    value={activityDesc}
                    onChange={e => setActivityDesc(e.target.value)}
                    placeholder="Compte-rendu succinct ou engagement convenu..."
                    className="w-full bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 rounded-[10px] p-2.5 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddActivity(false)}
                      className="px-3 py-1.5 text-xs text-[#7A7A7A] hover:text-[#171717] cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="btn-gold-cta py-1.5 px-4 text-xs font-semibold cursor-pointer shadow-xs"
                    >
                      Enregistrer
                    </button>
                  </div>
                </form>
              )}

              {/* Timeline Items */}
              <div className="relative pl-6 border-l-2 border-[#E8E5DE] dark:border-zinc-800 space-y-6">
                {(opportunity.activities || []).map(act => (
                  <div key={act.id} className="relative group">
                    <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white dark:bg-zinc-900 border-2 border-[#D99A00]" />
                    <div className="p-3.5 rounded-[12px] border border-[#E8E5DE] dark:border-zinc-800 bg-white dark:bg-zinc-800/40 shadow-xs">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-[#171717] dark:text-white">
                          {act.title}
                        </span>
                        <span className="text-[10px] text-[#7A7A7A]">{act.date}</span>
                      </div>
                      <p className="text-xs text-[#7A7A7A] dark:text-zinc-300 leading-relaxed">
                        {act.description}
                      </p>
                      <div className="mt-2 text-[10px] text-[#7A7A7A] flex items-center gap-1">
                        <span>Par {act.user}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PRODUCTS PRESSENTIS */}
          {activeTab === 'products' && (
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider">
                    Mobilier sélectionné pour ce projet
                  </h4>
                  <p className="text-xs text-[#7A7A7A]">
                    Collections du catalogue showroom pressenties pour cette proposition
                  </p>
                </div>
                <button
                  onClick={handleCreateQuotationForOpp}
                  className="btn-gold-cta py-1.5 px-3 text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Insérer dans un devis</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {products.slice(0, 4).map(p => (
                  <div
                    key={p.id}
                    className="p-3 rounded-[12px] border border-[#E8E5DE] dark:border-zinc-800 bg-white dark:bg-zinc-800/40 flex items-center gap-3"
                  >
                    <div className="w-14 h-14 rounded-[8px] bg-[#FAF8F3] dark:bg-zinc-700/50 overflow-hidden shrink-0 border border-[#E8E5DE] dark:border-zinc-700">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#7A7A7A]">
                          <Package className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#171717] dark:text-white truncate">
                        {p.title}
                      </div>
                      <div className="text-[10px] text-[#7A7A7A] truncate">{p.category}</div>
                      <div className="text-xs font-bold text-[#D99A00] mt-1">
                        {formatMAD(p.sellingPriceTTC)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: LINKED QUOTATIONS */}
          {activeTab === 'quotations' && (
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider">
                    Propositions commerciales & devis liés
                  </h4>
                  <p className="text-xs text-[#7A7A7A]">
                    Devis officiels 3 pages générés pour ce client / projet
                  </p>
                </div>
                <button
                  onClick={handleCreateQuotationForOpp}
                  className="btn-gold-cta py-1.5 px-3 text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Nouveau devis 3 pages</span>
                </button>
              </div>

              {linkedQuotations.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-[#E8E5DE] dark:border-zinc-800 rounded-[14px]">
                  <FileText className="w-8 h-8 text-[#7A7A7A] mx-auto mb-2 opacity-50" />
                  <p className="text-xs text-[#7A7A7A]">
                    Aucun devis n'a encore été rattaché à ce projet.
                  </p>
                  <button
                    onClick={handleCreateQuotationForOpp}
                    className="mt-3 btn-gold-cta py-1.5 px-4 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Générer la première proposition
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {linkedQuotations.map(q => (
                    <div
                      key={q.id}
                      className="p-4 rounded-[12px] border border-[#E8E5DE] dark:border-zinc-800 bg-white dark:bg-zinc-800/40 hover:border-[#D99A00] transition-all flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#171717] dark:text-white">
                            {q.quotationNumber}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              q.status === 'Accepté'
                                ? 'bg-emerald-100 text-emerald-700'
                                : q.status === 'Envoyé'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            {q.status}
                          </span>
                        </div>
                        <div className="text-xs text-[#7A7A7A] mt-0.5">
                          Émis le {q.date} • {q.items?.length || 0} articles de mobilier
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xs font-bold text-[#171717] dark:text-white">
                            {formatMAD(q.totalTTC)}
                          </div>
                          <div className="text-[10px] text-[#7A7A7A]">Montant TTC</div>
                        </div>
                        <button
                          onClick={() => openPreview(q)}
                          className="p-2 rounded-[10px] border border-[#E8E5DE] hover:bg-[#FAF8F3] text-[#7A7A7A] hover:text-[#D99A00] cursor-pointer"
                          title="Aperçu 3 pages"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: DOCUMENTS & ATTACHMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider">
                    Plans d'architecte, moodboards & fiches techniques
                  </h4>
                  <p className="text-xs text-[#7A7A7A]">
                    Documents rattachés au projet pour les équipes showroom
                  </p>
                </div>
                <button
                  onClick={() => showToast('Téléversement disponible via l\'interface fichiers')}
                  className="py-1.5 px-3 text-xs font-medium bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 hover:bg-[#FAF8F3] text-[#171717] dark:text-white rounded-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5 text-[#D99A00]" />
                  <span>+ Ajouter un plan</span>
                </button>
              </div>

              <div className="space-y-2">
                {(opportunity.attachments && opportunity.attachments.length > 0
                  ? opportunity.attachments
                  : [
                      {
                        id: 'att-1',
                        name: "Plan d'implantation 2D - RDC.pdf",
                        size: '4.2 MB',
                        uploadedAt: '2025-05-10',
                      },
                      {
                        id: 'att-2',
                        name: 'Planche de tendances & Moodboard Salon.pdf',
                        size: '8.7 MB',
                        uploadedAt: '2025-05-12',
                      },
                    ]
                ).map(att => (
                  <div
                    key={att.id}
                    className="p-3.5 rounded-[12px] border border-[#E8E5DE] dark:border-zinc-800 bg-white dark:bg-zinc-800/40 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-[8px] bg-[#FAF8F3] dark:bg-zinc-700 flex items-center justify-center text-[#D99A00]">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#171717] dark:text-white">
                          {att.name}
                        </div>
                        <div className="text-[10px] text-[#7A7A7A]">
                          {att.size} • Ajouté le {att.uploadedAt}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => showToast(`Téléchargement de "${att.name}" simulé`)}
                      className="text-xs font-semibold text-[#D99A00] hover:underline cursor-pointer"
                    >
                      Consulter
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: INTERNAL NOTES */}
          {activeTab === 'notes' && (
            <div className="space-y-4 max-w-2xl">
              <div>
                <h4 className="text-xs uppercase font-semibold text-[#7A7A7A] tracking-wider mb-1">
                  Notes de négociation & consignes showroom
                </h4>
                <p className="text-xs text-[#7A7A7A] mb-3">
                  Ces notes sont confidentielles et ne figureront jamais sur les devis client.
                </p>
              </div>

              <div className="p-4 rounded-[14px] border border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40 space-y-3">
                <textarea
                  rows={4}
                  value={internalNoteInput}
                  onChange={e => setInternalNoteInput(e.target.value)}
                  placeholder="Saisissez une observation interne (ex: Architecte sensible aux remises volume sur le cuir, livraison impérative avant fin juillet)..."
                  className="w-full bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] p-3 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleSaveInternalNote}
                    className="btn-gold-cta py-1.5 px-4 text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    Ajouter au dossier
                  </button>
                </div>
              </div>

              {opportunity.notes && (
                <div className="p-4 rounded-[14px] border border-[#E8E5DE] dark:border-zinc-800 bg-white dark:bg-zinc-800/30 text-xs text-[#171717] dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                  {opportunity.notes}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
