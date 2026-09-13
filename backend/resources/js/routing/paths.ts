import type { NavigationSection } from '../context/AppContext';

/** Canonical frontend paths (French slugs for business modules). */
export const paths = {
  dashboard: '/',
  customers: '/clients',
  products: '/produits',
  opportunities: '/opportunites',
  quotations: '/devis',
  quotationsCreate: '/devis/nouveau',
  quotation: (reference: string) => `/devis/${encodeURIComponent(reference)}`,
  quotationEdit: (reference: string) => `/devis/${encodeURIComponent(reference)}/edit`,
  users: '/users',
  usersCreate: '/users/create',
  user: (id: string | number) => `/users/${id}`,
  userEdit: (id: string | number) => `/users/${id}/edit`,
  roles: '/roles',
  rolesCreate: '/roles/create',
  role: (id: string | number) => `/roles/${id}`,
  roleEdit: (id: string | number) => `/roles/${id}/edit`,
  permissions: '/permissions',
  finance: '/finance',
  financeTab: (tab: FinancePathTab) => `/finance/${tab}`,
  company: '/entreprise',
  appearance: '/apparence',
  audit: '/audit',
  publicQuote: (token: string) => `/quote/public/${token}`,
} as const;

export type FinancePathTab = 'taxes' | 'tarifs' | 'remises' | 'paiements' | 'conditions';

export const FINANCE_TAB_TO_INTERNAL: Record<FinancePathTab, string> = {
  taxes: 'taxes',
  tarifs: 'pricing',
  remises: 'discounts',
  paiements: 'payments',
  conditions: 'conditions',
};

export const FINANCE_INTERNAL_TO_PATH: Record<string, FinancePathTab> = {
  taxes: 'taxes',
  pricing: 'tarifs',
  discounts: 'remises',
  payments: 'paiements',
  conditions: 'conditions',
};

export const SECTION_PATHS: Record<NavigationSection, string> = {
  dashboard: paths.dashboard,
  customers: paths.customers,
  products: paths.products,
  opportunities: paths.opportunities,
  quotations: paths.quotations,
  users: paths.users,
  roles: paths.roles,
  permissions: paths.permissions,
  finance: paths.finance,
  settings: paths.company,
  appearance: paths.appearance,
  audit: paths.audit,
};

export const SECTION_PERMISSIONS: Record<
  NavigationSection,
  { anyOf: string[] }
> = {
  dashboard: { anyOf: ['dashboard.read'] },
  customers: { anyOf: ['customers.read', 'customers.read_assigned'] },
  products: { anyOf: ['products.read'] },
  opportunities: { anyOf: ['opportunities.read', 'opportunities.read_assigned'] },
  quotations: { anyOf: ['quotations.read', 'quotations.read_assigned'] },
  users: { anyOf: ['users.read'] },
  roles: { anyOf: ['roles.read'] },
  permissions: { anyOf: ['permissions.read'] },
  finance: { anyOf: ['finance.read', 'tax_rates.read', 'settings.read'] },
  settings: { anyOf: ['settings.read'] },
  appearance: { anyOf: ['settings.read'] },
  audit: { anyOf: ['audit.read'] },
};

/** Resolve sidebar section from the current pathname. */
export function sectionFromPathname(pathname: string): NavigationSection | null {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '') return 'dashboard';
  if (path === '/clients' || path.startsWith('/clients/')) return 'customers';
  if (path === '/produits' || path.startsWith('/produits/')) return 'products';
  if (path === '/opportunites' || path.startsWith('/opportunites/')) return 'opportunities';
  if (path === '/devis' || path.startsWith('/devis/')) return 'quotations';
  if (path === '/users' || path.startsWith('/users/')) return 'users';
  if (path === '/roles' || path.startsWith('/roles/')) return 'roles';
  if (path === '/permissions' || path.startsWith('/permissions/')) return 'permissions';
  if (path === '/finance' || path.startsWith('/finance/')) return 'finance';
  if (path === '/entreprise' || path.startsWith('/entreprise/')) return 'settings';
  if (path === '/apparence' || path.startsWith('/apparence/')) return 'appearance';
  if (path === '/audit' || path.startsWith('/audit/')) return 'audit';

  return null;
}

export function isQuotationBuilderPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/devis/nouveau') return true;
  if (path === '/devis') return false;
  return /^\/devis\/[^/]+(?:\/edit)?$/.test(path);
}
