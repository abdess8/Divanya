import React, { useState } from 'react';
import { Quotation, QuotationStatus } from '../../types';
import { formatMAD, formatDateFR, formatRelativeTime, calculateValidityDate } from '../../lib/formatters';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { api } from '../../services/api';
import {
  downloadQuotationPdf,
  openQuotationPdfPreview,
} from '../../lib/quotationPdf';
import {
  X,
  Eye,
  Edit3,
  Copy,
  Trash2,
  Calendar,
  Clock,
  MapPin,
  Building,
  User,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  Layers,
  Download,
} from 'lucide-react';
import { WhatsAppIcon } from '../ui';

interface QuotationQuickPreviewDrawerProps {
  quotation: Quotation | null;
  isOpen: boolean;
  onClose: () => void;
  onOpen3PagePreview: (quotation: Quotation) => void;
  onEdit: (quotation: Quotation) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string, num: string) => void;
  onStatusChange: (id: string, status: QuotationStatus) => void;
}

const statusOptions: { status: QuotationStatus; label: string; dotColor: string }[] = [
  { status: 'Brouillon', label: 'Brouillon', dotColor: 'bg-zinc-400' },
  { status: 'Envoyé', label: 'Envoyé', dotColor: 'bg-sky-500' },
  { status: 'Négociation', label: 'Négociation', dotColor: 'bg-amber-500' },
  { status: 'Accepté', label: 'Accepté', dotColor: 'bg-emerald-500' },
  { status: 'Refusé', label: 'Refusé', dotColor: 'bg-rose-500' },
];

export const QuotationQuickPreviewDrawer: React.FC<QuotationQuickPreviewDrawerProps> = ({
  quotation,
  isOpen,
  onClose,
  onOpen3PagePreview,
  onEdit,
  onDuplicate,
  onDelete,
  onStatusChange,
}) => {
  const { showToast, shareQuotationWhatsApp, patchQuotationLocal } = useApp();
  const { hasAnyPermission } = usePermissions();
  const isDirectrice = hasAnyPermission(['quotations.update', 'quotations.update_assigned', 'quotations.public_link']);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [waBusy, setWaBusy] = useState(false);

  if (!isOpen || !quotation) return null;

  const validityInfo = calculateValidityDate(quotation.date || quotation.createdAt, quotation.validityDays || 30);
  const initials = quotation.commercialName
    ? quotation.commercialName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'CM';

  const shareUrl = `${window.location.origin}/quote/public/${quotation.publicToken}`;

  const handleCopyLink = async () => {
    try {
      const payload = await api.shareQuotation(quotation.id);
      if (payload.status) {
        patchQuotationLocal(quotation.id, {
          status: payload.status as QuotationStatus,
          publicLinkEnabled: payload.publicLinkEnabled,
          publicToken: payload.publicToken,
        });
      }
      await navigator.clipboard.writeText(payload.publicUrl);
      setCopiedLink(true);
      showToast('Lien public de consultation copié !');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast(`Lien généré : ${shareUrl}`);
    }
  };

  const handleWhatsApp = async () => {
    if (waBusy) return;
    setWaBusy(true);
    try {
      const payload = await shareQuotationWhatsApp(quotation.id);
      if (!payload.phoneValid) {
        showToast('Le numéro WhatsApp du client est invalide. Choisissez un contact dans WhatsApp.');
      }
    } catch (e: any) {
      showToast(e?.message || 'Erreur partage WhatsApp', 'error');
    } finally {
      setWaBusy(false);
    }
  };

  const currentStatusObj = statusOptions.find(s => s.status === quotation.status) || statusOptions[0];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Container */}
      <div className="relative w-full max-w-xl bg-white dark:bg-[#111827] border-l border-[#E8E5DE] dark:border-zinc-800 h-full flex flex-col shadow-2xl z-10 overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-6 border-b border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-mono text-base font-bold text-[#D99A00] tracking-wider">
              {quotation.quotationNumber}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A7A7A] bg-white dark:bg-zinc-700 px-2.5 py-0.5 rounded-[6px] border border-[#E8E5DE] dark:border-zinc-600">
              2 Pages A4
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpen3PagePreview(quotation)}
              className="btn-gold-cta py-1.5 px-3 text-xs font-semibold rounded-[8px] flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Aperçu 2P</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-[#7A7A7A] hover:text-[#171717] dark:hover:text-white rounded-[8px] hover:bg-white dark:hover:bg-zinc-700 transition-colors cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Status & Validity Banner */}
          <div className="bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#E8E5DE] dark:border-zinc-700 rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
            {/* Status with interactive dropdown */}
            <div className="relative">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-[#7A7A7A] block mb-1">
                Statut Commercial
              </span>
              {isDirectrice ? (
                <div>
                  <button
                    onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-zinc-700 border border-[#E8E5DE] dark:border-zinc-600 rounded-[8px] text-xs font-semibold text-[#171717] dark:text-white hover:border-[#D99A00] transition-colors cursor-pointer shadow-2xs"
                  >
                    <span className={`w-2 h-2 rounded-full ${currentStatusObj.dotColor}`} />
                    <span>{currentStatusObj.label}</span>
                    <ChevronDown className="w-3 h-3 text-[#7A7A7A]" />
                  </button>

                  {statusDropdownOpen && (
                    <div className="absolute left-0 mt-1 w-48 bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[11px] shadow-lg z-20 py-1">
                      {statusOptions.map(opt => (
                        <button
                          key={opt.status}
                          onClick={() => {
                            onStatusChange(quotation.id, opt.status);
                            setStatusDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-xs flex items-center gap-2 hover:bg-[#FAF8F3] dark:hover:bg-zinc-800 text-left cursor-pointer ${
                            quotation.status === opt.status ? 'text-[#D99A00] font-bold' : 'text-[#171717] dark:text-white'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${opt.dotColor}`} />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-zinc-700 border border-[#E8E5DE] rounded-[8px] text-xs font-semibold text-[#171717] dark:text-white">
                  <span className={`w-2 h-2 rounded-full ${currentStatusObj.dotColor}`} />
                  <span>{currentStatusObj.label}</span>
                </div>
              )}
            </div>

            {/* Validity info */}
            <div>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-[#7A7A7A] block mb-1">
                Validité Commerciale
              </span>
              <div className="flex items-center gap-2 text-xs text-[#171717] dark:text-white">
                <Calendar className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>{validityInfo.formatted}</span>
                <span
                  className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-[6px] border ${
                    validityInfo.isExpired
                      ? 'border-rose-200 text-rose-600 bg-rose-50'
                      : 'border-[#E8E5DE] text-[#7A7A7A] bg-white dark:bg-zinc-700'
                  }`}
                >
                  {validityInfo.isExpired ? 'Expiré' : `J-${validityInfo.daysLeft}`}
                </span>
              </div>
            </div>

            {/* Last Activity */}
            <div>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-[#7A7A7A] block mb-1">
                Dernière Activité
              </span>
              <div className="flex items-center gap-1.5 text-xs text-[#7A7A7A]">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatRelativeTime(quotation.updatedAt || quotation.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Client & Project Card */}
          <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-5 space-y-3 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] uppercase font-semibold tracking-wider text-[#D99A00] block mb-0.5">
                  Client / Entreprise
                </span>
                <h4 className="text-base font-bold text-[#171717] dark:text-white">
                  {quotation.customer?.companyName || 'Client Prestige'}
                </h4>
                <p className="text-xs text-[#7A7A7A] mt-0.5">
                  Contact : {quotation.customer?.contactName || 'Responsable de Projet'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-[#FAF8F3] dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 rounded-[8px] px-2.5 py-1">
                <MapPin className="w-3.5 h-3.5 text-[#D99A00]" />
                <span className="text-xs text-[#171717] dark:text-white font-medium">
                  {quotation.customer?.city || quotation.deliveryLocation || 'Casablanca'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8E5DE] dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#7A7A7A]">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#D99A00]" />
                <span className="text-[#171717] dark:text-zinc-300 font-mono">{quotation.customer?.phone || '+212 5 22 00 00 00'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D99A00]" />
                <span className="text-[#171717] dark:text-zinc-300 truncate">{quotation.customer?.email || 'contact@client.ma'}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8E5DE] dark:border-zinc-800">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-[#7A7A7A] block mb-1">
                Projet d'Aménagement
              </span>
              <p className="text-xs font-medium text-[#171717] dark:text-white">
                {quotation.projectTitle || 'Aménagement Mobilier Prestige Showroom'}
              </p>
            </div>
          </div>

          {/* Financial Summary Card */}
          <div className="bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#D99A00]/30 rounded-[16px] p-5 space-y-3 shadow-xs">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#D99A00] block">
              Synthèse Financière (Devise MAD)
            </span>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#7A7A7A]">
                <span>Total Produits TTC</span>
                <span className="font-mono font-medium text-[#171717] dark:text-white">
                  {formatMAD(
                    Number(quotation.productsTotalTTC) > 0
                      ? Number(quotation.productsTotalTTC)
                      : quotation.items?.reduce((acc, item) => acc + Number(item.finalPriceTTC || item.totalHT || 0), 0) || 0
                  )}
                </span>
              </div>
              <div className="flex justify-between text-[#7A7A7A]">
                <span>Dont TVA Incluse ({((quotation.vatRate || 0.2) * 100).toFixed(0)}%)</span>
                <span className="font-mono font-medium text-[#171717] dark:text-white">{formatMAD(quotation.vatAmount)}</span>
              </div>
              <div className="flex justify-between text-[#7A7A7A]">
                <span>Frais de Livraison</span>
                <span className="font-mono font-medium text-[#171717] dark:text-white">
                  {quotation.deliveryIncluded ? 'INCLUS' : formatMAD(Number(quotation.deliveryFee) || 0)}
                </span>
              </div>
              {(Number(quotation.discountPercent) > 0 || Number(quotation.discountAmount) > 0) && (
                <div className="flex justify-between text-amber-700 dark:text-amber-400">
                  <span>Remise legacy ({Number(quotation.discountPercent || 0)}%)</span>
                  <span className="font-mono font-medium">−{formatMAD(Number(quotation.discountAmount || 0))}</span>
                </div>
              )}
              <div className="pt-3 border-t border-[#E8E5DE] dark:border-zinc-700 flex justify-between items-baseline">
                <span className="text-xs font-bold uppercase text-[#171717] dark:text-white">
                  Total TTC
                </span>
                <span className="text-xl font-bold text-[#D99A00] tracking-tight font-mono">
                  {formatMAD(quotation.totalTTC)}
                </span>
              </div>
            </div>

            {/* Commercial Terms */}
            <div className="pt-3 border-t border-[#E8E5DE] dark:border-zinc-700 text-[11px] text-[#7A7A7A] space-y-1">
              <p>
                <strong className="text-[#171717] dark:text-white font-semibold">Paiement :</strong> {quotation.paymentTerms || '50% à la commande, solde à la livraison'}
              </p>
              <p>
                <strong className="text-[#171717] dark:text-white font-semibold">Délais :</strong> {quotation.deliveryDelay || '2 à 4 semaines ouvrées'}
              </p>
            </div>
          </div>

          {/* Assigned Commercial */}
          <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-4 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#FAF8F3] dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 text-[#D99A00] font-mono font-bold text-xs flex items-center justify-center">
                {initials}
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-[#7A7A7A] block">
                  Commercial Responsable
                </span>
                <h5 className="text-xs font-bold text-[#171717] dark:text-white">
                  {quotation.commercialName || 'Directrice Showroom'}
                </h5>
                <span className="text-[10px] text-[#7A7A7A]">
                  Showroom Prestige Casablanca
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase font-semibold text-[#7A7A7A] block">
                Articles
              </span>
              <span className="text-sm font-mono font-bold text-[#171717] dark:text-white">
                {quotation.items?.length || 0} référence(s)
              </span>
            </div>
          </div>

          {/* Articles breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs uppercase font-bold text-[#171717] dark:text-white flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>Sélection Mobilier ({quotation.items?.length || 0})</span>
              </h4>
              <span className="text-[10px] text-[#7A7A7A] font-mono">Page 2 A4</span>
            </div>

            <div className="divide-y divide-[#E8E5DE] dark:divide-zinc-800 border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] overflow-hidden bg-white dark:bg-[#111827] shadow-xs">
              {(!quotation.items || quotation.items.length === 0) ? (
                <div className="p-4 text-center text-xs text-[#7A7A7A]">
                  Aucun article configuré dans ce devis.
                </div>
              ) : (
                quotation.items.map((item, idx) => (
                  <div key={item.id || idx} className="p-3.5 flex items-center gap-3.5 hover:bg-[#FAF8F3]/60 dark:hover:bg-zinc-800/40 transition-colors">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-12 h-12 object-cover rounded-[8px] bg-[#FAF8F3] border border-[#E8E5DE] shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-[8px] bg-[#FAF8F3] border border-[#E8E5DE] flex items-center justify-center text-[10px] text-[#D99A00] shrink-0 font-bold">
                        DIV
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h5 className="text-xs font-bold text-[#171717] dark:text-white truncate">
                          {item.title}
                        </h5>
                        <span className="text-xs font-mono font-bold text-[#171717] dark:text-white shrink-0">
                          {formatMAD(Number(item.finalPriceTTC ?? item.totalHT) || 0)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-[#7A7A7A] font-mono mt-0.5">
                        <span className="text-[#D99A00] font-semibold">{item.reference}</span>
                        <span>•</span>
                        <span>Qté : {item.quantity} {item.unit || 'U'}</span>
                        <span>•</span>
                        <span>{formatMAD(Number(item.unitPriceTTC ?? item.unitPriceHT) || 0)} TTC/u</span>
                        {Number(item.discountPercent) > 0 && (
                          <>
                            <span>•</span>
                            <span>−{item.discountPercent}%</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-[#E8E5DE] dark:border-zinc-800 bg-[#FAF8F3] dark:bg-zinc-800/40 space-y-2.5">
          <button
            onClick={() => openQuotationPdfPreview(quotation)}
            className="w-full btn-gold-cta py-2.5 px-4 text-xs font-semibold rounded-[11px] flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Eye className="w-4 h-4" />
            <span>Aperçu PDF</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={async () => {
                try {
                  await downloadQuotationPdf(quotation);
                } catch {
                  showToast('Impossible de générer le devis. Veuillez réessayer.', 'error');
                }
              }}
              className="py-2 px-3 bg-white dark:bg-zinc-800 hover:bg-[#FAF8F3] border border-[#E8E5DE] dark:border-zinc-700 text-[#171717] dark:text-white text-[11px] font-semibold rounded-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Télécharger le PDF"
            >
              <Download className="w-3.5 h-3.5 text-[#D99A00]" />
              <span>PDF</span>
            </button>

            <button
              onClick={handleWhatsApp}
              disabled={waBusy}
              className="py-2 px-3 bg-[#25D366] hover:bg-[#1ebe57] text-white text-[11px] font-bold rounded-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              title="Envoyer le devis en PDF sur WhatsApp"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>{waBusy ? 'Préparation...' : 'Envoyer PDF'}</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="py-2 px-3 bg-white dark:bg-zinc-800 hover:bg-[#FAF8F3] border border-[#E8E5DE] dark:border-zinc-700 text-[#171717] dark:text-white text-[11px] font-semibold rounded-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Copier le lien public client"
            >
              <Copy className="w-3.5 h-3.5 text-[#D99A00]" />
              <span>{copiedLink ? 'Copié !' : 'Lien'}</span>
            </button>
          </div>

          {isDirectrice && (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onClose();
                  onEdit(quotation);
                }}
                className="py-2 px-3 bg-white dark:bg-zinc-800 hover:bg-[#FAF8F3] border border-[#E8E5DE] dark:border-zinc-700 text-[#171717] dark:text-white text-[11px] font-semibold rounded-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Modifier le devis"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#7A7A7A]" />
                <span>Modifier</span>
              </button>

              <button
                onClick={() => onDuplicate(quotation.id)}
                className="py-2 px-3 bg-white dark:bg-zinc-800 hover:bg-[#FAF8F3] border border-[#E8E5DE] dark:border-zinc-700 text-[#171717] dark:text-white text-[11px] font-semibold rounded-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Dupliquer ce devis"
              >
                <Copy className="w-3.5 h-3.5 text-[#7A7A7A]" />
                <span>Dupliquer</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
