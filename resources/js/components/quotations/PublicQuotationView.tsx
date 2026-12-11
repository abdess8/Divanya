import React, { useEffect, useRef, useState } from 'react';
import { Quotation, CompanySettings } from '../../types';
import { api, ApiError } from '../../services/api';
import { Quotation3PageDocument } from './Quotation3PageDocument';
import { DivanyaLogo } from '../brand/DivanyaLogo';
import { publicQuotationPdfUrl } from '../../lib/quotationPdf';
import { paths } from '../../routing/paths';
import { formatMAD, formatDateFR } from '../../lib/formatters';
import {
  Download,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowLeft,
  XCircle,
  Pencil,
} from 'lucide-react';

interface PublicQuotationViewProps {
  token: string;
  onExit?: () => void;
}

export const PublicQuotationView: React.FC<PublicQuotationViewProps> = ({ token, onExit }) => {
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'accept' | 'reject' | 'download' | null>(null);
  const [confirmAction, setConfirmAction] = useState<'accept' | 'reject' | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    api
      .getSession()
      .then((session) => setIsStaff(Boolean(session?.user)))
      .catch(() => setIsStaff(false));
  }, []);

  useEffect(() => {
    const loadQuote = async () => {
      try {
        setLoading(true);
        const data = await api.getPublicQuotation(token);
        setQuotation(data.quotation);
        setCompanySettings(data.companySettings);
      } catch (err: any) {
        setError(err.message || 'Le devis demandé est introuvable ou le lien de partage a expiré.');
      } finally {
        setLoading(false);
      }
    };
    loadQuote();
  }, [token]);

  // Téléphone : le devis A4 (210 mm) est réduit pour tenir dans la largeur de l'écran, sans défilement horizontal.
  const fitOuterRef = useRef<HTMLDivElement>(null);
  const fitInnerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number }>({ scale: 1, height: 0 });
  useEffect(() => {
    const outer = fitOuterRef.current;
    const inner = fitInnerRef.current;
    if (!outer || !inner) return;
    const update = () => {
      const docWidth = inner.offsetWidth;
      if (!docWidth) return;
      const scale = Math.min(1, outer.clientWidth / docWidth);
      setFit({ scale, height: inner.offsetHeight * scale });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [quotation, companySettings]);

  // Natural document scroll (body must not be overflow:hidden — see app.blade.php).
  useEffect(() => {
    const html = document.documentElement;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    html.style.overflow = '';
    document.body.style.overflow = '';
    html.classList.add('public-quote-page');
    document.body.classList.add('public-quote-page');
    return () => {
      html.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      html.classList.remove('public-quote-page');
      document.body.classList.remove('public-quote-page');
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F1] flex flex-col items-center justify-center p-6 text-[#2E2A25]">
        <div className="w-10 h-10 border-2 border-[#C9A44A] border-t-transparent animate-spin mb-4 rounded-full" />
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8B8172]">
          Chargement de votre proposition commerciale...
        </p>
      </div>
    );
  }

  if (error || !quotation || !companySettings) {
    return (
      <div className="min-h-screen bg-[#FAF8F1] flex flex-col items-center justify-center p-6 text-center text-[#2E2A25]">
        <div className="max-w-md p-8 bg-[#FFFFFF] border border-[#E9DFCE] rounded-[16px] shadow-lg">
          <DivanyaLogo size="md" />
          <div className="w-12 h-12 mx-auto mt-6 mb-3 rounded-[11px] bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold uppercase tracking-wide mb-2 text-[#2E2A25]">Devis indisponible</h2>
          <p className="text-xs text-[#8B8172] font-normal mb-6">{error}</p>
          {onExit && (
            <button
              onClick={onExit}
              className="btn-gold-cta py-2.5 px-5 font-bold uppercase tracking-widest text-xs cursor-pointer transition-colors"
            >
              Retour à l'application
            </button>
          )}
        </div>
      </div>
    );
  }

  const clientStatus = quotation.clientStatus || (quotation.isExpired ? 'expired' : 'open');
  const locked = clientStatus !== 'open';

  const handleDownload = () => {
    setBusy('download');
    window.open(publicQuotationPdfUrl(token, 'attachment'), '_blank', 'noopener,noreferrer');
    setTimeout(() => setBusy(null), 800);
  };

  const handleAcceptConfirm = async () => {
    try {
      setBusy('accept');
      const res = await api.acceptPublicQuotation(token);
      setQuotation(res.quotation);
      setConfirmAction(null);
      setActionMessage('Devis accepté');
    } catch (err: any) {
      const msg = err instanceof ApiError ? err.message : err?.message;
      setActionMessage(msg || 'Impossible d’accepter ce devis.');
      if (err?.status === 409 || err?.status === 422) {
        try {
          const data = await api.getPublicQuotation(token);
          setQuotation(data.quotation);
        } catch {
          /* ignore */
        }
      }
    } finally {
      setBusy(null);
    }
  };

  const handleQuit = () => {
    window.location.href = 'https://divanya.ma/';
  };

  const handleEditInDashboard = () => {
    window.location.href = paths.quotationEdit(quotation.quotationNumber);
  };

  const handleRejectConfirm = async () => {
    try {
      setBusy('reject');
      const res = await api.rejectPublicQuotation(token, rejectReason.trim() || undefined);
      setQuotation(res.quotation);
      setConfirmAction(null);
      setActionMessage('Devis refusé');
    } catch (err: any) {
      const msg = err instanceof ApiError ? err.message : err?.message;
      setActionMessage(msg || 'Impossible de refuser ce devis.');
      if (err?.status === 409 || err?.status === 422) {
        try {
          const data = await api.getPublicQuotation(token);
          setQuotation(data.quotation);
        } catch {
          /* ignore */
        }
      }
    } finally {
      setBusy(null);
    }
  };

  const statusBanner =
    clientStatus === 'accepted' ? (
      <div className="py-2 px-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-[11px] flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        <span className="uppercase tracking-wider">Devis accepté</span>
      </div>
    ) : clientStatus === 'rejected' ? (
      <div className="py-2 px-4 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold rounded-[11px] flex items-center gap-1.5">
        <XCircle className="w-4 h-4 text-rose-600" />
        <span className="uppercase tracking-wider">Devis refusé</span>
      </div>
    ) : clientStatus === 'expired' ? (
      <div className="py-2 px-4 bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold rounded-[11px] flex items-center gap-1.5">
        <Clock className="w-4 h-4 text-amber-600" />
        <span className="uppercase tracking-wider">Devis expiré</span>
      </div>
    ) : null;

  return (
    <div className="min-h-screen bg-[#FAF8F1] text-[#2E2A25] flex flex-col">
      <header className="no-print bg-[#FFFFFF] border-b border-[#E9DFCE] px-4 sm:px-6 py-4 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <DivanyaLogo size="sm" />
              <div className="hidden md:block h-6 w-px bg-[#E9DFCE] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2E2A25] uppercase tracking-wider">
                  Votre proposition commerciale
                </p>
                <p className="text-xs text-[#8B8172] font-medium truncate">
                  Réf : <span className="text-[#C9A44A] font-mono font-bold">{quotation.quotationNumber}</span>
                  {' • '}
                  {formatMAD(quotation.totalTTC)}
                  {' • '}
                  Validité {quotation.validityDays} jours
                  {quotation.date ? ` • ${formatDateFR(quotation.date)}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleQuit}
                className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quitter</span>
              </button>

              <button
                onClick={handleDownload}
                disabled={busy === 'download'}
                className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-[#C9A44A]" />
                <span>{busy === 'download' ? 'Génération...' : 'Télécharger le devis'}</span>
              </button>

              {statusBanner}

              {isStaff && (
                    <button
                      onClick={handleEditInDashboard}
                      className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#C9A44A]" />
                      <span>Modifier le devis</span>
                    </button>
              )}
              {!locked && (
                <>
                  <button
                    onClick={() => setConfirmAction('accept')}
                    disabled={busy !== null}
                    className="btn-gold-cta py-2 px-4 text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Accepter le devis</span>
                  </button>
                  <button
                    onClick={() => {
                      setRejectReason('');
                      setConfirmAction('reject');
                    }}
                    disabled={busy !== null}
                    className="py-2 px-4 bg-white border border-rose-300 text-rose-700 text-xs font-bold uppercase tracking-widest rounded-[11px] flex items-center gap-1.5 cursor-pointer hover:bg-rose-50 disabled:opacity-60"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Refuser le devis</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {actionMessage && (
            <p className="text-center text-xs font-semibold text-[#8C7A5D]">{actionMessage}</p>
          )}
        </div>
      </header>

      <main className="flex-1 py-6 sm:py-8 px-2 sm:px-4 bg-[#FAF8F1]">
        <div
          ref={fitOuterRef}
          className="mx-auto w-full max-w-[210mm] public-quote-document"
          style={fit.scale < 1 ? { height: fit.height, overflow: 'hidden' } : undefined}
        >
          <div
            ref={fitInnerRef}
            className="public-quote-fit"
            style={{
              width: '210mm',
              transformOrigin: 'top left',
              transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined,
            }}
          >
            <Quotation3PageDocument
              quotation={quotation}
              companySettings={companySettings}
              visualMode="luxury"
            />
          </div>
        </div>
      </main>

      <footer className="no-print bg-[#FFFFFF] border-t border-[#E9DFCE] py-6 px-6 text-center text-xs text-[#8B8172]">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-medium">
            <MapPin className="w-4 h-4 text-[#C9A44A]" />
            <span>Showroom DIVANYA : {companySettings.showroom}</span>
          </div>
          <div className="flex items-center gap-4 font-medium">
            <div className="flex items-center gap-1 text-[#C9A44A]">
              <Phone className="w-3.5 h-3.5 shrink-0" />
              {(companySettings.phone || '')
                .split(/\s*\/\s*/)
                .map(p => p.trim())
                .filter(Boolean)
                .map((phone, index) => (
                  <React.Fragment key={phone}>
                    {index > 0 && <span className="text-[#8B8172] mx-0.5">/</span>}
                    <a
                      href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
                      className="hover:text-[#2E2A25] transition-colors"
                      title={`Appeler ${phone}`}
                    >
                      {phone}
                    </a>
                  </React.Fragment>
                ))}
            </div>
            <a href={`mailto:${companySettings.email}`} className="hover:text-[#2E2A25] flex items-center gap-1 text-[#C9A44A] transition-colors">
              <Mail className="w-3.5 h-3.5" />
              <span>{companySettings.email}</span>
            </a>
          </div>
        </div>
      </footer>

      {confirmAction === 'accept' && (
        <div className="fixed inset-0 z-50 bg-[#2E2A25]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E9DFCE] rounded-[16px] p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#2E2A25]">Êtes-vous sûr ?</h3>
            <p className="text-xs text-[#8B8172] leading-relaxed">
              Êtes-vous sûr de vouloir accepter ce devis ?
              <br />
              Cette action confirmera votre accord sur la proposition commerciale.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={busy === 'accept'}
                className="py-2 px-4 border border-[#E9DFCE] rounded-[11px] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={handleAcceptConfirm}
                disabled={busy === 'accept'}
                className="btn-gold-cta py-2 px-4 text-xs font-bold uppercase tracking-widest cursor-pointer disabled:opacity-60"
              >
                {busy === 'accept' ? 'Acceptation...' : 'Oui'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAction === 'reject' && (
        <div className="fixed inset-0 z-50 bg-[#2E2A25]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E9DFCE] rounded-[16px] p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#2E2A25]">Êtes-vous sûr ?</h3>
            <p className="text-xs text-[#8B8172]">
              Êtes-vous sûr de vouloir refuser ce devis ?
            </p>
            <div>
              <p className="text-xs text-[#8B8172] mb-2">Motif du refus (optionnel)</p>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                rows={4}
                disabled={busy === 'reject'}
                className="w-full border border-[#E9DFCE] rounded-[11px] p-3 text-xs text-[#2E2A25] outline-none focus:border-[#C9A44A] disabled:opacity-60"
                placeholder="Indiquez un motif si vous le souhaitez…"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={busy === 'reject'}
                className="py-2 px-4 border border-[#E9DFCE] rounded-[11px] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={handleRejectConfirm}
                disabled={busy === 'reject'}
                className="py-2 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-[11px] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {busy === 'reject' ? 'Confirmation...' : 'Oui'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
