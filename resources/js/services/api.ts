import {
  Product,
  Customer,
  Opportunity,
  Quotation,
  CompanySettings,
  User,
  AuditLog,
  Role,
  Permission,
  TaxRate,
  FinanceOverview,
  FinanceSettings,
  PaymentMethod,
  PaymentTerm,
  DiscountRule,
} from '../types';

export interface AuthSession {
  user: User;
  role: Role | null;
  permissions: string[];
}

export interface DashboardPayload {
  scope: 'assigned' | 'team';
  kpis: {
    sales?: Record<string, number>;
    manager?: Record<string, unknown>;
    admin?: Record<string, number>;
  };
}

export interface StockFeedEntry {
  q: number;
  c: boolean;
}

export interface StockFeedPayload {
  available: boolean;
  at: string | null;
  stock: Record<string, StockFeedEntry>;
}

export interface StockPriceDifference {
  id: string;
  reference: string;
  title: string;
  image: string;
  currentTTC: number;
  sheetPrice: number;
  sheetPrix: number | null;
  sheetPrixFinal: number | null;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

class ApiService {
  onUnauthorized: (() => void) | null = null;

  private getXsrfToken(): string | null {
    const cookie = document.cookie
      .split('; ')
      .find(item => item.startsWith('XSRF-TOKEN='));

    return cookie ? decodeURIComponent(cookie.substring('XSRF-TOKEN='.length)) : null;
  }

  private async request(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');

    const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
    if (init.body && !isFormData) {
      headers.set('Content-Type', 'application/json');
    }

    const xsrfToken = this.getXsrfToken();
    if (xsrfToken) {
      headers.set('X-XSRF-TOKEN', xsrfToken);
    }

    const response = await fetch(path, {
      ...init,
      credentials: 'same-origin',
      headers,
    });

    if (response.status === 401 && path !== '/api/auth/me' && path !== '/api/auth/login' && path !== '/api/bootstrap') {
      this.onUnauthorized?.();
    }

    return response;
  }

  private async readJson(response: Response): Promise<any> {
    const text = await response.text();
    if (!text) return {};

    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  }

  private errorMessage(data: any, fallback: string): string {
    return data?.error || data?.message || data?.errors?.email?.[0] || fallback;
  }

  private async parse<T>(response: Response, fallback: string): Promise<T> {
    const data = await this.readJson(response);
    if (!response.ok) {
      throw new ApiError(this.errorMessage(data, fallback), response.status);
    }
    return data as T;
  }

  async getSession(): Promise<AuthSession | null> {
    const res = await this.request('/api/auth/me');
    if (res.status === 401 || res.status === 403) return null;
    return this.parse<AuthSession>(res, 'Impossible de vérifier la session.');
  }

  async getCurrentUser(): Promise<User | null> {
    const session = await this.getSession();
    return session?.user ?? null;
  }

  async login(email: string, password: string, remember = false): Promise<AuthSession> {
    await this.request('/sanctum/csrf-cookie');
    const res = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember }),
    });
    return this.parse<AuthSession>(res, 'Connexion impossible.');
  }

  async logout(): Promise<void> {
    const res = await this.request('/api/auth/logout', { method: 'POST' });
    if (!res.ok && res.status !== 401) {
      throw new ApiError('Déconnexion impossible.', res.status);
    }
  }

  async changePassword(currentPassword: string, password: string, passwordConfirmation: string): Promise<void> {
    const res = await this.request('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      }),
    });
    await this.parse(res, 'Impossible de modifier le mot de passe.');
  }

  async getProducts(): Promise<Product[]> {
    const res = await this.request('/api/products');
    return this.parse<Product[]>(res, 'Impossible de charger les produits.');
  }

  async getStockFeed(): Promise<StockFeedPayload> {
    const res = await this.request('/api/stock-feed');
    return this.parse<StockFeedPayload>(res, 'Impossible de lire le fichier stock.');
  }

  async getStockPriceDifferences(): Promise<{ available: boolean; at: string | null; items: StockPriceDifference[] }> {
    const res = await this.request('/api/stock-feed/price-differences');
    return this.parse(res, 'Impossible de comparer les prix avec le fichier stock.');
  }

  async applyStockPrices(productIds: string[]): Promise<{ updated: number }> {
    const res = await this.request('/api/stock-feed/apply-prices', {
      method: 'POST',
      body: JSON.stringify({ productIds }),
    });
    return this.parse(res, 'Impossible d’appliquer les prix du fichier stock.');
  }

  async createProduct(productData: Partial<Product>): Promise<Product> {
    const res = await this.request('/api/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
    return this.parse<Product>(res, 'Erreur lors de la création du produit');
  }

  async updateProduct(id: string, productData: Partial<Product>): Promise<Product> {
    const res = await this.request(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
    return this.parse<Product>(res, 'Erreur modification');
  }

  async deleteProduct(id: string): Promise<boolean> {
    const res = await this.request(`/api/products/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer le produit.');
    return true;
  }

  async importProducts(items: any[], duplicateStrategy: 'ignore' | 'update' | 'abort' = 'update'): Promise<{
    totalRows: number;
    importedCount: number;
    updatedCount: number;
    skippedCount?: number;
    errorsCount: number;
    errors: any[];
  }> {
    const res = await this.request('/api/products/import', {
      method: 'POST',
      body: JSON.stringify({ items, duplicateStrategy }),
    });
    return this.parse(res, "Erreur lors de l'import des produits.");
  }

  async getProductImportSchema(): Promise<{
    fields: Array<{
      key: string;
      label: string;
      required: boolean;
      type: string;
      aliases: string[];
    }>;
    required: string[];
    maxRows: number;
    maxFileBytes: number;
    allowedExtensions: string[];
  }> {
    const res = await this.request('/api/products/import/schema');
    return this.parse(res, "Impossible de charger le schéma d'import.");
  }

  async downloadProductImportTemplate(format: 'xlsx' | 'csv' = 'xlsx'): Promise<void> {
    const res = await this.request(`/api/products/import/template?format=${format}`);
    if (!res.ok) {
      const data = await this.readJson(res);
      throw new ApiError(this.errorMessage(data, 'Impossible de télécharger le modèle.'), res.status);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `modele_import_produits_divanya.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async parseProductImport(file: File): Promise<{
    importId: string;
    filename: string;
    headers: string[];
    totalRows: number;
    sampleRows: Record<string, unknown>[];
    suggestedMapping: Record<string, string | null>;
    mappingConfidence: Record<string, string>;
  }> {
    const form = new FormData();
    form.append('file', file);
    const res = await this.request('/api/products/import/parse', {
      method: 'POST',
      body: form,
    });
    return this.parse(res, 'Impossible de lire le fichier importé.');
  }

  async previewProductImport(
    importId: string,
    mapping: Record<string, string | null>,
    duplicateStrategy: 'ignore' | 'update' | 'abort',
  ): Promise<{
    importId: string;
    filename: string;
    totalRows: number;
    validCount: number;
    warningCount: number;
    errorCount: number;
    createCount: number;
    updateCount: number;
    skipCount: number;
    duplicateStrategy: string;
    canImport: boolean;
    blockingErrors: string[];
    warnings: string[];
    preview: Array<Record<string, unknown>>;
    errors: Array<Record<string, unknown>>;
  }> {
    const res = await this.request(`/api/products/import/${importId}/preview`, {
      method: 'POST',
      body: JSON.stringify({ mapping, duplicateStrategy }),
    });
    return this.parse(res, 'Impossible de valider le mapping.');
  }

  async confirmProductImport(
    importId: string,
    mapping: Record<string, string | null>,
    duplicateStrategy: 'ignore' | 'update' | 'abort',
  ): Promise<{
    importId: string;
    status: string;
    filename: string;
    totalRows: number;
    createdCount: number;
    updatedCount: number;
    skippedCount: number;
    errorCount: number;
    warningCount: number;
    errors: Array<Record<string, unknown>>;
    hasErrorReport: boolean;
  }> {
    const res = await this.request(`/api/products/import/${importId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ mapping, duplicateStrategy }),
    });
    return this.parse(res, "Erreur lors de la confirmation de l'import.");
  }

  async downloadProductImportErrors(importId: string): Promise<void> {
    const res = await this.request(`/api/products/import/${importId}/errors`);
    if (!res.ok) {
      const data = await this.readJson(res);
      throw new ApiError(this.errorMessage(data, "Impossible de télécharger le rapport d'erreurs."), res.status);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport_erreurs_import_${importId}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async getCustomers(): Promise<Customer[]> {
    const res = await this.request('/api/customers');
    return this.parse<Customer[]>(res, 'Impossible de charger les clients.');
  }

  async createCustomer(custData: Partial<Customer>): Promise<Customer> {
    const res = await this.request('/api/customers', {
      method: 'POST',
      body: JSON.stringify(custData),
    });
    return this.parse<Customer>(res, 'Erreur création client');
  }

  async updateCustomer(id: string, custData: Partial<Customer>): Promise<Customer> {
    const res = await this.request(`/api/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(custData),
    });
    return this.parse<Customer>(res, 'Impossible de modifier le client.');
  }

  async deleteCustomer(id: string): Promise<boolean> {
    const res = await this.request(`/api/customers/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer le client.');
    return true;
  }

  async getOpportunities(): Promise<Opportunity[]> {
    const res = await this.request('/api/opportunities');
    return this.parse<Opportunity[]>(res, 'Impossible de charger les opportunités.');
  }

  async createOpportunity(oppData: Partial<Opportunity>): Promise<Opportunity> {
    const res = await this.request('/api/opportunities', {
      method: 'POST',
      body: JSON.stringify(oppData),
    });
    return this.parse<Opportunity>(res, "Impossible de créer l'opportunité.");
  }

  async updateOpportunity(id: string, oppData: Partial<Opportunity>): Promise<Opportunity> {
    const res = await this.request(`/api/opportunities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(oppData),
    });
    return this.parse<Opportunity>(res, "Impossible de modifier l'opportunité.");
  }

  async addOpportunityActivity(id: string, activity: { type: string; title: string; description: string }): Promise<Opportunity> {
    const res = await this.request(`/api/opportunities/${id}/activity`, {
      method: 'POST',
      body: JSON.stringify(activity),
    });
    return this.parse<Opportunity>(res, "Impossible d'ajouter l'activité.");
  }

  async duplicateOpportunity(id: string): Promise<Opportunity> {
    const res = await this.request(`/api/opportunities/${id}/duplicate`, { method: 'POST' });
    return this.parse<Opportunity>(res, "Impossible de dupliquer l'opportunité.");
  }

  async archiveOpportunity(id: string): Promise<Opportunity> {
    const res = await this.request(`/api/opportunities/${id}/archive`, { method: 'POST' });
    return this.parse<Opportunity>(res, "Impossible d'archiver l'opportunité.");
  }

  async deleteOpportunity(id: string): Promise<boolean> {
    const res = await this.request(`/api/opportunities/${id}`, { method: 'DELETE' });
    await this.parse(res, "Impossible de supprimer l'opportunité.");
    return true;
  }

  async getQuotations(): Promise<Quotation[]> {
    const res = await this.request('/api/quotations');
    return this.parse<Quotation[]>(res, 'Impossible de charger les devis.');
  }

  async getQuotation(id: string): Promise<Quotation> {
    const res = await this.request(`/api/quotations/${encodeURIComponent(id)}`);
    return this.parse<Quotation>(res, 'Impossible de charger le devis.');
  }

  async getQuotationUpdates(since?: string): Promise<{ quotations: Quotation[]; serverTime: string }> {
    const qs = since ? `?since=${encodeURIComponent(since)}` : '';
    const res = await this.request(`/api/quotations/updates${qs}`);
    return this.parse(res, 'Impossible de synchroniser les devis.');
  }

  async getPublicQuotation(token: string): Promise<{ quotation: Quotation; companySettings: CompanySettings }> {
    const res = await this.request(`/api/quotations/public/${token}`);
    return this.parse(res, 'Ce lien de devis est invalide ou a été révoqué.');
  }

  async createQuotation(data: any): Promise<Quotation> {
    const res = await this.request('/api/quotations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return this.parse<Quotation>(res, 'Erreur création devis');
  }

  async updateQuotation(id: string, data: any): Promise<Quotation> {
    const res = await this.request(`/api/quotations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return this.parse<Quotation>(res, 'Impossible de modifier le devis.');
  }

  async duplicateQuotation(id: string): Promise<Quotation> {
    const res = await this.request(`/api/quotations/${id}/duplicate`, { method: 'POST' });
    return this.parse<Quotation>(res, 'Impossible de dupliquer le devis.');
  }

  async deleteQuotation(id: string): Promise<boolean> {
    const res = await this.request(`/api/quotations/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer le devis.');
    return true;
  }

  async togglePublicLink(id: string, enabled?: boolean): Promise<{ publicLinkEnabled: boolean; publicToken: string }> {
    const res = await this.request(`/api/quotations/${id}/public-link`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
    return this.parse(res, 'Impossible de modifier le lien public.');
  }

  async shareQuotation(id: string): Promise<{
    publicUrl: string;
    whatsappUrl: string;
    message: string;
    phoneNormalized: string | null;
    phoneValid: boolean;
    publicToken: string;
    publicLinkEnabled: boolean;
    status: string;
    statusChanged?: boolean;
  }> {
    const res = await this.request(`/api/quotations/${id}/share`, { method: 'POST' });
    return this.parse(res, 'Impossible de préparer le partage WhatsApp.');
  }

  async acceptPublicQuotation(token: string): Promise<{ success: boolean; clientStatus: string; quotation: Quotation }> {
    const res = await this.request(`/api/quotations/public/${token}/accept`, { method: 'POST' });
    return this.parse(res, 'Impossible d’accepter ce devis.');
  }

  async rejectPublicQuotation(
    token: string,
    reason?: string
  ): Promise<{ success: boolean; clientStatus: string; quotation: Quotation }> {
    const res = await this.request(`/api/quotations/public/${token}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || null }),
    });
    return this.parse(res, 'Impossible de refuser ce devis.');
  }

  async getSettings(): Promise<CompanySettings> {
    const res = await this.request('/api/settings');
    return this.parse<CompanySettings>(res, 'Impossible de charger les paramètres.');
  }

  async updateSettings(settings: Partial<CompanySettings>): Promise<CompanySettings> {
    const res = await this.request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    return this.parse<CompanySettings>(res, 'Impossible de mettre à jour les paramètres.');
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await this.request('/api/audit-logs');
    return this.parse<AuditLog[]>(res, "Impossible de charger le journal d'audit.");
  }

  async getUsers(): Promise<User[]> {
    const res = await this.request('/api/users');
    return this.parse<User[]>(res, 'Impossible de charger les utilisateurs.');
  }

  async createUser(userData: Partial<User> & { password?: string; roleId?: number }): Promise<User> {
    const res = await this.request('/api/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return this.parse<User>(res, "Impossible de créer l'utilisateur.");
  }

  async updateUser(id: string, userData: Partial<User> & { password?: string; roleId?: number }): Promise<User> {
    const res = await this.request(`/api/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
    return this.parse<User>(res, "Impossible de modifier l'utilisateur.");
  }

  async deleteUser(id: string): Promise<boolean> {
    const res = await this.request(`/api/users/${id}`, { method: 'DELETE' });
    await this.parse(res, "Impossible de supprimer l'utilisateur.");
    return true;
  }

  async getDashboard(): Promise<DashboardPayload> {
    const res = await this.request('/api/dashboard');
    return this.parse<DashboardPayload>(res, 'Impossible de charger le tableau de bord.');
  }

  async getBootstrap(): Promise<{
    user: User;
    role: Role | null;
    permissions: string[];
    products: Product[];
    customers: Customer[];
    opportunities: Opportunity[];
    quotations: Quotation[];
    settings: CompanySettings;
    dashboard: DashboardPayload | null;
    users: User[];
    auditLogs: AuditLog[];
  } | null> {
    const res = await this.request('/api/bootstrap');
    if (res.status === 401 || res.status === 403) return null;
    return this.parse(res, 'Impossible de charger les données de démarrage.');
  }

  async getRoles(): Promise<{ roles: Role[]; modules: Record<string, string> }> {
    const res = await this.request('/api/roles');
    return this.parse(res, 'Impossible de charger les rôles.');
  }

  async createRole(data: { name: string; slug?: string; description?: string; permissions?: number[] }): Promise<Role> {
    const res = await this.request('/api/roles', { method: 'POST', body: JSON.stringify(data) });
    return this.parse(res, 'Impossible de créer le rôle.');
  }

  async updateRole(id: number, data: { name?: string; slug?: string; description?: string; status?: string; permissions?: number[] }): Promise<Role> {
    const res = await this.request(`/api/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    return this.parse(res, 'Impossible de modifier le rôle.');
  }

  async deleteRole(id: number): Promise<void> {
    const res = await this.request(`/api/roles/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer le rôle.');
  }

  async getPermissions(): Promise<{
    permissions: Permission[];
    grouped: Record<string, Permission[]>;
    modules: Record<string, string>;
  }> {
    const res = await this.request('/api/permissions');
    return this.parse(res, 'Impossible de charger les permissions.');
  }

  async createPermission(data: Partial<Permission>): Promise<Permission> {
    const res = await this.request('/api/permissions', { method: 'POST', body: JSON.stringify(data) });
    return this.parse(res, 'Impossible de créer la permission.');
  }

  async updatePermission(id: number, data: Partial<Permission>): Promise<Permission> {
    const res = await this.request(`/api/permissions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    return this.parse(res, 'Impossible de modifier la permission.');
  }

  async deletePermission(id: number): Promise<void> {
    const res = await this.request(`/api/permissions/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer la permission.');
  }

  async getTaxRates(): Promise<TaxRate[]> {
    const res = await this.request('/api/tax-rates');
    return this.parse(res, 'Impossible de charger les taux de TVA.');
  }

  async createTaxRate(data: Partial<TaxRate>): Promise<TaxRate> {
    const res = await this.request('/api/tax-rates', {
      method: 'POST',
      body: JSON.stringify({ ...data, isDefault: data.isDefault }),
    });
    return this.parse(res, 'Impossible de créer le taux de TVA.');
  }

  async updateTaxRate(id: number, data: Partial<TaxRate>): Promise<TaxRate> {
    const res = await this.request(`/api/tax-rates/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...data, isDefault: data.isDefault }),
    });
    return this.parse(res, 'Impossible de modifier le taux de TVA.');
  }

  async deleteTaxRate(id: number): Promise<void> {
    const res = await this.request(`/api/tax-rates/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer le taux de TVA.');
  }

  async getFinanceOverview(): Promise<FinanceOverview> {
    const res = await this.request('/api/finance');
    return this.parse(res, 'Impossible de charger la configuration Finance.');
  }

  async updateFinanceSettings(data: Partial<FinanceSettings>): Promise<{ settings: FinanceSettings }> {
    const res = await this.request('/api/finance/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible d’enregistrer la configuration Finance.');
  }

  async createPaymentMethod(data: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const res = await this.request('/api/finance/payment-methods', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible de créer le mode de paiement.');
  }

  async updatePaymentMethod(id: number, data: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const res = await this.request(`/api/finance/payment-methods/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible de modifier le mode de paiement.');
  }

  async deletePaymentMethod(id: number): Promise<void> {
    const res = await this.request(`/api/finance/payment-methods/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer le mode de paiement.');
  }

  async createPaymentTerm(data: Partial<PaymentTerm>): Promise<PaymentTerm> {
    const res = await this.request('/api/finance/payment-terms', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible de créer les conditions de paiement.');
  }

  async updatePaymentTerm(id: number, data: Partial<PaymentTerm>): Promise<PaymentTerm> {
    const res = await this.request(`/api/finance/payment-terms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible de modifier les conditions de paiement.');
  }

  async deletePaymentTerm(id: number): Promise<void> {
    const res = await this.request(`/api/finance/payment-terms/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer les conditions de paiement.');
  }

  async createDiscountRule(data: Partial<DiscountRule>): Promise<DiscountRule> {
    const res = await this.request('/api/finance/discount-rules', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible de créer la règle de remise.');
  }

  async updateDiscountRule(id: number, data: Partial<DiscountRule>): Promise<DiscountRule> {
    const res = await this.request(`/api/finance/discount-rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return this.parse(res, 'Impossible de modifier la règle de remise.');
  }

  async deleteDiscountRule(id: number): Promise<void> {
    const res = await this.request(`/api/finance/discount-rules/${id}`, { method: 'DELETE' });
    await this.parse(res, 'Impossible de supprimer la règle de remise.');
  }
}

export const api = new ApiService();
