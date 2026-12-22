import type { Quotation } from '../types';
import { quotationDownloadUrl } from './quotationPdf';

/**
 * Envoi du devis en PDF sur WhatsApp.
 *
 * - Téléphone / tablette : le PDF est partagé via la feuille de partage native
 *   (l'utilisateur choisit WhatsApp puis le client) → le PDF arrive en pièce jointe.
 * - Ordinateur : le PDF est téléchargé et la conversation WhatsApp du client
 *   s'ouvre avec le message prêt ; il suffit d'y glisser le PDF.
 */

export type PdfShareResult = 'shared' | 'cancelled' | 'desktop' | 'desktop-popup-blocked';

export async function fetchQuotationPdfFile(
  quotation: Pick<Quotation, 'quotationNumber' | 'id'>,
): Promise<File> {
  const response = await fetch(quotationDownloadUrl(quotation), {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/pdf' },
  });

  if (!response.ok) {
    throw new Error('Impossible de générer le PDF du devis. Veuillez réessayer.');
  }

  const blob = await response.blob();
  const ref = (quotation.quotationNumber || 'devis').replace(/[^\w.-]+/g, '-');
  return new File([blob], `Devis-DIVANYA-${ref}.pdf`, { type: 'application/pdf' });
}

/** Téléphone ou tablette capable de partager un fichier (Android, iPhone, iPad). */
export function canSharePdfNatively(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;

  const ua = navigator.userAgent || '';
  const uaMobile = (navigator as any).userAgentData?.mobile === true;
  const isIPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const isMobile = uaMobile || isIPadOS || /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  if (!isMobile) return false;

  try {
    const probe = new File([new Blob(['%PDF'])], 'devis.pdf', { type: 'application/pdf' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

function downloadFile(file: File): void {
  const objectUrl = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* presse-papier indisponible : sans gravité */
  }
}

/**
 * Le partage natif exige un clic récent. Si la génération du PDF a pris trop de
 * temps, on affiche un petit panneau « PDF prêt » : un seul tap envoie le fichier.
 */
function askTapToShare(file: File, text: string): Promise<PdfShareResult> {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className =
      'fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
    overlay.innerHTML = `
      <div class="w-full max-w-sm bg-white rounded-[16px] p-5 shadow-2xl space-y-4">
        <div>
          <p class="text-sm font-semibold text-[#2E2A25]">Le PDF du devis est prêt</p>
          <p class="text-xs text-[#8B8172] mt-1 truncate"></p>
        </div>
        <button type="button" data-act="share"
          class="w-full py-3 rounded-[11px] bg-[#25D366] hover:bg-[#1ebe57] text-white text-xs font-bold uppercase tracking-widest cursor-pointer">
          Envoyer sur WhatsApp
        </button>
        <button type="button" data-act="cancel"
          class="w-full py-2 text-xs text-[#8B8172] uppercase tracking-wider cursor-pointer">
          Annuler
        </button>
      </div>`;
    (overlay.querySelector('p.truncate') as HTMLElement).textContent = file.name;

    const close = (result: PdfShareResult) => {
      overlay.remove();
      resolve(result);
    };

    overlay.querySelector('[data-act="share"]')!.addEventListener('click', () => {
      navigator
        .share({ files: [file], text })
        .then(() => close('shared'))
        .catch(() => close('cancelled'));
    });
    overlay.querySelector('[data-act="cancel"]')!.addEventListener('click', () => close('cancelled'));
    document.body.appendChild(overlay);
  });
}

export async function sendPdfOnWhatsApp(options: {
  file: File;
  message: string;
  whatsappUrl: string;
}): Promise<PdfShareResult> {
  const { file, message, whatsappUrl } = options;

  if (canSharePdfNatively()) {
    // Certaines versions de WhatsApp ignorent le texte joint à un fichier :
    // on le copie aussi pour pouvoir le coller si besoin.
    await copyText(message);
    try {
      await navigator.share({ files: [file], text: message });
      return 'shared';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'cancelled';
      return askTapToShare(file, message);
    }
  }

  downloadFile(file);
  await copyText(message);
  const opened = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  return opened ? 'desktop' : 'desktop-popup-blocked';
}
