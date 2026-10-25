export type StoreProduct = {
  id: string;
  reference: string;
  title: string;
  category: string;
  subcategory?: string | null;
  description: string;
  shortDescription?: string | null;
  image: string;
  additionalImages?: string[];
  unit: string;
  sellingPriceHT: number;
  vat: number;
  sellingPriceTTC: number;
  dimensions?: string | null;
  material?: string | null;
  color?: string | null;
  brand?: string | null;
  stockStatus: string;
  badge?: string | null;
  active?: boolean;
};

export type StoreSettings = {
  brandName: string;
  brandSubtitle: string;
  searchPlaceholder: string;
  currencyLabel: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  contactCity: string;
  aboutTitle: string;
  aboutBody: string;
  proTitle: string;
  proIntro: string;
  proPoints: string[];
  sectionKicker: string;
  sectionTitle: string;
  collectionsTitle: string;
  footerText: string;
  logoUrl?: string;
};

export type StoreSlide = {
  id: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  mobileSubtitle?: string | null;
  image: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string | null;
  secondaryHref?: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type StoreCollection = {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCategory?: string | null;
  sortOrder: number;
  isActive: boolean;
  showOnHome: boolean;
};

export type StoreBanner = {
  id: number;
  slot: 'inspirations' | 'professionnels' | string;
  eyebrow?: string | null;
  title: string;
  mobileTitle?: string | null;
  subtitle?: string | null;
  body?: string | null;
  image?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  points: string[];
  isActive: boolean;
};

export type StoreMenuItem = {
  id: number;
  label: string;
  href: string;
  style: 'link' | 'cta';
  sortOrder: number;
  isActive: boolean;
};

export type StoreTrustItem = {
  id: number;
  icon: string;
  title: string;
  subtitle: string;
  sortOrder: number;
  isActive: boolean;
};

export type StoreHome = {
  settings: StoreSettings;
  slides: StoreSlide[];
  collections: StoreCollection[];
  featured: StoreProduct[];
  banners: StoreBanner[];
  menus: StoreMenuItem[];
  trust: StoreTrustItem[];
  categories: string[];
};

export type StoreOrderItem = {
  id: number;
  productId?: string | null;
  title: string;
  reference: string;
  image?: string | null;
  unitPriceTTC: number;
  quantity: number;
  lineTotal: number;
};

export type StoreOrder = {
  id: number;
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes?: string | null;
  status: string;
  totalTTC: number;
  createdAt?: string | null;
  items: StoreOrderItem[];
};

export type CheckoutInput = {
  customerName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  items: { productId: string; quantity: number }[];
};

export type InquiryInput = {
  type: 'contact' | 'devis_pro';
  name: string;
  email: string;
  phone: string;
  company?: string;
  city?: string;
  message: string;
};
