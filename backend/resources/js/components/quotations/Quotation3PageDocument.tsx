import React from 'react';
import { Quotation, CompanySettings, QuotationVisualMode } from '../../types';
import { LuxuryQuotationView } from './LuxuryQuotationView';

export interface QuotationDocumentProps {
  quotation: Quotation;
  companySettings: CompanySettings;
  visualMode?: QuotationVisualMode;
}

export const Quotation3PageDocument: React.FC<QuotationDocumentProps> = ({
  quotation,
  companySettings,
}) => {
  return <LuxuryQuotationView quotation={quotation} companySettings={companySettings} />;
};

export default Quotation3PageDocument;
