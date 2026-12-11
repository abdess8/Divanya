import React from 'react';
import { Quotation, CompanySettings } from '../../types';
import { formatMAD, formatDateFR } from '../../lib/formatters';
import {
  calculateQuotationItem,
  calculateQuotationTotals,
  normalizeQuotationItem,
} from '../../lib/quotationTotals';
import {
  Building,
  User,
  CreditCard,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface StandardQuotationViewProps {
  quotation: Quotation;
  companySettings: CompanySettings;
}

export const StandardQuotationView: React.FC<StandardQuotationViewProps> = ({
  quotation,
  companySettings,
}) => {
  const customer = quotation.customer;
  const vatRate = quotation.vatRate ?? 0.2;
  const normalizedItems = (quotation.items || []).map(item =>
    normalizeQuotationItem(item, vatRate)
  );
  const liveTotals = calculateQuotationTotals(normalizedItems, {
    deliveryFee: quotation.deliveryFee,
    deliveryIncluded: quotation.deliveryIncluded,
    vatRate,
  });
  const productsTotalTTC =
    Number(quotation.productsTotalTTC) > 0
      ? Number(quotation.productsTotalTTC)
      : liveTotals.productsTotalTTC;
  const deliveryFee = Number(quotation.deliveryFee) || 0;
  const isDeliveryIncluded = Boolean(quotation.deliveryIncluded);
  const deliveryDisplay = isDeliveryIncluded ? 0 : deliveryFee;
  const depositPercent = quotation.depositPercentage || 50;
  const itemCount = normalizedItems.length;
  const vatAmount = Number(quotation.vatAmount ?? liveTotals.vatAmount);
  const totalTTC = Number(quotation.totalTTC ?? liveTotals.totalTTC);
  const showLegacyGlobalDiscount =
    Number(quotation.discountPercent || 0) > 0 || Number(quotation.discountAmount || 0) > 0;

  // Row sizing for Page 2
  const getRowPaddingClass = () => {
    if (itemCount <= 2) return 'py-3.5';
    if (itemCount === 3) return 'py-2.5';
    if (itemCount === 4) return 'py-2';
    if (itemCount === 5) return 'py-1.5';
    return 'py-1';
  };

  const getImageSizeClass = () => {
    if (itemCount <= 2) return 'w-18 h-16';
    if (itemCount === 3) return 'w-16 h-14';
    if (itemCount === 4) return 'w-14 h-12';
    if (itemCount === 5) return 'w-12 h-11';
    return 'w-10 h-10';
  };

  const defaultPresentationText =
    "DIVANYA est une enseigne spécialisée dans la vente d’ameublement, de décoration et de solutions d’aménagement intérieur, proposant une sélection de mobilier pensée pour répondre aux exigences des particuliers comme des professionnels.\n\nÀ travers 4 magasins, DIVANYA accompagne ses clients dans leurs projets en leur proposant des collections alliant élégance, confort, qualité et fonctionnalité.\n\nNotre équipe met son savoir-faire et son sens du conseil au service de chaque projet, de la sélection des pièces jusqu’à leur intégration harmonieuse dans les espaces.\n\nNotre engagement : proposer un mobilier de qualité, un accompagnement personnalisé et une expérience client à la hauteur de vos projets.\n\nDIVANYA — L’art d’aménager vos espaces avec élégance.";

  const presentationParagraphs = (companySettings.presentationText || defaultPresentationText)
    .split('\n\n')
    .filter(p => p.trim().length > 0);

  const showroomImg =
    companySettings.showroomImage && !companySettings.showroomImage.includes('divanya-showroom-facade')
      ? companySettings.showroomImage
      : '/showroom-facade.jpg';

  return (
    <div
      id="quotation-print-container"
      className="flex flex-col items-center gap-8 py-4 print:py-0 print:gap-0 select-text font-sans bg-slate-100/50 print:bg-white"
      style={{ fontFamily: "'Montserrat', sans-serif" }}
    >
      {/* =========================================================================
          PAGE 1 (STANDARD): PRÉSENTATION + INFOS + CONDITIONS (CORPORATE STYLE)
          ========================================================================= */}
      <div
        id="quotation-page-1"
        className="print-page w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] bg-[#FFFFFF] text-slate-800 shadow-xl flex flex-col justify-between overflow-hidden relative box-border border border-slate-300 print:border-none"
        style={{ width: '210mm', height: '297mm' }}
      >
        {/* Top Clean Corporate Accent Line */}
        <div className="h-1.5 w-full bg-slate-800" />

        {/* Header - Clean Corporate */}
        <div className="px-10 pt-7 pb-5 flex items-center justify-between border-b border-slate-200 bg-white">
          <div className="flex flex-col items-start">
            <div className="p-1">
              <img
                src="/divanya-logo-transparent.png"
                alt="GROUPE DIVANYA LUXURY"
                className="h-12 w-auto object-contain block"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = '/divanya-logo.png';
                }}
              />
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 text-[9px] uppercase font-semibold tracking-wider text-slate-500">
              <span>SHOWROOM CASABLANCA</span>
              <span>•</span>
              <span>MAROC</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              DEVIS COMMERCIAL
            </span>
            <div className="text-base font-bold text-slate-900 font-mono tracking-wide">
              N° {quotation.quotationNumber}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-0.5">
              Date : {quotation.date || formatDateFR(quotation.createdAt)}
            </div>
          </div>
        </div>

        {/* Page 1 Body Content */}
        <div className="px-10 py-5 flex-1 flex flex-col justify-between overflow-hidden space-y-4">
          {/* Section 1: Client & Company Information (Clean Standard Cards) */}
          <div className="grid grid-cols-2 gap-5">
            {/* Informations Client Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-4 relative overflow-hidden">
              <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-slate-200">
                <User className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                  INFORMATIONS CLIENT
                </h3>
              </div>
              <div className="space-y-1 text-xs text-slate-700">
                {(customer?.companyName || customer?.contactName) && (
                  <p className="font-bold text-sm text-slate-900 truncate">
                    {customer?.companyName || customer?.contactName}
                  </p>
                )}
                {customer?.companyName && customer?.contactName && (
                  <p className="text-[11.5px]">
                    <span className="text-slate-500 font-medium">Contact :</span> {customer.contactName}
                  </p>
                )}
                {customer?.phone && (
                  <p className="text-[11.5px]">
                    <span className="text-slate-500 font-medium">Téléphone :</span>{' '}
                    <span className="font-mono text-slate-900">{customer.phone}</span>
                  </p>
                )}
                {customer?.email && (
                  <p className="text-[11.5px] truncate">
                    <span className="text-slate-500 font-medium">Email :</span> {customer.email}
                  </p>
                )}
                {(customer?.address || customer?.city) && (
                  <p className="text-[11.5px] truncate">
                    <span className="text-slate-500 font-medium">Adresse :</span>{' '}
                    {[customer.address, customer.city].filter(Boolean).join(', ')}
                  </p>
                )}
                {quotation.projectTitle && (
                  <p className="text-[11px] pt-0.5 text-slate-900 font-semibold">
                    <span className="text-slate-500 font-medium">Projet :</span> {quotation.projectTitle}
                  </p>
                )}
              </div>
            </div>

            {/* Informations Divanya Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-4 relative overflow-hidden">
              <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-slate-200">
                <Building className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                  INFORMATIONS SOCIÉTÉ
                </h3>
              </div>
              <div className="space-y-1 text-xs text-slate-700">
                <p className="font-bold text-sm text-slate-900">
                  {companySettings.companyName || 'GROUPE DIVANYA LUXURY'}
                </p>
                <p className="text-[11.5px]">
                  {companySettings.showroom || 'Showroom Casablanca'}, Maroc
                </p>
                <p className="text-[11.5px] truncate">
                  <span className="text-slate-500 font-medium">Adresse :</span>{' '}
                  {companySettings.address || 'Boulevard Al Massira Al Khadra, Casablanca'}
                </p>
                <p className="text-[11.5px]">
                  <span className="text-slate-500 font-medium">Téléphone :</span>{' '}
                  <span className="font-mono text-slate-900">{companySettings.phone || '+212 5 22 36 90 00'}</span>
                </p>
                <p className="text-[11.5px] truncate">
                  <span className="text-slate-500 font-medium">Email :</span>{' '}
                  {companySettings.email || 'contact@divanya.ma'}
                </p>
                {companySettings.ice && (
                  <p className="text-[11px] pt-0.5 text-slate-600">
                    <span className="font-medium">ICE :</span>{' '}
                    <span className="font-mono text-slate-900">{companySettings.ice}</span>
                    {companySettings.rc && (
                      <span className="ml-2">
                        • RC : <span className="font-mono text-slate-900">{companySettings.rc}</span>
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Corporate Presentation */}
          <div className="bg-white border border-slate-200 rounded-[8px] p-5">
            <div className="flex items-center gap-2 mb-3 pb-1.5 border-b border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                PRÉSENTATION DE L'ENSEIGNE
              </h2>
            </div>

            <div className="grid grid-cols-12 gap-5 items-stretch">
              <div className="col-span-8 text-[11px] text-slate-700 space-y-2 leading-relaxed text-justify flex flex-col justify-between">
                {presentationParagraphs.map((para, i) => (
                  <p
                    key={i}
                    className={i === presentationParagraphs.length - 1 ? 'font-semibold text-slate-900 pt-0.5' : ''}
                  >
                    {para}
                  </p>
                ))}
              </div>

              <div className="col-span-4 rounded-[6px] overflow-hidden border border-slate-200 relative h-full min-h-[160px]">
                <img
                  src={showroomImg}
                  alt="Showroom DIVANYA LUXURY"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-2.5">
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-white bg-black/50 px-2 py-0.5 rounded-[4px]">
                    Showroom DIVANYA
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Conditions de Règlement */}
          <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-4 space-y-3">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CreditCard className="w-3.5 h-3.5 text-slate-700" />
                <h3 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                  CONDITIONS DE RÈGLEMENT
                </h3>
              </div>
              <span className="text-[9.5px] text-slate-500 uppercase tracking-wider font-mono">
                Modalités Commerciales
              </span>
            </div>

            <div className="grid grid-cols-2 gap-6 text-[11px]">
              <div className="space-y-1.5">
                <div>
                  <span className="text-[9.5px] uppercase font-semibold text-slate-500 tracking-wider block">
                    ACOMPTE À LA COMMANDE
                  </span>
                  <span className="font-bold text-slate-900 text-xs">
                    {depositPercent} %
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-semibold text-slate-500 tracking-wider block">
                    SOLDE
                  </span>
                  <span className="text-slate-800 font-medium">
                    À régler intégralement à la livraison.
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div>
                  <span className="text-[9.5px] uppercase font-semibold text-slate-500 tracking-wider block">
                    DÉLAI DE LIVRAISON
                  </span>
                  <span className="text-slate-800 font-medium">
                    {quotation.deliveryDelay || 'Selon disponibilité'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-semibold text-slate-500 tracking-wider block">
                    VALIDITÉ DE L'OFFRE
                  </span>
                  <span className="text-slate-800 font-medium">
                    {quotation.validityDays || 30} jours à compter de l'émission
                  </span>
                </div>
              </div>
            </div>

            {/* Commercial Clause */}
            <div className="p-2.5 bg-white border border-slate-200 rounded-[4px] text-[10px] text-slate-700 leading-relaxed">
              <strong>Le présent devis ne sera considéré comme "Bon pour accord" et définitif qu'à compter de la réception conjointe du document signé par le client et de l'encaissement effectif d'un acompte.</strong>
            </div>

            <p className="text-[9.5px] text-slate-500 leading-tight italic">
              * Pour les meubles nécessitant une commande, un acompte minimum de {depositPercent}% est exigé à la commande. Le solde restant doit être intégralement réglé au moment de la livraison.
            </p>
          </div>
        </div>

        {/* Page 1 Footer */}
        <div className="px-10 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
          <div className="space-y-0.5">
            <p className="font-semibold text-slate-800">
              Merci de votre confiance.
            </p>
            <p className="text-slate-600">
              GROUPE DIVANYA LUXURY • Showroom Casablanca • {companySettings.phone || '+212 5 22 36 90 00'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-[10px]">
            <a
              href={companySettings.instagramUrl || 'https://instagram.com/divanyaluxury'}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              Instagram
            </a>
            <span>•</span>
            <a
              href={companySettings.facebookUrl || 'https://facebook.com/divanyaluxury'}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              Facebook
            </a>
            <span>•</span>
            <a
              href={`https://wa.me/${(companySettings.whatsappNumber || '0661153279').replace(/[^0-9]/g, '').replace(/^0/, '212')}`}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              WA 1: {companySettings.whatsappNumber || '0661153279'}
            </a>
            <span>•</span>
            <a
              href={`https://wa.me/${(companySettings.whatsappNumber2 || '0661085309').replace(/[^0-9]/g, '').replace(/^0/, '212')}`}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              WA 2: {companySettings.whatsappNumber2 || '0661085309'}
            </a>
          </div>

          <div className="text-right font-mono font-bold text-slate-700">
            01 / 02
          </div>
        </div>
      </div>

      {/* =========================================================================
          PAGE 2 (STANDARD): TABLEAU + TOTAUX + SIGNATURES
          ========================================================================= */}
      <div
        id="quotation-page-2"
        className="print-page w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] bg-[#FFFFFF] text-slate-800 shadow-xl flex flex-col justify-between overflow-hidden relative box-border border border-slate-300 print:border-none"
        style={{ width: '210mm', height: '297mm' }}
      >
        <div className="h-1.5 w-full bg-slate-800" />

        {/* Page 2 Header */}
        <div className="px-10 pt-3.5 pb-2.5 flex items-center justify-between border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3.5">
            <img
              src="/divanya-logo-transparent.png"
              alt="DIVANYA"
              className="h-8 w-auto object-contain block"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = '/divanya-logo.png';
              }}
            />
            <div className="h-7 w-px bg-slate-200" />
            <div>
              <h1 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                DÉTAIL DU DEVIS
              </h1>
              <p className="text-[10px] text-slate-500 font-medium">
                Offre commerciale détaillée
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs font-bold text-slate-900 font-mono tracking-wide">
              DEVIS N° {quotation.quotationNumber}
            </div>
            <div className="text-[10.5px] text-slate-500 mt-0.5">
              Client : <span className="font-semibold text-slate-900">{customer?.companyName || customer?.contactName}</span>
            </div>
          </div>
        </div>

        {/* Page 2 Main Content: Table + Totals + Signatures */}
        <div className="px-10 pt-2 pb-3 flex-1 flex flex-col justify-between overflow-hidden">
          {/* Price Table - Corporate Invoicing Style */}
          <div className="overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-[9.5px] font-bold uppercase tracking-wider border-y border-slate-200">
                  <th className="py-2 px-2 text-center w-[75px]">PHOTO</th>
                  <th className="py-2 px-3 text-left">DÉSIGNATION</th>
                  <th className="py-2 px-2 text-center w-[45px]">QTÉ</th>
                  <th className="py-2 px-2 text-right w-[115px]">PRIX UNIT. TTC</th>
                  <th className="py-2 px-2 text-center w-[70px]">REMISE %</th>
                  <th className="py-2 px-3 text-right w-[120px]">PRIX FINAL TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {normalizedItems.map((item, idx) => {
                  const calc = calculateQuotationItem(item, vatRate);
                  return (
                  <tr key={item.id || idx} className="hover:bg-slate-50 transition-colors">
                    {/* Image Column */}
                    <td className={`${getRowPaddingClass()} px-2 align-middle text-center`}>
                      <div className={`${getImageSizeClass()} bg-slate-100 rounded-[4px] overflow-hidden border border-slate-200 mx-auto flex items-center justify-center`}>
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-[9px] font-bold text-slate-400">DIV</span>
                        )}
                      </div>
                    </td>

                    {/* Designation Column */}
                    <td className={`${getRowPaddingClass()} px-3 align-middle`}>
                      <p className="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="text-[10px] text-slate-500 line-clamp-1 leading-tight mt-0.5">
                          {item.description}
                        </p>
                      )}
                      {item.dimensions && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Dimensions : {item.dimensions}
                        </p>
                      )}
                      <span className="text-[9px] font-mono text-slate-500 block mt-0.5">
                        Réf: {item.reference}
                      </span>
                    </td>

                    {/* Quantity Column */}
                    <td className={`${getRowPaddingClass()} px-2 text-center align-middle font-bold text-slate-900 text-xs font-mono`}>
                      {calc.quantity}
                    </td>

                    {/* Unit Price TTC Column */}
                    <td className={`${getRowPaddingClass()} px-2 text-right align-middle font-medium text-slate-700 text-xs whitespace-nowrap font-mono`}>
                      {formatMAD(calc.unitPriceTTC)}
                    </td>

                    {/* Remise % */}
                    <td className={`${getRowPaddingClass()} px-2 text-center align-middle font-medium text-slate-700 text-xs font-mono`}>
                      {calc.discountPercent > 0 ? `${calc.discountPercent} %` : '—'}
                    </td>

                    {/* Prix Final TTC */}
                    <td className={`${getRowPaddingClass()} px-3 text-right align-middle font-bold text-slate-900 text-xs whitespace-nowrap font-mono`}>
                      {formatMAD(calc.finalPriceTTC)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Area: Banking (Left) + Totals Box (Right) */}
          <div className="pt-2 grid grid-cols-12 gap-6 items-end border-t border-slate-200">
            {/* Left: Banking Details */}
            <div className="col-span-7 space-y-2 text-[10.5px] text-slate-700 bg-slate-50 p-3 rounded-[8px] border border-slate-200">
              <div className="flex items-center gap-1.5 text-slate-800 font-bold uppercase tracking-wider text-[10px]">
                <CreditCard className="w-3.5 h-3.5 text-slate-700" />
                <span>Modalités de Règlement & Coordonnées Bancaires</span>
              </div>
              <p className="text-[10.5px] leading-relaxed text-slate-600">
                Règlement par virement bancaire, chèque certifié ou carte bancaire au showroom.
              </p>
              {companySettings.bankRib && (
                <div className="p-2 bg-white border border-slate-200 rounded-[4px] text-[10px] space-y-0.5">
                  <span className="text-slate-500 block font-semibold text-[9px] uppercase tracking-wider">
                    RIB{companySettings.bankName ? ` — ${companySettings.bankName}` : ''} :
                  </span>
                  <span className="font-mono font-bold text-slate-900 tracking-wide block">{companySettings.bankRib}</span>
                  {(companySettings.bankIban || companySettings.bankSwift) && (
                    <span className="font-mono text-slate-700 block text-[9px]">
                      {companySettings.bankIban ? `IBAN : ${companySettings.bankIban}` : ''}
                      {companySettings.bankIban && companySettings.bankSwift ? ' · ' : ''}
                      {companySettings.bankSwift ? `SWIFT : ${companySettings.bankSwift}` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right: Totals Breakdown Box */}
            <div className="col-span-5 bg-slate-50 border border-slate-200 rounded-[8px] p-3.5 space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>TOTAL PRODUITS TTC</span>
                <span className="font-bold text-slate-900 font-mono">{formatMAD(productsTotalTTC)}</span>
              </div>

              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>Dont TVA Incluse ({(vatRate * 100).toFixed(0)}%)</span>
                <span className="font-bold text-slate-900 font-mono">{formatMAD(vatAmount)}</span>
              </div>

              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>FRAIS DE LIVRAISON</span>
                <span className={`font-bold font-mono ${isDeliveryIncluded || deliveryDisplay === 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                  {isDeliveryIncluded || deliveryDisplay === 0 ? 'INCLUS' : formatMAD(deliveryDisplay)}
                </span>
              </div>

              {showLegacyGlobalDiscount && (
                <div className="flex justify-between text-xs font-medium text-amber-700">
                  <span>REMISE ({Number(quotation.discountPercent || 0)}%)</span>
                  <span className="font-bold font-mono">−{formatMAD(Number(quotation.discountAmount || 0))}</span>
                </div>
              )}

              <div className="border-t border-slate-300 my-1" />

              {/* TOTAL TTC */}
              <div className="bg-slate-900 text-white p-2 rounded-[6px] flex items-baseline justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider block">
                    TOTAL TTC
                  </span>
                  <span className="text-[8.5px] text-slate-300">Net à payer (Devise MAD)</span>
                </div>
                <span className="text-lg font-bold tracking-tight font-mono text-white">
                  {formatMAD(totalTTC)}
                </span>
              </div>
            </div>
          </div>

          {/* Signatures Section */}
          <div className="grid grid-cols-2 gap-6 pt-2">
            {/* Client Signature */}
            <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-900">
                  SIGNATURE DU CLIENT
                </span>
                <span className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 text-[9px] font-bold uppercase tracking-wider rounded-[4px]">
                  BON POUR ACCORD
                </span>
              </div>
              <div className="text-[10px] text-slate-600 space-y-1">
                <p>Nom : ..............................................................</p>
                <p>Date : ..... / ..... / 2026</p>
                <p>Signature & Cachet précédés de la mention manuscrite :</p>
              </div>
              <div className="h-16 border border-dashed border-slate-300 rounded-[4px] bg-white flex items-center justify-center text-[9.5px] text-slate-400 italic">
                Zone réservée pour signature & cachet client
              </div>
            </div>

            {/* Divanya Signature */}
            <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-900">
                  SIGNATURE DIVANYA
                </span>
                <span className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 text-[9px] font-bold uppercase tracking-wider rounded-[4px]">
                  DIRECTION SHOWROOM
                </span>
              </div>
              <div className="text-[10px] text-slate-600 space-y-1">
                <p>
                  Nom : <strong className="text-slate-900">{quotation.commercialName || 'Directrice Showroom'}</strong>
                </p>
                <p>Date : {quotation.date || formatDateFR(quotation.createdAt)}</p>
                <p>Signature & Cachet officiel de l'enseigne :</p>
              </div>
              <div className="h-16 border border-dashed border-slate-300 rounded-[4px] bg-white flex items-center justify-center text-[9.5px] text-slate-400 italic">
                Cachet & signature showroom Casablanca
              </div>
            </div>
          </div>
        </div>

        {/* Page 2 Footer */}
        <div className="px-10 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 shrink-0">
          <div className="space-y-0.5">
            <p className="font-semibold text-slate-800">
              Merci de votre confiance.
            </p>
            <p className="text-slate-600">
              GROUPE DIVANYA LUXURY • Showroom Casablanca • {companySettings.phone || '+212 5 22 36 90 00'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-[10px]">
            <a
              href={companySettings.instagramUrl || 'https://instagram.com/divanyaluxury'}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              Instagram
            </a>
            <span>•</span>
            <a
              href={companySettings.facebookUrl || 'https://facebook.com/divanyaluxury'}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              Facebook
            </a>
            <span>•</span>
            <a
              href={`https://wa.me/${(companySettings.whatsappNumber || '0661153279').replace(/[^0-9]/g, '').replace(/^0/, '212')}`}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              WA 1: {companySettings.whatsappNumber || '0661153279'}
            </a>
            <span>•</span>
            <a
              href={`https://wa.me/${(companySettings.whatsappNumber2 || '0661085309').replace(/[^0-9]/g, '').replace(/^0/, '212')}`}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 hover:text-slate-900"
            >
              WA 2: {companySettings.whatsappNumber2 || '0661085309'}
            </a>
          </div>

          <div className="text-right font-mono font-bold text-slate-700">
            02 / 02
          </div>
        </div>
      </div>
    </div>
  );
};
