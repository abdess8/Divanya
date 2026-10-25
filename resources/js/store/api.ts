import { CheckoutInput, InquiryInput, StoreCollection, StoreHome, StoreOrder, StoreProduct } from './types';

class StoreApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function xsrf(): string | null {
  const cookie = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='));
  return cookie ? decodeURIComponent(cookie.substring('XSRF-TOKEN='.length)) : null;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body) headers.set('Content-Type', 'application/json');
  const token = xsrf();
  if (token) headers.set('X-XSRF-TOKEN', token);

  return fetch(path, { ...init, credentials: 'same-origin', headers });
}

async function parse<T>(response: Response, fallback: string): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errors = data?.errors && typeof data.errors === 'object' ? Object.values(data.errors).flat() : [];
    const detail = errors.find(item => typeof item === 'string');
    throw new StoreApiError(detail || data?.error || data?.message || fallback, response.status);
  }
  return data as T;
}

export const storeApi = {
  async home(): Promise<StoreHome> {
    return parse(await request('/api/store'), 'Impossible de charger la boutique.');
  },

  async products(params?: { q?: string; category?: string }): Promise<StoreProduct[]> {
    const query = new URLSearchParams();
    if (params?.q) query.set('q', params.q);
    if (params?.category) query.set('category', params.category);
    const suffix = query.toString() ? `?${query}` : '';
    return parse(await request(`/api/store/products${suffix}`), 'Impossible de charger les produits.');
  },

  async product(id: string): Promise<StoreProduct> {
    return parse(await request(`/api/store/products/${encodeURIComponent(id)}`), 'Produit introuvable.');
  },

  async collection(slug: string): Promise<{ collection: StoreCollection; products: StoreProduct[] }> {
    return parse(await request(`/api/store/collections/${encodeURIComponent(slug)}`), 'Collection introuvable.');
  },

  async checkout(input: CheckoutInput): Promise<StoreOrder> {
    const data = await parse<{ order: StoreOrder }>(
      await request('/api/store/orders', { method: 'POST', body: JSON.stringify(input) }),
      'La commande n’a pas pu être enregistrée.',
    );
    return data.order;
  },

  async inquiry(input: InquiryInput): Promise<void> {
    await parse(await request('/api/store/inquiries', { method: 'POST', body: JSON.stringify(input) }), 'Envoi impossible.');
  },

  async track(reference: string, email: string): Promise<StoreOrder> {
    const query = new URLSearchParams({ reference, email });
    const data = await parse<{ order: StoreOrder }>(
      await request(`/api/store/orders/track?${query}`),
      'Commande introuvable.',
    );
    return data.order;
  },
};
