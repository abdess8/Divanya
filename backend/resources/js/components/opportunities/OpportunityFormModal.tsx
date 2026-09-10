import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Opportunity, OpportunityStatus, ClientType, OpportunityPriority } from '../../types';
import { X, Sparkles, Building, User, Phone, Mail, MapPin } from 'lucide-react';

interface OpportunityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunityToEdit?: Opportunity | null;
}

const STAGES: OpportunityStatus[] = [
  'Nouveau contact',
  'En discussion',
  'Devis à préparer',
  'Devis envoyé',
  'Négociation',
  'Gagné',
  'Perdu',
];

const CLIENT_TYPES: ClientType[] = [
  'Architecte',
  'Promoteur',
  'Particulier',
  'Hôtellerie',
  'Entreprise',
];

const PRIORITIES: OpportunityPriority[] = ['Basse', 'Normale', 'Haute', 'Urgente'];

export const OpportunityFormModal: React.FC<OpportunityFormModalProps> = ({
  isOpen,
  onClose,
  opportunityToEdit,
}) => {
  const {
    customers,
    createOpportunity,
    updateOpportunity,
    showToast,
    currentUser,
  } = useApp();

  const [projectName, setProjectName] = useState(
    opportunityToEdit?.projectName || opportunityToEdit?.title || ''
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    opportunityToEdit?.clientId || opportunityToEdit?.customerId || (customers[0]?.id || '')
  );
  const [clientType, setClientType] = useState<ClientType>(
    opportunityToEdit?.clientType || 'Architecte'
  );
  const [clientPhone, setClientPhone] = useState(opportunityToEdit?.clientPhone || '');
  const [clientEmail, setClientEmail] = useState(opportunityToEdit?.clientEmail || '');
  const [projectLocation, setProjectLocation] = useState(
    opportunityToEdit?.projectLocation || 'Casablanca, Maroc'
  );
  const [commercialName, setCommercialName] = useState(
    opportunityToEdit?.commercialName || currentUser?.name || ''
  );
  const [estimatedAmountTTC, setEstimatedAmountTTC] = useState<number>(
    opportunityToEdit?.estimatedAmountTTC || opportunityToEdit?.estimatedValue || 150000
  );
  const [probability, setProbability] = useState<number>(
    opportunityToEdit?.probability !== undefined ? opportunityToEdit.probability : 50
  );
  const [status, setStatus] = useState<OpportunityStatus>(
    opportunityToEdit?.status || 'Nouveau contact'
  );
  const [priority, setPriority] = useState<OpportunityPriority>(
    opportunityToEdit?.priority || 'Normale'
  );
  const [expectedClosingDate, setExpectedClosingDate] = useState(
    opportunityToEdit?.expectedClosingDate || '2025-06-30'
  );
  const [source, setSource] = useState(
    opportunityToEdit?.source || 'Showroom Casablanca'
  );
  const [description, setDescription] = useState(opportunityToEdit?.description || '');
  const [notes, setNotes] = useState(opportunityToEdit?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCustomerChange = (cId: string) => {
    setSelectedCustomerId(cId);
    const found = customers.find(c => c.id === cId);
    if (found) {
      if (found.phone && !clientPhone) setClientPhone(found.phone);
      if (found.email && !clientEmail) setClientEmail(found.email);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) {
      showToast('Le nom du projet est requis', 'error');
      return;
    }

    const selectedCustomer = customers.find(c => c.id === selectedCustomerId) || customers[0];
    const customerName = selectedCustomer ? selectedCustomer.companyName : 'Client';

    const payload: Partial<Opportunity> = {
      projectName: projectName.trim(),
      title: projectName.trim(),
      clientId: selectedCustomerId,
      customerId: selectedCustomerId,
      clientName: customerName,
      customerName: customerName,
      clientType,
      clientPhone,
      clientEmail,
      projectLocation,
      commercialName,
      commercialId: currentUser?.id,
      estimatedAmountTTC: Number(estimatedAmountTTC),
      estimatedValue: Number(estimatedAmountTTC),
      estimatedAmountHT: Math.round(Number(estimatedAmountTTC) / 1.2),
      probability: Number(probability),
      weightedValue: Math.round(Number(estimatedAmountTTC) * (Number(probability) / 100)),
      status,
      priority,
      expectedClosingDate,
      source,
      description,
      notes,
    };

    setIsSubmitting(true);
    try {
      if (opportunityToEdit) {
        await updateOpportunity(opportunityToEdit.id, payload);
      } else {
        await createOpportunity(payload);
      }
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const weightedCalc = Math.round(Number(estimatedAmountTTC) * (Number(probability) / 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-[10px] text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#171717] dark:text-white">
            {opportunityToEdit ? 'Modifier le projet d\'aménagement' : 'Nouvelle opportunité commerciale'}
          </h2>
          <p className="text-xs text-[#7A7A7A] dark:text-zinc-400">
            Pipeline Showroom Casablanca • Suivi de prescription et vente de mobilier
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Row 1: Nom du projet & Étape */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Nom du projet / Référence <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={projectName}
                onChange={e => setProjectName(e.target.value)}
                placeholder="Ex: Villa Californie - Salon & Salle à manger"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Étape du pipeline
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as OpportunityStatus)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white focus:border-[#D99A00] outline-none cursor-pointer"
              >
                {STAGES.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Client & Typologie */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Client / Prescripteur
              </label>
              <select
                value={selectedCustomerId}
                onChange={e => handleCustomerChange(e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white focus:border-[#D99A00] outline-none cursor-pointer"
              >
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} {c.contactName ? `(${c.contactName})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Type de client
              </label>
              <select
                value={clientType}
                onChange={e => setClientType(e.target.value as ClientType)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white focus:border-[#D99A00] outline-none cursor-pointer"
              >
                {CLIENT_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Coordonnées rapides */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Téléphone contact
              </label>
              <input
                type="text"
                value={clientPhone}
                onChange={e => setClientPhone(e.target.value)}
                placeholder="+212 6..."
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={e => setClientEmail(e.target.value)}
                placeholder="contact@agence.ma"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Localisation projet
              </label>
              <input
                type="text"
                value={projectLocation}
                onChange={e => setProjectLocation(e.target.value)}
                placeholder="Ex: Anfa, Casablanca"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
              />
            </div>
          </div>

          {/* Row 4: Montant TTC, Probabilité, Valeur Pondérée */}
          <div className="p-3.5 bg-[#FAF8F3] dark:bg-zinc-800/50 rounded-[12px] border border-[#E8E5DE] dark:border-zinc-700/80">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                  Montant Estimé TTC (MAD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={estimatedAmountTTC}
                  onChange={e => setEstimatedAmountTTC(Number(e.target.value))}
                  className="w-full bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-sm font-bold text-[#171717] dark:text-white focus:border-[#D99A00] outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                  <span>Probabilité de closing</span>
                  <span className="text-[#D99A00]">{probability}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={probability}
                  onChange={e => setProbability(Number(e.target.value))}
                  className="w-full accent-[#D99A00] cursor-pointer"
                />
              </div>

              <div className="bg-white dark:bg-zinc-800 p-2.5 rounded-[10px] border border-[#E8E5DE] dark:border-zinc-700">
                <div className="text-[10px] uppercase tracking-wider text-[#7A7A7A] font-medium">
                  Valeur Pondérée
                </div>
                <div className="text-sm font-bold text-[#D99A00]">
                  {weightedCalc.toLocaleString('fr-FR')} MAD
                </div>
              </div>
            </div>
          </div>

          {/* Row 5: Commercial, Priorité, Date prévisionnelle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Commercial en charge
              </label>
              <select
                value={commercialName}
                onChange={e => setCommercialName(e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white focus:border-[#D99A00] outline-none cursor-pointer"
              >
                <option value="Salma Benjelloun">Salma Benjelloun (Directrice)</option>
                <option value="Yassine Mansouri">Yassine Mansouri (Commercial)</option>
                <option value="Karim Bennani">Karim Bennani (Showroom)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Priorité
              </label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as OpportunityPriority)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white focus:border-[#D99A00] outline-none cursor-pointer"
              >
                {PRIORITIES.map(p => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Date de closing prévue
              </label>
              <input
                type="date"
                value={expectedClosingDate}
                onChange={e => setExpectedClosingDate(e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white focus:border-[#D99A00] outline-none"
              />
            </div>
          </div>

          {/* Description & Notes */}
          <div>
            <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
              Description du besoin / Pièces à meubler
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={2}
              placeholder="Ex: Aménagement complet de 2 salons, 1 salle à manger et terrasse. Style contemporain chic, finitions noyer et velours."
              className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] p-2.5 text-xs text-[#171717] dark:text-white placeholder-[#7A7A7A] focus:border-[#D99A00] outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8E5DE] dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#7A7A7A] hover:text-[#171717] rounded-[11px] hover:bg-[#FAF8F3] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold-cta px-5 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{opportunityToEdit ? 'Mettre à jour' : 'Enregistrer le projet'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
