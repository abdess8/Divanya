export type RoleSlug = 'superadmin' | 'sales_manager' | 'sales' | 'viewer' | string;

export interface Role {
  id: number;
  name: string;
  slug: RoleSlug;
  description?: string;
  isSystem: boolean;
  status: string;
  usersCount?: number;
  permissions?: string[];
  createdAt?: string;
}

export interface Permission {
  id: number;
  name: string;
  slug: string;
  module: string;
  action: string;
  description?: string;
  isSystem: boolean;
  status: string;
  rolesCount?: number;
}

export interface TaxRate {
  id: number;
  name: string;
  rate: number;
  description?: string;
  isDefault: boolean;
  status: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  isDefault: boolean;
  status: string;
  sortOrder?: number;
}

export interface PaymentTermInstallment {
  percent: number;
  label: string;
  timing?: string;
}

export interface PaymentTerm {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  installments: PaymentTermInstallment[];
  isDefault: boolean;
  status: string;
  sortOrder?: number;
}

export interface DiscountRule {
  id: number;
  name: string;
  type: 'percent' | 'fixed' | 'role_max';
  value: number;
  roleSlug?: string | null;
  description?: string | null;
  isDefault: boolean;
  status: string;
}

export interface FinanceSettings {
  currency: string;
  currencySymbol: string;
  currencyPosition: 'before' | 'after';
  decimalPlaces: number;
  decimalSeparator: string;
  thousandsSeparator: string;
  priceMode: 'ht' | 'ttc';
  displayHt: boolean;
  displayVat: boolean;
  displayTtc: boolean;
  defaultPaymentTermId: number | null;
  defaultPaymentMethodId: number | null;
  defaultDiscount: number;
  quotationValidity: number;
  quotationPrefix: string;
  quotationNumberPadding: number;
  quotationStartNumber: number;
  defaultDeliveryTerms?: string | null;
  defaultPaymentTerms?: string | null;
  deliveryIncludedDefault: boolean;
  defaultDeliveryFee: number;
  deliveryTaxable: boolean;
  roundingMode: string;
  discountBeforeVat: boolean;
  defaultDepositPercentage: number;
  defaultVat: number;
}

export interface FinanceOverview {
  summary: {
    defaultVat: number;
    defaultVatLabel: string;
    currency: string;
    currencySymbol: string;
    maxDiscountSales: number | null;
    quotationValidity: number;
    defaultPaymentTerm?: string | null;
    quotationPrefix: string;
  };
  settings: FinanceSettings;
  taxRates: TaxRate[];
  paymentMethods: PaymentMethod[];
  paymentTerms: PaymentTerm[];
  discountRules: DiscountRule[];
  companyLegal: {
    ice?: string;
    rc?: string;
    if_num?: string;
    patente?: string;
  };
}

export interface User {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  name: string;
  email: string;
  role: RoleSlug;
  roleName?: string;
  roleId?: number;
  phone: string;
  avatar?: string;
  active: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  permissions?: string[];
}

export type ProductCategory = 'Salon' | 'Salle à manger' | 'Chambre & Suite' | 'Luminaires & Déco' | 'Bureau & Prestige' | string;

export type StockStatus = 'En stock' | 'Sur commande (2-4 sem)' | 'Sur commande' | 'Édition limitée' | 'Rupture temporaire' | 'Rupture';

export interface Product {
  id: string;
  reference: string;
  title: string;
  category: string;
  subcategory?: string;
  description: string;
  shortDescription?: string;
  image: string;
  additionalImages?: string[];
  unit: string;
  purchasePrice?: number;
  purchasePriceHT?: number;
  sellingPriceHT: number;
  vat: number;
  sellingPriceTTC: number;
  dimensions?: string;
  material?: string;
  color?: string;
  brand?: string;
  stockStatus: StockStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  ice?: string;
  if_num?: string;
  notes?: string;
  type?: ClientType;
  clientType?: ClientType;
  createdAt: string;
}

export type ClientType =
  | 'Particulier'
  | 'Architecte'
  | 'Décorateur'
  | 'Entreprise'
  | 'Hôtel'
  | 'Hôtellerie'
  | 'Restaurant'
  | 'Promoteur'
  | 'Promoteur immobilier'
  | 'Autre';

export type OpportunityStatus = 
  | 'Nouveau contact'
  | 'En discussion'
  | 'Devis à préparer'
  | 'Devis envoyé'
  | 'Négociation'
  | 'Gagné'
  | 'Perdu'
  | 'Nouveau'; // backward compatibility

export type OpportunityPriority = 'Basse' | 'Normale' | 'Haute' | 'Prioritaire' | 'Urgente';

export type LossReason =
  | 'Prix'
  | 'Prix trop élevé'
  | 'Concurrent'
  | 'Concurrent choisi'
  | 'Projet annulé'
  | 'Pas de réponse'
  | 'Délai'
  | 'Délai trop long'
  | 'Autre';

export interface OpportunityActivity {
  id: string;
  type: 'devis' | 'appel' | 'email' | 'whatsapp' | 'note' | 'statut' | 'reunion';
  title: string;
  description: string;
  user: string;
  date: string;
}

export interface OpportunityAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  url: string;
  date: string;
}

export interface Opportunity {
  id: string;
  projectName: string;
  title: string; // alias for projectName
  clientId: string;
  customerId: string; // alias for clientId
  clientName: string;
  customerName: string; // alias for clientName
  clientType?: ClientType;
  clientPhone?: string;
  clientEmail?: string;
  commercialId: string;
  commercialName: string;
  estimatedAmountHT: number;
  estimatedAmountTTC: number;
  estimatedValue: number; // alias for estimatedAmountTTC
  probability: number; // 0 to 100%
  weightedValue: number; // TTC * probability / 100
  expectedClosingDate: string;
  status: OpportunityStatus;
  priority: OpportunityPriority;
  source: string;
  description: string;
  projectLocation: string;
  notes?: string;
  lossReason?: LossReason;
  attachments?: OpportunityAttachment[];
  activities?: OpportunityActivity[];
  quotationIds?: string[];
  createdDate: string;
  createdAt: string;
  updatedDate: string;
  updatedAt: string;
  lastActivity: string;
  archived?: boolean;
}

export type QuotationStatus = 'Brouillon' | 'Envoyé' | 'Négociation' | 'Accepté' | 'Refusé' | 'Expiré' | 'Annulé';

export type QuotationVisualMode = 'standard' | 'luxury';

export interface QuotationItem {
  id: string;
  productId?: string;
  reference: string;
  title: string;
  description: string;
  image: string;
  unit: string;
  dimensions?: string;
  /** @deprecated Legacy HT unit price — kept for backwards compatibility. Prefer unitPriceTTC. */
  unitPriceHT: number;
  quantity: number;
  /** @deprecated Legacy HT line total — kept for backwards compatibility. Prefer finalPriceTTC. */
  totalHT: number;
  /** Unit selling price TTC snapshot (historical, independent of catalogue). */
  unitPriceTTC?: number;
  /** Per-line commercial discount (0–100). */
  discountPercent?: number;
  /** quantity × unitPriceTTC × (1 − discountPercent / 100) */
  finalPriceTTC?: number;
}

export interface Quotation {
  id: string;
  quotationNumber: string; // e.g. DEV-2026-0008
  customerId: string;
  customer: Customer;
  commercialId: string;
  commercialName: string;
  opportunityId?: string;
  projectTitle: string;
  deliveryLocation: string;
  date: string; // e.g. 03 septembre 2026
  validityDays: number; // e.g. 30
  status: QuotationStatus;
  visualMode?: QuotationVisualMode; // 'standard' | 'luxury'
  items: QuotationItem[];
  /** Delivery fee entered as TTC flat amount (not re-taxed). */
  deliveryFee?: number;
  deliveryIncluded?: boolean;
  depositPercentage?: number;
  /**
   * @deprecated Global quotation discount — no longer applied on new/edited quotes.
   * Kept so legacy quotations remain readable.
   */
  discountPercent?: number;
  /** @deprecated See discountPercent. */
  discountAmount?: number;
  /** HT equivalent of product TTC (VAT extracted). */
  totalHT: number;
  /** Sum of line finalPriceTTC after per-line discounts. */
  productsTotalTTC?: number;
  vatRate: number; // 0.20
  /** VAT amount included in product TTC (extracted, never added again). */
  vatAmount: number;
  /** Final customer amount: productsTotalTTC + deliveryTTC. */
  totalTTC: number;
  notes?: string;
  deliveryDelay: string;
  paymentTerms: string;
  publicToken: string;
  publicLinkEnabled: boolean;
  viewedAt?: string | null;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
  clientStatus?: 'open' | 'accepted' | 'rejected' | 'expired' | string;
  isExpired?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanySettings {
  companyName: string;
  subtitle: string;
  logoUrl?: string;
  address: string;
  showroom: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  ice: string;
  if_num: string;
  rc: string;
  patente: string;
  /** Coordonnées bancaires affichées dans « Conditions de règlement » du devis */
  bankName?: string;
  bankRib?: string;
  bankIban?: string;
  bankSwift?: string;
  legalName?: string;
  country?: string;
  currency?: string;
  currencySymbol?: string;
  timezone?: string;
  locale?: string;
  dateFormat?: string;
  quotationPrefix?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  faviconUrl?: string;
  defaultVat: number;
  quotationValidity: number;
  defaultQuotationMode?: QuotationVisualMode;
  paymentConditions: string;
  deliveryConditions: string;
  presentationText: string;
  defaultFooter: string;
  showroomImage?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  googleMapsUrl?: string;
  whatsappNumber?: string;
  whatsappNumber2?: string;
  defaultDepositPercentage?: number;
  defaultDeliveryTerms?: string;
  defaultPaymentTerms?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  entity: string;
  entityId: string;
  entityLabel?: string;
  timestamp: string;
  ip: string;
}
