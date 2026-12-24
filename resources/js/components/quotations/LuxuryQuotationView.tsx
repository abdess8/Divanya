import React from 'react';
import { Quotation, CompanySettings } from '../../types';
import { formatMAD, formatDateFR } from '../../lib/formatters';
import {
  calculateQuotationItem,
  calculateQuotationTotals,
  normalizeQuotationItem,
} from '../../lib/quotationTotals';
import { MerciSignature } from '../brand/MerciSignature';
import {
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  Check,
  Instagram,
  Facebook,
} from 'lucide-react';
import { WhatsAppIcon } from '../ui';
import { paginateQuotationItems } from '../../lib/quotationPagination';

interface LuxuryQuotationViewProps {
  quotation: Quotation;
  companySettings: CompanySettings;
}

export const LuxuryQuotationView: React.FC<LuxuryQuotationViewProps> = ({
  quotation,
  companySettings,
}) => {
  const customer = quotation.customer;
  const vatRate = quotation.vatRate ?? 0.2;

  // Company phone may be "05 22 98 67 97 / 05 22 99 42 47" — each number needs its own tel: link
  const companyPhones = (companySettings.phone || '05 22 98 67 97')
    .split(/\s*\/\s*/)
    .map(p => p.trim())
    .filter(Boolean);

  const normalizedItems = (quotation.items || []).map(item =>
    normalizeQuotationItem(item, vatRate)
  );

  // Prefer persisted totals from the quotation (authoritative); fall back to live calc for previews.
  const liveTotals = calculateQuotationTotals(normalizedItems, {
    deliveryFee: quotation.deliveryFee,
    deliveryIncluded: quotation.deliveryIncluded,
    vatRate,
    depositPercentage: quotation.depositPercentage,
  });
  const productsTotalTTC =
    Number(quotation.productsTotalTTC) > 0
      ? Number(quotation.productsTotalTTC)
      : liveTotals.productsTotalTTC;
  const vatAmount =
    quotation.vatAmount !== undefined && quotation.vatAmount !== null
      ? Number(quotation.vatAmount)
      : liveTotals.vatAmount;
  const deliveryFee = Number(quotation.deliveryFee) || 0;
  const deliveryIncluded = Boolean(quotation.deliveryIncluded);
  const deliveryDisplay = deliveryIncluded ? 0 : deliveryFee;
  const totalTTC =
    quotation.totalTTC !== undefined && quotation.totalTTC !== null
      ? Number(quotation.totalTTC)
      : liveTotals.totalTTC;

  // Legacy global discount: show only if present and still non-zero (old quotations).
  const legacyDiscountPercent = Number(quotation.discountPercent || 0);
  const legacyDiscountAmount = Number(quotation.discountAmount || 0);
  const showLegacyGlobalDiscount = legacyDiscountPercent > 0 || legacyDiscountAmount > 0;

  const itemCount = normalizedItems.length;
  const itemPages = paginateQuotationItems(normalizedItems, Boolean(companySettings.bankRib));
  const pageCount = itemPages.length + 1;

  // City check for delivery terms: Casablanca vs Hors Casablanca
  const customerCity = (customer?.city || '').trim().toLowerCase();
  const customerAddress = (customer?.address || '').trim().toLowerCase();
  const isCasablanca =
    customerCity.includes('casa') ||
    customerAddress.includes('casa') ||
    customerCity === '' ||
    customerCity === 'maroc';

  // Row sizing: airy for short quotations, compact for long ones (split over several pages)
  const getRowPaddingClass = () => {
    if (itemCount <= 2) return 'py-3';
    if (itemCount === 3) return 'py-2.5';
    if (itemCount === 4) return 'py-2';
    if (itemCount === 5) return 'py-1.5';
    return 'py-1';
  };

  const getImageSizeClass = () => {
    if (itemCount <= 2) return 'w-16 h-14';
    if (itemCount === 3) return 'w-14 h-12';
    if (itemCount === 4) return 'w-12 h-11';
    if (itemCount === 5) return 'w-11 h-10';
    return 'w-9 h-9';
  };

  // Helper to ensure the quotation number is black / dark gray (DEV-2026 is NOT gold)
  const renderQuotationNumber = (numStr?: string) => {
    if (!numStr) return null;
    return <span className="font-bold text-[#221E1B] tracking-wider tabular-nums">{numStr}</span>;
  };

  // Official presentation text
  const presentationParagraphs = [
    "DIVANYA est une enseigne spécialisée dans la vente d’ameublement, de décoration et de solutions d’aménagement intérieur, proposant une sélection de mobilier pensée pour répondre aux exigences des particuliers comme des professionnels.",
    "À travers 4 magasins, DIVANYA accompagne ses clients dans leurs projets en leur proposant des collections alliant élégance, confort, qualité et fonctionnalité.",
    "Notre équipe met son savoir-faire et son sens du conseil au service de chaque projet, de la sélection des pièces jusqu’à leur intégration harmonieuse dans les espaces.",
    "Notre engagement : proposer un mobilier de qualité, un accompagnement personnalisé et une expérience client à la hauteur de vos projets.",
    "DIVANYA — L’art d’aménager vos espaces avec élégance.",
  ];

  // Presentation image — always use the real showroom facade photo
  const showroomImg =
    companySettings.showroomImage &&
    !String(companySettings.showroomImage).includes('divanya-showroom-facade')
      ? companySettings.showroomImage
      : '/showroom-facade.jpg';

  return (
    <div
      id="quotation-luxury-container"
      className="flex flex-col items-center gap-8 py-4 print:py-0 print:gap-0 select-text bg-[#F2EDE4]/60 print:bg-white text-[#2A2521]"
      style={{ fontFamily: "'Lato', sans-serif" }}
    >
      {/* =========================================================================
          PAGE 1 (DIVANYA LUXURY): LOGO + PROPOSITION DE PRIX + PRÉSENTATION
          Style: Warm ivory (#FAF6EE), subtle champagne & gold hairlines,
          pure Lato typography, right-aligned quotation details, no footer.
          ========================================================================= */}
      <div
        id="quotation-page-1"
        className="print-page w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] bg-[#FAF6EE] text-[#2A2521] shadow-2xl flex flex-col justify-between overflow-hidden relative box-border border border-[#E5DCB8]/80 print:border-none print:shadow-none"
        style={{ width: '210mm', height: '297mm', fontFamily: "'Lato', sans-serif" }}
      >
        {/* Top Architectural Gold Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#FAF6EE] via-[#C9A44A]/80 to-[#FAF6EE]" />

        {/* Header Section: Logo on Left | Proposition de Prix on Right — top-aligned */}
        <div className="px-14 pt-10 pb-7 flex items-start justify-between border-b border-[#E8DFC8]/60 relative">
          {/* 1. LOGO: Exact unedited DIVANYA logo matching Image 2 attached */}
          <div className="flex flex-col items-start select-none pt-0.5">
            <img
              src="/divanya-logo-transparent.png"
              alt="GROUPE DIVANYA LUXURY"
              className="h-14 w-auto object-contain object-left block"
              style={{ maxWidth: '240px' }}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = '/divanya-logo.png';
              }}
            />
          </div>

          {/* 2. QUOTATION INFORMATION: Right-aligned, unified label color, DEV-2026 in black */}
          <div className="text-right flex flex-col items-end">
            <h1 className="font-['Lato',sans-serif] text-[24px] font-bold uppercase tracking-[0.24em] text-[#221E1B] leading-none mb-3.5">
              PROPOSITION DE PRIX
            </h1>

            {/* Three perfectly right-aligned information lines with unified label color */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-end gap-3 text-right">
                <span className="text-[10px] font-semibold tracking-wider text-[#8C7A5D] uppercase">
                  DATE D'ÉMISSION
                </span>
                <span className="text-[#221E1B] font-semibold text-xs min-w-[95px] text-right tabular-nums">
                  {quotation.date ? formatDateFR(quotation.date) : formatDateFR(quotation.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-end gap-3 text-right">
                <span className="text-[10px] font-semibold tracking-wider text-[#8C7A5D] uppercase">
                  DURÉE DE VALIDITÉ DE L'OFFRE
                </span>
                <span className="text-[#221E1B] font-semibold text-xs min-w-[95px] text-right tabular-nums">
                  {quotation.validityDays || companySettings.quotationValidity || 30} jours
                </span>
              </div>
              <div className="flex items-center justify-end gap-3 text-right">
                <span className="text-[10px] font-semibold tracking-wider text-[#8C7A5D] uppercase">
                  NUMÉRO DE DEVIS
                </span>
                <span className="text-xs min-w-[95px] text-right">
                  {renderQuotationNumber(quotation.quotationNumber)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Editorial Body: Generous Breathing Space, Open Luxury Composition */}
        <div className="px-14 py-8 flex-1 flex flex-col justify-center">
          {/* Architectural Fine Line Separator */}
          <div className="flex items-center justify-between gap-4 mb-7 opacity-75">
            <div className="flex items-center gap-2">
              <span className="text-[9px] tracking-[0.24em] text-[#8C7A5D] uppercase font-semibold">
                ÉDITION LUXE & AMÉNAGEMENT
              </span>
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-[#E8DFC8] via-[#C9A44A]/50 to-[#E8DFC8]" />
            <span className="text-[#C9A44A] text-xs">✦</span>
          </div>

          {/* Presentation Title */}
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="h-px w-6 bg-[#C9A44A]" />
              <span className="text-[9px] tracking-[0.22em] text-[#8C7A5D] uppercase font-semibold">
                Présentation
              </span>
            </div>
            <h2 className="font-['Lato',sans-serif] text-xl font-bold uppercase tracking-[0.22em] text-[#221E1B] leading-tight">
              L'ART D'AMÉNAGER VOS ESPACES
            </h2>
            <div className="h-0.5 w-16 bg-gradient-to-r from-[#C9A44A] to-transparent mt-3" />
          </div>

          {/* Presentation Section: Left Paragraphs + Right Aligned Image (Matched Size) */}
          <div className="grid grid-cols-12 gap-8 items-stretch">
            {/* LEFT: Presentation Text (7 columns) */}
            <div className="col-span-7 flex flex-col justify-between text-[12px] text-[#4A453E] space-y-2.5 leading-[1.7] text-justify font-normal pr-1">
              {presentationParagraphs.map((para, i) => (
                <p
                  key={i}
                  className={
                    i === presentationParagraphs.length - 1
                      ? 'font-medium text-[#8C7A5D] italic pt-1.5 text-[12.5px] tracking-wide border-t border-[#E8DFC8]/60'
                      : ''
                  }
                >
                  {para}
                </p>
              ))}
            </div>

            {/* RIGHT: Image Frame sized and aligned with the paragraph block (5 columns) */}
            <div className="col-span-5 flex flex-col justify-between h-full">
              {/* Architectural Passe-Partout Matting Frame */}
              <div className="relative p-2.5 bg-gradient-to-b from-[#FBF9F4] to-[#F5EFE4] border border-[#E2D4B6] rounded-[4px] shadow-sm w-full flex-1 flex flex-col min-h-0">
                {/* Image Container: Perfectly filling the frame, matching paragraph height */}
                <div className="overflow-hidden border border-[#E8DFC8]/80 bg-[#FAF8F3] flex-1 w-full relative min-h-0 rounded-[2px]">
                  <img
                    src={showroomImg}
                    alt="COLLECTION PRESTIGE"
                    className="w-full h-full object-cover object-center block"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = '/showroom-facade.jpg';
                    }}
                  />
                </div>
              </div>

              {/* Collection Label: COLLECTION PRESTIGE with generous letter-spacing */}
              <div className="w-full flex items-center justify-center gap-3 pt-3 shrink-0">
                <span className="h-px w-6 bg-[#C9A44A]/50" />
                <span className="text-[9px] font-semibold tracking-[0.55em] text-[#8C7A5D] uppercase">
                  COLLECTION PRESTIGE
                </span>
                <span className="h-px w-6 bg-[#C9A44A]/50" />
              </div>
            </div>
          </div>
        </div>

        {/* 3. PAGE NUMBER: ONLY 1 / 2 at the bottom, no footer, no legal or company info */}
        <div className="px-14 py-6 flex flex-col items-center gap-2">
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-[#C9A44A]/60 to-transparent" />
          <span className="font-semibold text-xs tracking-[0.3em] text-[#8C7A5D]">
            1 / {pageCount}
          </span>
        </div>
      </div>

      {/* =========================================================================
          PAGE 2 (DIVANYA LUXURY): EN-TÊTE + CLIENT & DIVANYA + TABLEAU PRODUITS
          + CONDITIONS + TOTAUX + MERCI + FOOTER LÉGAL + PAGE 2 / 2
          ========================================================================= */}
      {itemPages.map((pageItems, pageIndex) => {
        const isLastPage = pageIndex === itemPages.length - 1;
        return (
      <div
        key={pageIndex}
        id={`quotation-page-${pageIndex + 2}`}
        className="print-page w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] bg-[#FAF8F2] text-[#2A2521] shadow-2xl flex flex-col justify-between overflow-hidden relative box-border border border-[#E5DCB8]/80 print:border-none print:shadow-none"
        style={{ width: '210mm', height: '297mm', fontFamily: "'Lato', sans-serif" }}
      >
        {/* Top Architectural Gold Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#FAF8F2] via-[#C9A44A]/80 to-[#FAF8F2]" />

        {/* Page 2 Header: Logo + devis meta (no repeated PROPOSITION DE PRIX) */}
        <div className="px-8 pt-3.5 pb-2.5 flex items-center justify-between border-b border-[#E8DFC8]/70 bg-gradient-to-b from-[#FDFCFA] to-[#FAF8F2]">
          <div className="flex items-center">
            <img
              src="/divanya-logo-transparent.png"
              alt="DIVANYA"
              className="h-8 w-auto object-contain block"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = '/divanya-logo.png';
              }}
            />
          </div>

          <div className="flex items-center gap-5 text-right text-[10.5px]">
            <div>
              <span className="text-[8.5px] tracking-wider text-[#8C7A5D] font-semibold uppercase block">
                Date d’émission
              </span>
              <span className="font-semibold text-[#2A2521] tabular-nums">
                {quotation.date ? formatDateFR(quotation.date) : formatDateFR(quotation.createdAt)}
              </span>
            </div>
            <div className="h-5 w-px bg-[#E8DFC8]" />
            <div>
              <span className="text-[8.5px] tracking-wider text-[#8C7A5D] font-semibold uppercase block">
                Durée de validité de l’offre
              </span>
              <span className="font-semibold text-[#2A2521] tabular-nums">
                {quotation.validityDays || companySettings.quotationValidity || 30} jours
              </span>
            </div>
            <div className="h-5 w-px bg-[#E8DFC8]" />
            <div>
              <span className="text-[8.5px] tracking-wider text-[#8C7A5D] font-semibold uppercase block">
                Numéro de Devis
              </span>
              <span>{renderQuotationNumber(quotation.quotationNumber)}</span>
            </div>
          </div>
        </div>

        {/* Page 2 Main Content Container */}
        <div className="px-8 pt-2 pb-1 flex-1 flex flex-col justify-start overflow-hidden">
          {/* INFORMATIONS CLIENT: full-width, two optimized lines (first articles page only) */}
          {pageIndex === 0 && (
          <div className="bg-gradient-to-r from-[#FDFCFA] via-[#FAF7F1] to-[#FDFCFA] border border-[#E8DFC8] rounded-[8px] px-5 py-3 w-full text-[10px] text-[#4A453E] shadow-2xs mb-[5px]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <User className="w-3.5 h-3.5 text-[#8C7A5D]" />
                <span className="text-[9px] uppercase tracking-[0.16em] font-bold text-[#8C7A5D]">Client</span>
              </div>
              <span className="font-bold text-[12.5px] text-[#2A2521] tracking-wide truncate">
                {customer?.companyName || customer?.contactName || 'Client Particulier'}
              </span>
              {customer?.companyName && customer?.contactName && (
                <span className="text-[#7C7267] text-[10.5px] truncate">— {customer.contactName}</span>
              )}
            </div>

            <div className="mt-2 pt-2 border-t border-[#E8DFC8]/80 grid grid-cols-3 gap-4">
              <div className="flex items-center gap-1.5 min-w-0 text-[#2A2521] font-semibold">
                <Phone className="w-3 h-3 text-[#C9A44A] shrink-0" />
                <span className="tabular-nums truncate">{customer?.phone || '—'}</span>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 text-[#4A453E]">
                <Mail className="w-3 h-3 text-[#C9A44A] shrink-0" />
                <span className="truncate">{customer?.email || '—'}</span>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 text-[#4A453E]">
                <MapPin className="w-3 h-3 text-[#C9A44A] shrink-0" />
                <span className="truncate">
                  {[customer?.address, customer?.city].filter(Boolean).join(', ') || 'Casablanca, Maroc'}
                </span>
              </div>
            </div>
          </div>
          )}

          {/* PRODUCT TABLE: Exactly 5 pixels below the Client banner */}
          {pageItems.length > 0 && (
          <div className="overflow-hidden rounded-[10px] border border-[#E8DFC8] bg-white shadow-2xs">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#F5EFEB] via-[#EFE7D8] to-[#F5EFEB] text-[#8C7A5D] text-[9px] font-bold tracking-[0.14em] uppercase border-b border-[#E8DFC8]">
                  <th className="py-2 px-2 text-center w-[60px]">APERÇU</th>
                  <th className="py-2 px-3 text-left">DÉSIGNATION</th>
                  <th className="py-2 px-2 text-center w-[45px]">QTÉ</th>
                  <th className="py-2 px-2 text-right w-[110px]">PRIX UNITAIRE TTC</th>
                  <th className="py-2 px-2 text-center w-[70px]">REMISE %</th>
                  <th className="py-2 px-3 text-right w-[115px]">PRIX FINAL TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0] text-xs">
                {pageItems.map((item, idx) => {
                  const calc = calculateQuotationItem(item, vatRate);
                  const hasDiscount = calc.discountPercent > 0;

                  return (
                    <tr key={item.id || idx} className="hover:bg-[#FCFAF6] transition-colors">
                      {/* APERÇU */}
                      <td className={`${getRowPaddingClass()} px-2 align-middle text-center`}>
                        <div className={`${getImageSizeClass()} bg-[#FAF8F3] rounded-[6px] overflow-hidden border border-[#E8DFC8] mx-auto flex items-center justify-center shadow-2xs`}>
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="text-[8.5px] font-semibold text-[#C9A44A]">DIV</span>
                          )}
                        </div>
                      </td>

                      {/* DÉSIGNATION */}
                      <td className={`${getRowPaddingClass()} px-3 align-middle`}>
                        <div className="flex flex-col">
                          <p className="font-bold text-[11px] text-[#2A2521] uppercase tracking-wide leading-snug">
                            {item.title}
                          </p>
                          {item.dimensions && (
                            <p className="text-[9.5px] text-[#8C7A5D] font-medium mt-0.5">
                              Dimensions : <span className="font-semibold text-[#4A453E]">{item.dimensions}</span>
                            </p>
                          )}
                          {item.description && (
                            <p className="text-[9.5px] text-[#7C7267] line-clamp-1 leading-tight mt-0.5">
                              {item.description}
                            </p>
                          )}
                          {item.reference && (
                            <span className="text-[8.5px] text-[#8C7A5D] tabular-nums">
                              Réf : {item.reference}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* QTÉ */}
                      <td className={`${getRowPaddingClass()} px-2 text-center align-middle font-bold text-[#2A2521] text-[11px] tabular-nums`}>
                        {calc.quantity}
                      </td>

                      {/* PRIX UNITAIRE TTC */}
                      <td className={`${getRowPaddingClass()} px-2 text-right align-middle text-[11px] whitespace-nowrap tabular-nums font-medium text-[#4A453E]`}>
                        {formatMAD(calc.unitPriceTTC)}
                      </td>

                      {/* REMISE % */}
                      <td className={`${getRowPaddingClass()} px-2 text-center align-middle font-semibold text-[11px] tabular-nums ${hasDiscount ? 'text-emerald-700' : 'text-[#9E988E]'}`}>
                        {hasDiscount ? `${calc.discountPercent} %` : '—'}
                      </td>

                      {/* PRIX FINAL TTC */}
                      <td className={`${getRowPaddingClass()} px-3 text-right align-middle font-bold text-[#8C7A5D] text-[11.5px] whitespace-nowrap tabular-nums`}>
                        {formatMAD(calc.finalPriceTTC)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}

          {/* Section: Conditions Générales & Règlement (Left) + Price Summary (Right) — last page only */}
          {isLastPage && (
          <div className="grid grid-cols-12 gap-3.5 items-start mt-auto pt-1">
            {/* Left Column: Conditions Générales + Conditions de Règlement + Merci */}
            <div className="col-span-7 space-y-2">
              {/* CONDITIONS GÉNÉRALES D'ACHAT (CADRE LÉGAL removed, fabrication removed) */}
              <div className="bg-gradient-to-br from-[#FAF8F2] to-[#F4EEE2] border border-[#E8DFC8] rounded-[10px] p-2.5 space-y-1.5 shadow-2xs">
                <div className="pb-1 border-b border-[#E8DFC8]/70">
                  <span className="font-['Lato',sans-serif] text-[10.5px] font-bold text-[#2A2521] uppercase tracking-[0.16em]">
                    CONDITIONS GÉNÉRALES D’ACHAT
                  </span>
                </div>

                <p className="text-[9.5px] text-[#4A453E] leading-relaxed">
                  Validité de l'offre : 30 jours à compter de la date d'émission. Délais de livraison convenus selon disponibilité. Les commandes ne peuvent faire l'objet d'annulation après validation du devis.
                </p>

                {/* NOS ENGAGEMENTS */}
                <div className="pt-1 border-t border-[#E8DFC8]/60">
                  <span className="text-[8.5px] font-bold text-[#8C7A5D] tracking-wider uppercase block mb-1">
                    NOS ENGAGEMENTS
                  </span>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] text-[#4A453E]">
                    <span className="flex items-center gap-1 text-[#2A2521]">
                      <Check className="w-2.5 h-2.5 text-[#8C7A5D] shrink-0" />
                      Sélection mobilier & déco
                    </span>
                    <span className="flex items-center gap-1 text-[#2A2521]">
                      <Check className="w-2.5 h-2.5 text-[#8C7A5D] shrink-0" />
                      Projets résidentiels & pros
                    </span>
                    <span className="flex items-center gap-1 text-[#2A2521]">
                      <Check className="w-2.5 h-2.5 text-[#8C7A5D] shrink-0" />
                      Conseil personnalisé
                    </span>
                    <span className="flex items-center gap-1 text-[#2A2521]">
                      <Check className="w-2.5 h-2.5 text-[#8C7A5D] shrink-0" />
                      Suivi jusqu'à livraison
                    </span>
                  </div>
                </div>
              </div>

              {/* CONDITIONS DE RÈGLEMENT: Acompte 50%, Solde avant la livraison, Délais de livraison : Selon disponibilité */}
              <div className="bg-white/90 border border-[#E8DFC8] rounded-[10px] p-2 text-[9.5px] text-[#3D3831] space-y-0.5">
                <div className="font-['Lato',sans-serif] text-[10px] font-bold text-[#8C7A5D] uppercase tracking-[0.14em] pb-0.5 border-b border-[#E8DFC8]/50">
                  CONDITIONS DE RÈGLEMENT
                </div>
                <ul className="space-y-0.5 text-[#4A453E] pt-0.5">
                  <li className="flex items-center gap-1.5">
                    <span className="text-[#C9A44A]">✦</span>
                    <span><strong>Acompte à la commande : 50%</strong></span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="text-[#C9A44A]">✦</span>
                    <span><strong>Solde avant la livraison.</strong></span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="text-[#C9A44A]">✦</span>
                    <span><strong>Délais de livraison : Selon disponibilité</strong></span>
                  </li>
                  {companySettings.bankRib && (
                    <li className="flex items-start gap-1.5 pt-0.5">
                      <span className="text-[#C9A44A]">✦</span>
                      <span>
                        <strong>Virement bancaire{companySettings.bankName ? ` — ${companySettings.bankName}` : ''}</strong>
                        <span className="block tabular-nums">RIB : {companySettings.bankRib}</span>
                        {(companySettings.bankIban || companySettings.bankSwift) && (
                          <span className="block tabular-nums text-[8.5px]">
                            {companySettings.bankIban ? `IBAN : ${companySettings.bankIban}` : ''}
                            {companySettings.bankIban && companySettings.bankSwift ? ' · ' : ''}
                            {companySettings.bankSwift ? `SWIFT : ${companySettings.bankSwift}` : ''}
                          </span>
                        )}
                      </span>
                    </li>
                  )}
                </ul>
              </div>

              {/* Merci de votre confiance signature on Page 2 */}
              <div className="pt-0.5">
                <MerciSignature size="sm" subtitle="de votre confiance." align="left" />
              </div>
            </div>

            {/* Right Column: PRICE SUMMARY (RÉCAPITULATIF DE L'OFFRE, SOUS-TOTAL, FRAIS DE LIVRAISON, TOTAL TTC) */}
            <div className="col-span-5 bg-gradient-to-br from-[#FAF8F2] to-[#F4EEE2] border border-[#E8DFC8] rounded-[12px] p-3 space-y-2 shadow-2xs">
              <div className="pb-1 border-b border-[#E8DFC8]/70">
                <span className="font-['Lato',sans-serif] text-xs font-bold uppercase tracking-[0.2em] text-[#2A2521] block">
                  RÉCAPITULATIF DE L'OFFRE
                </span>
                <span className="text-[8.5px] text-[#7C7267]">Prix nets en dirhams marocains (MAD)</span>
              </div>

              {/* SOUS-TOTAL PRODUITS TTC */}
              <div className="flex justify-between items-baseline text-xs font-medium text-[#7C7267]">
                <span className="text-[9px] uppercase font-bold text-[#5C554C] tracking-wider">
                  TOTAL PRODUITS TTC
                </span>
                <span className="font-bold text-[#2A2521] text-xs tabular-nums">
                  {formatMAD(productsTotalTTC)}
                </span>
              </div>

              {showLegacyGlobalDiscount && (
                <div className="flex justify-between items-baseline text-xs font-medium text-amber-800">
                  <span className="text-[9px] uppercase font-bold tracking-wider">
                    REMISE ({legacyDiscountPercent}%)
                  </span>
                  <span className="font-bold text-xs tabular-nums">
                    −{formatMAD(legacyDiscountAmount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-baseline text-xs font-medium text-[#7C7267]">
                <span className="text-[9px] uppercase font-bold text-[#5C554C] tracking-wider">
                  Dont TVA Incluse ({(vatRate * 100).toFixed(0)}%)
                </span>
                <span className="font-bold text-[#2A2521] text-xs tabular-nums">
                  {formatMAD(vatAmount)}
                </span>
              </div>

              {/* FRAIS DE LIVRAISON */}
              <div className="space-y-1 bg-white/70 p-2 rounded-[8px] border border-[#E8DFC8]/60">
                <div className="flex justify-between items-baseline text-xs font-medium text-[#7C7267]">
                  <span className="text-[9px] uppercase font-bold text-[#5C554C] tracking-wider">
                    FRAIS DE LIVRAISON
                  </span>
                  <span className={`font-bold text-xs tabular-nums ${deliveryIncluded || deliveryDisplay === 0 ? 'text-emerald-700' : 'text-[#8C7A5D]'}`}>
                    {deliveryIncluded || deliveryDisplay === 0 ? 'Inclus' : formatMAD(deliveryDisplay)}
                  </span>
                </div>
                <p className="text-[8px] text-[#8C7A5D] italic">
                  * Livraison hors Casablanca est payante
                </p>
              </div>

              <div className="border-t border-[#E8DFC8] my-0.5" />

              {/* TOTAL TTC: Prominently displayed */}
              <div className="bg-gradient-to-r from-[#F8F3E9] via-[#F4EBD7] to-[#EFE4D0] border border-[#D5C29A] p-2.5 rounded-[10px] flex flex-col gap-0.5 shadow-2xs">
                <div className="flex items-baseline justify-between">
                  <span className="font-['Lato',sans-serif] text-sm font-bold uppercase tracking-[0.2em] text-[#2A2521]">
                    TOTAL TTC
                  </span>
                  <span className="text-[8px] text-[#7C7267] uppercase font-semibold">Net à régler</span>
                </div>
                <div className="text-right font-bold tracking-tight text-[#8C7A5D] text-2xl tabular-nums">
                  {formatMAD(totalTTC)}
                </div>
              </div>
            </div>
          </div>
          )}
        </div>

        {/* FOOTER — ARTICLES PAGES ONLY: Clean, compact and elegant company footer with small icons + clickable links */}
        <div className="px-8 py-2 bg-[#F6F2EA] border-t border-[#E8DFC8] text-[9px] text-[#6B645A] shrink-0 space-y-1">
          {/* Row 1: Company Identity, 4 Espaces Boutiques, ICE, and Page Number */}
          <div className="flex flex-wrap items-center justify-between gap-y-0.5">
            <div className="flex items-center gap-2 font-medium">
              <strong className="text-[#2A2521] font-bold">
                GROUPE DIVANYA LUXURY
              </strong>
              <span>·</span>
              <span className="text-[#8C7A5D] font-semibold">4 ESPACES BOUTIQUES</span>
              <span>·</span>
              <span>ICE : <strong className="text-[#2A2521] tabular-nums">{companySettings.ice || '002847192000045'}</strong></span>
            </div>

            <div className="font-semibold text-xs text-[#8C7A5D] tracking-widest tabular-nums">
              PAGE {String(pageIndex + 2).padStart(2, '0')} — {String(pageCount).padStart(2, '0')}
            </div>
          </div>

          {/* Row 2: Address and Clickable links with small icons */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1 border-t border-[#E8DFC8]/60 text-[8.5px]">
            {/* Showroom location / Google Maps */}
            <a
              href={companySettings.googleMapsUrl || "https://maps.google.com/?q=19+Rue+Mohamed+Abdou+Palmiers+Casablanca"}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-[#4A453E] hover:text-[#8C7A5D] transition-colors underline decoration-dotted"
              title="Localisation showroom sur Google Maps"
            >
              <MapPin className="w-2.5 h-2.5 text-[#C9A44A] shrink-0" />
              <span>17-19-21-23, Rue Mohamed Abdou (Palmiers), Casablanca</span>
            </a>

            <div className="flex items-center gap-2.5">
              {/* Email + icon */}
              <a
                href={`mailto:${companySettings.email || 'info@divanya.ma'}`}
                className="flex items-center gap-1 text-[#4A453E] hover:text-[#8C7A5D] transition-colors"
                title="Envoyer un email"
              >
                <Mail className="w-2.5 h-2.5 text-[#C9A44A] shrink-0" />
                <span>{companySettings.email || 'info@divanya.ma'}</span>
              </a>

              <span className="text-[#C9A44A]">✦</span>

              {/* Téléphone + icon — one tel: link per number when several are stored with "/" */}
              <div className="flex items-center gap-1">
                <Phone className="w-2.5 h-2.5 text-[#C9A44A] shrink-0" />
                {companyPhones.map((phone, index) => (
                  <React.Fragment key={phone}>
                    {index > 0 && <span className="text-[#C9A44A] text-[8px] mx-0.5">/</span>}
                    <a
                      href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
                      className="tabular-nums text-[#4A453E] hover:text-[#8C7A5D] transition-colors"
                      title={`Appeler ${phone}`}
                    >
                      {phone}
                    </a>
                  </React.Fragment>
                ))}
              </div>

              <span className="text-[#C9A44A]">✦</span>

              {/* WhatsApp + icon */}
              <div className="flex items-center gap-1.5">
                <a
                  href={`https://wa.me/${(companySettings.whatsappNumber || '0661153279').replace(/[^0-9]/g, '').replace(/^0/, '212')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-[#4A453E] hover:text-emerald-700 transition-colors font-medium"
                  title="WhatsApp 1 : 06 61 15 32 79"
                >
                  <WhatsAppIcon className="w-2.5 h-2.5 text-[#25D366] shrink-0" />
                  <span className="tabular-nums">{companySettings.whatsappNumber || '0661153279'}</span>
                </a>

                {companySettings.whatsappNumber2 && (
                  <>
                    <span className="text-[#C9A44A] text-[8px]">/</span>
                    <a
                      href={`https://wa.me/${companySettings.whatsappNumber2.replace(/[^0-9]/g, '').replace(/^0/, '212')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[#4A453E] hover:text-emerald-700 transition-colors font-medium"
                      title="WhatsApp 2 : 06 61 08 53 09"
                    >
                      <span className="tabular-nums">{companySettings.whatsappNumber2}</span>
                    </a>
                  </>
                )}
              </div>

              <span className="text-[#C9A44A]">✦</span>

              {/* Instagram + icon */}
              <a
                href={companySettings.instagramUrl || "https://instagram.com/divanyaluxury"}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[#4A453E] hover:text-[#8C7A5D] transition-colors font-semibold"
                title="Instagram Divanya Luxury"
              >
                <Instagram className="w-2.5 h-2.5 text-[#E4405F] shrink-0" />
                <span>Instagram</span>
              </a>
            </div>
          </div>
        </div>
      </div>
        );
      })}
    </div>
  );
};

export default LuxuryQuotationView;
