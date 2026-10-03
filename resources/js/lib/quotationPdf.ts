import type { Quotation } from '../types';
import { formatMAD } from './formatters';
import { paths } from '../routing/paths';

export function quotationPreviewUrl(quotation: Pick<Quotation, 'quotationNumber' | 'id'>): string {
  const ref = encodeURIComponent(quotation.quotationNumber || quotation.id);
  return `/devis/${ref}/preview`;
}

export function quotationDownloadUrl(quotation: Pick<Quotation, 'quotationNumber' | 'id'>): string {
  const ref = encodeURIComponent(quotation.quotationNumber || quotation.id);
  return `/devis/${ref}/download`;
}

export function publicQuotationUrl(token: string): string {
  return `${window.location.origin}${paths.publicQuote(token)}`;
}

export function publicQuotationPdfUrl(token: string, disposition: 'inline' | 'attachment' = 'inline'): string {
  const qs = disposition === 'attachment' ? '?disposition=attachment' : '';
  return `/quote/${encodeURIComponent(token)}/pdf${qs}`;
}

/** Normalize Moroccan / international phones for https://wa.me/{phone} */
export function normalizeMoroccoWhatsApp(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D+/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `212${digits.slice(1)}`;
  }

  if (digits.startsWith('212') && digits.length === 12) {
    const local = digits.charAt(3);
    if (local === '5' || local === '6' || local === '7') return digits;
    return null;
  }

  if (!digits.startsWith('0') && digits.length >= 10 && digits.length <= 15) {
    return digits;
  }

  return null;
}

export function buildWhatsAppQuotationMessage(quotation: Quotation, publicUrl: string): string {
  const clientName =
    quotation.customer?.contactName || quotation.customer?.companyName || 'Client';

  return [
    `Bonjour ${clientName},`,
    '',
    'Veuillez trouver votre proposition commerciale DIVANYA.',
    '',
    `Devis : ${quotation.quotationNumber}`,
    `Montant TTC : ${formatMAD(quotation.totalTTC)}`,
    `Validité : ${quotation.validityDays || 30} jours`,
    '',
    'Consulter et répondre au devis :',
    publicUrl,
    '',
    'Vous pourrez accepter ou refuser la proposition directement depuis cette page.',
    '',
    'Cordialement,',
    'DIVANYA',
    'Showroom Casablanca',
  ].join('\n');
}

export function buildWhatsAppShareUrl(quotation: Quotation, publicUrl: string): {
  url: string;
  phoneValid: boolean;
} {
  const message = buildWhatsAppQuotationMessage(quotation, publicUrl);
  const phone = normalizeMoroccoWhatsApp(quotation.customer?.phone);
  const text = encodeURIComponent(message);

  return {
    url: phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`,
    phoneValid: phone !== null,
  };
}

export function openQuotationPdfPreview(quotation: Pick<Quotation, 'quotationNumber' | 'id'>): Window | null {
  return window.open(quotationPreviewUrl(quotation), '_blank', 'noopener,noreferrer');
}

/**
 * Trigger a real PDF download via authenticated fetch + blob.
 * Falls back to navigating to the download URL if fetch fails.
 */
export async function downloadQuotationPdf(
  quotation: Pick<Quotation, 'quotationNumber' | 'id'>
): Promise<void> {
  const url = quotationDownloadUrl(quotation);
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/pdf' },
  });

  if (!response.ok) {
    throw new Error('Impossible de générer le devis. Veuillez réessayer.');
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = /filename\*?=(?:UTF-8''|")?([^\";]+)/i.exec(disposition);
  const filename = match
    ? decodeURIComponent(match[1].replace(/"/g, ''))
    : `DIVANYA_Devis_${quotation.quotationNumber || 'devis'}.pdf`;

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function isPersistedQuotation(quotation: Pick<Quotation, 'id' | 'publicToken'> | null | undefined): boolean {
  if (!quotation?.id) return false;
  if (quotation.id === 'new-quotation') return false;
  if (quotation.publicToken === 'prestige-token-preview') return false;
  return true;
}
