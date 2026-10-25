import {
  StoreBanner,
  StoreCollection,
  StoreMenuItem,
  StoreOrder,
  StoreProduct,
  StoreSettings,
  StoreSlide,
  StoreTrustItem,
} from '../../store/types';

export type FeaturedRow = {
  id: number;
  productId: string;
  badge?: string | null;
  sortOrder: number;
  product: StoreProduct | null;
};

export type CatalogProduct = StoreProduct & { active: boolean };

export type AdminStorePayload = {
  settings: StoreSettings;
  slides: StoreSlide[];
  collections: StoreCollection[];
  featured: FeaturedRow[];
  banners: StoreBanner[];
  menus: StoreMenuItem[];
  trust: StoreTrustItem[];
  catalog: CatalogProduct[];
  categories: string[];
};

export type StoreInquiry = {
  id: number;
  type: string;
  name: string;
  email: string;
  phone: string;
  company?: string | null;
  city?: string | null;
  message: string;
  status: string;
  createdAt?: string | null;
};

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body) headers.set('Content-Type', 'application/json');
  const cookie = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='));
  if (cookie) headers.set('X-XSRF-TOKEN', decodeURIComponent(cookie.substring('XSRF-TOKEN='.length)));
  const response = await fetch(path, { ...init, credentials: 'same-origin', headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || data?.message || 'Enregistrement impossible.');
  }
  return data;
}

export const storeAdminApi = {
  load: () => request('/api/store/admin') as Promise<AdminStorePayload>,
  saveSettings: (settings: StoreSettings) => request('/api/store/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  saveSlides: (items: StoreSlide[]) => request('/api/store/admin/slides', { method: 'PUT', body: JSON.stringify({ items }) }),
  saveCollections: (items: StoreCollection[]) => request('/api/store/admin/collections', { method: 'PUT', body: JSON.stringify({ items }) }),
  saveFeatured: (items: { productId: string; badge?: string | null; sortOrder: number }[]) =>
    request('/api/store/admin/featured', { method: 'PUT', body: JSON.stringify({ items }) }),
  saveBanners: (items: StoreBanner[]) => request('/api/store/admin/banners', { method: 'PUT', body: JSON.stringify({ items }) }),
  saveMenus: (items: StoreMenuItem[]) => request('/api/store/admin/menus', { method: 'PUT', body: JSON.stringify({ items }) }),
  saveTrust: (items: StoreTrustItem[]) => request('/api/store/admin/trust', { method: 'PUT', body: JSON.stringify({ items }) }),
  orders: () => request('/api/store/admin/orders') as Promise<StoreOrder[]>,
  updateOrder: (id: number, status: string) =>
    request(`/api/store/admin/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  inquiries: () => request('/api/store/admin/inquiries') as Promise<StoreInquiry[]>,
  updateInquiry: (id: number, status: string) =>
    request(`/api/store/admin/inquiries/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
};
