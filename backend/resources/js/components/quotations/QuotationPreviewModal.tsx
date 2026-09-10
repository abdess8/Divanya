import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Quotation3PageDocument } from './Quotation3PageDocument';
import {
  ArrowLeft,
  Printer,
  Download,
  Share2,
  Edit3,
  Check,
  Copy,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  Layers,
} from 'lucide-react';

export const QuotationPreviewModal: React.FC = () => {
  const {
    activeQuotationForPreview,
    closePreview,
    openBuilder,
    togglePublicLink,
    showToast,
  } = useApp();

  const [zoom, setZoom] = useState<number>(0.9);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);

  if (!activeQuotationForPreview) return null;

  const { hasAnyPermission } = usePermissions();
  const isDirectrice = hasAnyPermission(['quotations.update', 'quotations.update_assigned', 'quotations.public_link']);
  const shareUrl = `${window.location.origin}${window.location.pathname}#/quote/public/${activeQuotationForPreview.publicToken}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    // Standard professional browser print-to-PDF flow
    window.print();
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showToast('Lien public copié dans le presse-papier !');
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      showToast('Lien généré : ' + shareUrl);
    }
  };

  const scrollToPage = (pageId: string) => {
    const el = document.getElementById(pageId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2E2A25]/85 backdrop-blur-md flex flex-col overflow-hidden">
      {/* Top action toolbar (Hidden in Print) */}
      <div className="no-print h-16 bg-[#FFFFFF] border-b border-[#E9DFCE] px-6 flex items-center justify-between shrink-0 shadow-sm">
        {/* Left: Back and Quote Title */}
        <div className="flex items-center gap-4">
          <button
            onClick={closePreview}
            className="flex items-center gap-1.5 py-2 px-3 rounded-[11px] text-xs font-semibold uppercase tracking-wider text-[#4A453E] hover:text-[#2E2A25] hover:bg-[#FAF8F1] transition-colors cursor-pointer border border-[#E9DFCE]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>

          <div className="h-5 w-px bg-[#E9DFCE] hidden sm:block" />

          <div>
            <span className="text-sm font-semibold text-[#2E2A25] tracking-wide flex items-center gap-2">
              <span className="font-mono font-bold text-[#C9A44A]">{activeQuotationForPreview.quotationNumber}</span>
              <span className="text-[10px] font-mono tracking-wider text-[#8B8172] bg-[#FAF8F1] px-2 py-0.5 rounded-[6px] border border-[#E9DFCE]">
                A4 Prestige • 2 Pages
              </span>
            </span>
            <p className="text-xs text-[#8B8172] font-medium truncate max-w-xs sm:max-w-md">
              {activeQuotationForPreview.customer.companyName} • {activeQuotationForPreview.projectTitle}
            </p>
          </div>
        </div>

        {/* Center: Page Jump Navigation & Zoom */}
        <div className="flex items-center gap-3">
          {/* Page Jump Navigation & Zoom */}
          <div className="hidden lg:flex items-center gap-1.5 bg-[#FAF8F1] p-1 border border-[#E9DFCE] rounded-[11px]">
            <span className="text-[10px] uppercase tracking-wider text-[#8B8172] px-2 flex items-center gap-1 font-bold">
              <Layers className="w-3.5 h-3.5 text-[#C9A44A]" />
              Pages
            </span>
            <button
              onClick={() => scrollToPage('quotation-page-1')}
              className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#4A453E] hover:text-[#2E2A25] hover:bg-[#FFFFFF] rounded-[8px] cursor-pointer transition-colors"
            >
              1. En-tête & Présentation
            </button>
            <button
              onClick={() => scrollToPage('quotation-page-2')}
              className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#4A453E] hover:text-[#2E2A25] hover:bg-[#FFFFFF] rounded-[8px] cursor-pointer transition-colors"
            >
              2. Produits & Règlement
            </button>

            <div className="h-4 w-px bg-[#E9DFCE] mx-1" />

            <button
              onClick={() => setZoom(prev => Math.max(0.6, prev - 0.1))}
              className="p-1 text-[#8B8172] hover:text-[#2E2A25] cursor-pointer"
              title="Zoom arrière"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] text-[#4A453E] font-mono w-9 text-center font-semibold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom(prev => Math.min(1.2, prev + 0.1))}
              className="p-1 text-[#8B8172] hover:text-[#2E2A25] cursor-pointer"
              title="Zoom avant"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5">
          {/* Edit (Directrice only) */}
          {isDirectrice && (
            <button
              onClick={() => {
                closePreview();
                openBuilder(activeQuotationForPreview);
              }}
              className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#C9A44A]" />
              <span className="hidden sm:inline">Modifier</span>
            </button>
          )}

          {/* Share */}
          <button
            onClick={() => setShowShareModal(true)}
            className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#C9A44A]" />
            <span className="hidden sm:inline">Partager</span>
          </button>

          {/* Print */}
          <button
            onClick={handlePrint}
            className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#C9A44A]" />
            <span className="hidden sm:inline">Imprimer</span>
          </button>

          {/* Download PDF */}
          <button
            onClick={handleDownloadPDF}
            className="btn-gold-cta py-2 px-4 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Télécharger PDF</span>
          </button>
        </div>
      </div>

      {/* Main Preview Canvas Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-[#2E2A25]/20 select-none">
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 0.15s ease-out',
          }}
        >
          <Quotation3PageDocument
            quotation={activeQuotationForPreview}
            companySettings={companySettings}
            visualMode="luxury"
          />
        </div>
      </div>

      {/* Share Modal Dialog */}
      {showShareModal && (
        <div className="fixed inset-0 z-60 bg-[#2E2A25]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E9DFCE] rounded-[16px] p-6 max-w-lg w-full shadow-2xl relative space-y-4">
            <h3 className="text-sm font-semibold text-[#2E2A25] tracking-wide uppercase flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#C9A44A]" />
              <span>Partager le Devis Client</span>
            </h3>
            <p className="text-xs text-[#8B8172] font-normal leading-relaxed">
              Ce lien sécurisé permet à votre client de consulter l'intégralité du devis officiel 2 pages en ligne, de le télécharger en PDF ou de l'imprimer sans nécessiter de mot de passe.
            </p>

            <div className="bg-[#FAF8F1] p-3 rounded-[11px] border border-[#E9DFCE] flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="bg-transparent text-xs text-[#2E2A25] font-mono flex-1 outline-none"
              />
              <button
                onClick={handleCopyShareLink}
                className="btn-gold-cta py-1.5 px-3 font-bold uppercase text-xs tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copié' : 'Copier'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs pt-3 border-t border-[#E9DFCE]">
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#C9A44A] hover:underline flex items-center gap-1 font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Tester la vue client dans un nouvel onglet</span>
              </a>

              <button
                onClick={() => setShowShareModal(false)}
                className="py-1.5 px-4 border border-[#E9DFCE] text-[#4A453E] uppercase tracking-wider text-xs font-semibold rounded-[11px] hover:bg-[#FAF8F1] cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
