import type { Quotation } from '../types';
import { quotationDownloadUrl } from './quotationPdf';

/**
 * Envoi du devis en PDF sur WhatsApp.
 *
 * - Téléphone / tablette : deux boutons. Le premier ouvre la discussion du client avec le
 *   message, le second partage le vrai PDF. WhatsApp ne permet pas à un site d'ouvrir une
 *   discussion avec un fichier joint, et sur Android il ignore le texte partagé avec un PDF.
 *   Pas de lien dans le message : les clients le prennent pour du spam.
 *   Sans numéro valide : feuille de partage native, le contact est choisi dans WhatsApp.
 * - Ordinateur : le PDF est téléchargé et la conversation s'ouvre avec le message déjà écrit.
 *   Quand on y glisse le PDF, WhatsApp garde le message en légende : tout part en un seul envoi.
 */

export type PdfShareResult = 'shared' | 'cancelled' | 'desktop';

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
  // Chrome sur tablette Android s'annonce souvent comme un ordinateur Linux (« version pour ordinateur »).
  const isAndroidDesktopMode = /Linux|CrOS/.test(ua) && navigator.maxTouchPoints > 1;
  const isMobile =
    uaMobile || isIPadOS || isAndroidDesktopMode || /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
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

/** Téléphone / tablette : 1. discussion du client avec le message, 2. le PDF. */
function guideMobileSend(options: {
  file: File;
  message: string;
  phone: string;
  clientName: string;
}): Promise<PdfShareResult> {
  const { file, message, phone, clientName } = options;
  const query = encodeURIComponent(message);

  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className =
      'fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
    overlay.innerHTML = `
      <div role="dialog" aria-modal="true" aria-label="Envoyer le devis sur WhatsApp"
        class="w-full max-w-md bg-white rounded-[16px] p-5 shadow-2xl space-y-4">
        <div>
          <p data-el="name" class="text-base font-semibold text-[#2E2A25] truncate"></p>
          <p data-el="phone" class="text-sm text-[#6B6256] mt-0.5 tabular-nums"></p>
        </div>
        <a data-act="chat"
          class="flex items-center justify-center w-full min-h-[52px] px-4 rounded-[11px] border text-sm font-semibold cursor-pointer"></a>
        <p class="text-xs text-[#6B6256]">Dans WhatsApp, appuyez sur la flèche verte pour envoyer le texte, puis revenez ici.</p>
        <div class="space-y-2">
          <button type="button" data-act="pdf"
            class="w-full min-h-[52px] px-4 rounded-[11px] border text-sm font-semibold cursor-pointer">
            2. Envoyer le PDF
          </button>
          <p class="text-xs text-[#6B6256]">Choisissez WhatsApp, puis ce client : il est en haut des discussions récentes.</p>
        </div>
        <a data-el="fallback" target="_blank" rel="noopener noreferrer" hidden
          class="block text-center text-xs underline text-[#6B6256]">WhatsApp ne s’ouvre pas ? Appuyez ici</a>
        <button type="button" data-act="close"
          class="w-full min-h-[44px] text-sm text-[#6B6256] cursor-pointer">Fermer</button>
      </div>`;

    const el = <T extends HTMLElement>(selector: string) => overlay.querySelector(selector) as T;
    const chat = el<HTMLAnchorElement>('[data-act="chat"]');
    const pdf = el<HTMLButtonElement>('[data-act="pdf"]');
    const fallback = el<HTMLAnchorElement>('[data-el="fallback"]');
    el('[data-el="name"]').textContent = clientName;
    el('[data-el="phone"]').textContent = `+${phone}`;
    // Lien « whatsapp:// » : ouvre l'application sans laisser d'onglet vide dans le navigateur.
    chat.href = `whatsapp://send?phone=${phone}&text=${query}`;
    fallback.href = `https://wa.me/${phone}?text=${query}`;

    // Un seul bouton vert à la fois : celui de l'étape à faire.
    const main = ['bg-[#25D366]', 'border-[#25D366]', 'text-[#0B2E17]'];
    const quiet = ['bg-white', 'border-[#E9DFCE]', 'text-[#4A453E]'];
    const showStep = (step: 1 | 2) => {
      const [on, off] = step === 1 ? [chat, pdf] : [pdf, chat];
      on.classList.remove(...quiet);
      on.classList.add(...main);
      off.classList.remove(...main);
      off.classList.add(...quiet);
      chat.textContent = step === 1 ? '1. Ouvrir la discussion du client' : '✓ Discussion ouverte (rouvrir)';
    };
    showStep(1);

    const close = (result: PdfShareResult) => {
      overlay.remove();
      resolve(result);
    };

    chat.addEventListener('click', () => {
      showStep(2);
      window.setTimeout(() => {
        if (!document.hidden) fallback.hidden = false;
      }, 2500);
    });
    pdf.addEventListener('click', () => {
      // Partage annulé : le panneau reste ouvert pour réessayer.
      navigator
        .share({ files: [file] })
        .then(() => close('shared'))
        .catch(() => undefined);
    });
    el('[data-act="close"]').addEventListener('click', () => close('cancelled'));
    document.body.appendChild(overlay);
  });
}

/** Ordinateur : marche à suivre affichée avant d'ouvrir WhatsApp (le clic évite aussi le blocage des pop-ups). */
function guideDesktopSend(file: File, text: string, chatUrl: string): Promise<PdfShareResult> {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className =
      'fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
    overlay.innerHTML = `
      <div class="w-full max-w-sm bg-white rounded-[16px] p-5 shadow-2xl space-y-4">
        <div>
          <p class="text-sm font-semibold text-[#2E2A25]">Le PDF est téléchargé</p>
          <p class="text-xs text-[#8B8172] mt-1 truncate"></p>
        </div>
        <ol class="list-decimal pl-4 space-y-1.5 text-xs text-[#4A453E]">
          <li>WhatsApp s’ouvre sur le client avec le texte déjà écrit. Ne l’envoyez pas tout de suite.</li>
          <li>Glissez le PDF dans la discussion : le texte reste sous le PDF.</li>
          <li>Envoyez : tout part en un seul message.</li>
        </ol>
        <button type="button" data-act="open"
          class="w-full py-3 rounded-[11px] bg-[#25D366] hover:bg-[#1ebe57] text-white text-xs font-bold uppercase tracking-widest cursor-pointer">
          Ouvrir WhatsApp
        </button>
        <button type="button" data-act="cancel"
          class="w-full py-2 text-xs text-[#8B8172] uppercase tracking-wider cursor-pointer">
          Annuler
        </button>
      </div>`;
    (overlay.querySelector('p.truncate') as HTMLElement).textContent = file.name;

    overlay.querySelector('[data-act="open"]')!.addEventListener('click', () => {
      void copyText(text);
      window.open(chatUrl, '_blank', 'noopener,noreferrer');
      overlay.remove();
      resolve('desktop');
    });
    overlay.querySelector('[data-act="cancel"]')!.addEventListener('click', () => {
      overlay.remove();
      resolve('cancelled');
    });
    document.body.appendChild(overlay);
  });
}

export async function sendPdfOnWhatsApp(options: {
  file: File;
  message: string;
  whatsappUrl: string;
  /** Numéro international sans « + », ou null s'il est invalide. */
  phone: string | null;
  clientName: string;
}): Promise<PdfShareResult> {
  const { file, message, whatsappUrl, phone, clientName } = options;

  if (canSharePdfNatively()) {
    if (phone) return guideMobileSend({ file, message, phone, clientName });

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
  // Sans numéro valide, WhatsApp demande de choisir le contact ; le message reste prérempli.
  return guideDesktopSend(file, message, whatsappUrl);
}
