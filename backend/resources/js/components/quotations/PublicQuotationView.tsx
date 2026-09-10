import React, { useEffect, useState } from 'react';
import { Quotation, CompanySettings } from '../../types';
import { api } from '../../services/api';
import { Quotation3PageDocument } from './Quotation3PageDocument';
import { DivanyaLogo } from '../brand/DivanyaLogo';
import {
  Printer,
  Download,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowLeft,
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
  const [accepted, setAccepted] = useState<boolean>(false);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F1] flex flex-col items-center justify-center p-6 text-[#2E2A25]">
        <div className="w-10 h-10 border-2 border-[#C9A44A] border-t-transparent animate-spin mb-4 rounded-full" />
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8B8172]">
          Chargement de votre devis DIVANYA LUXURY...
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

  const handlePrint = () => {
    window.print();
  };

  const handleAcceptProposal = () => {
    setAccepted(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F1] text-[#2E2A25] flex flex-col">
      {/* Top Banner for Customer Portal (Hidden on print) */}
      <header className="no-print bg-[#FFFFFF] border-b border-[#E9DFCE] px-6 py-4 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <DivanyaLogo size="sm" />
            <div className="hidden md:block h-6 w-px bg-[#E9DFCE]" />
            <div>
              <p className="text-xs font-bold text-[#2E2A25] uppercase tracking-wider">
                Espace Consultation Devis Client
              </p>
              <p className="text-xs text-[#8B8172] font-medium">
                Réf : <span className="text-[#C9A44A] font-mono font-bold">{quotation.quotationNumber}</span> • Client : {quotation.customer.companyName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onExit && (
              <button
                onClick={onExit}
                className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quitter</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#C9A44A]" />
              <span>Imprimer</span>
            </button>

            <button
              onClick={handlePrint}
              className="py-2 px-3 bg-[#FFFFFF] hover:bg-[#FAF8F1] text-[#4A453E] text-xs font-semibold uppercase tracking-wider rounded-[11px] border border-[#E9DFCE] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#C9A44A]" />
              <span>Télécharger</span>
            </button>

            {accepted ? (
              <div className="py-2 px-4 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-[11px] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="uppercase tracking-wider">Accord transmis au showroom</span>
              </div>
            ) : (
              <button
                onClick={handleAcceptProposal}
                className="btn-gold-cta py-2 px-4 text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Valider cette proposition</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Document Viewer */}
      <main className="flex-1 py-8 px-4 flex justify-center overflow-x-auto bg-[#FAF8F1]">
        <div className="max-w-[210mm] w-full">
          <Quotation3PageDocument
            quotation={quotation}
            companySettings={companySettings}
            visualMode="luxury"
          />
        </div>
      </main>

      {/* Customer Footer info (no print) */}
      <footer className="no-print bg-[#FFFFFF] border-t border-[#E9DFCE] py-6 px-6 text-center text-xs text-[#8B8172]">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-medium">
            <MapPin className="w-4 h-4 text-[#C9A44A]" />
            <span>Showroom DIVANYA : {companySettings.showroom}</span>
          </div>
          <div className="flex items-center gap-4 font-medium">
            <a href={`tel:${companySettings.phone}`} className="hover:text-[#2E2A25] flex items-center gap-1 text-[#C9A44A] transition-colors">
              <Phone className="w-3.5 h-3.5" />
              <span>{companySettings.phone}</span>
            </a>
            <a href={`mailto:${companySettings.email}`} className="hover:text-[#2E2A25] flex items-center gap-1 text-[#C9A44A] transition-colors">
              <Mail className="w-3.5 h-3.5" />
              <span>{companySettings.email}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
