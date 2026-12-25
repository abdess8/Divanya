import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Product,
  Customer,
  Opportunity,
  Quotation,
  CompanySettings,
  User,
  AuditLog,
  RoleSlug,
  QuotationVisualMode,
} from '../types';
import { fetchQuotationPdfFile, sendPdfOnWhatsApp } from '../lib/quotationWhatsAppPdf';
import { api, DashboardPayload } from '../services/api';
import { INITIAL_COMPANY_SETTINGS } from '../data/initialData';
import {
  SECTION_PATHS,
  isQuotationBuilderPath,
  paths,
  sectionFromPathname,
} from '../routing/paths';

export type NavigationSection =
  | 'dashboard'
  | 'products'
  | 'opportunities'
  | 'quotations'
  | 'customers'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'finance'
  | 'settings'
  | 'appearance'
  | 'audit';

interface AppContextType {
  currentUser: User | null;
  currentRole: RoleSlug;
  permissions: string[];
  dashboard: DashboardPayload | null;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  activeSection: NavigationSection;
  setActiveSection: (section: NavigationSection) => void;
  
  // Data
  products: Product[];
  customers: Customer[];
  opportunities: Opportunity[];
  quotations: Quotation[];
  companySettings: CompanySettings;
  users: User[];
  auditLogs: AuditLog[];
  isLoading: boolean;

  // Actions
  refreshAllData: () => Promise<void>;
  createProduct: (data: Partial<Product>) => Promise<Product>;
  updateProduct: (id: string, data: Partial<Product>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  importProducts: (items: any[]) => Promise<any>;

  createCustomer: (data: Partial<Customer>) => Promise<Customer>;
  updateCustomer: (id: string, data: Partial<Customer>) => Promise<Customer>;
  deleteCustomer: (id: string) => Promise<void>;

  createOpportunity: (data: Partial<Opportunity>) => Promise<Opportunity>;
  updateOpportunity: (id: string, data: Partial<Opportunity>) => Promise<Opportunity>;
  deleteOpportunity: (id: string) => Promise<void>;
  duplicateOpportunity: (id: string) => Promise<Opportunity>;
  addOpportunityActivity: (id: string, activity: { type: string; title: string; description: string }) => Promise<Opportunity>;
  archiveOpportunity: (id: string) => Promise<Opportunity>;

  createQuotation: (data: any) => Promise<Quotation>;
  updateQuotation: (id: string, data: any) => Promise<Quotation>;
  duplicateQuotation: (id: string) => Promise<Quotation>;
  deleteQuotation: (id: string) => Promise<void>;
  togglePublicLink: (id: string, enabled?: boolean) => Promise<any>;
  /** Apply server quotation fields into local CRM state (e.g. after WhatsApp share). */
  patchQuotationLocal: (id: string, patch: Partial<Quotation>) => void;
  /** Share via WhatsApp: prepares payload, opens WA, syncs Envoyé status from backend. */
  shareQuotationWhatsApp: (id: string) => Promise<{
    publicUrl: string;
    whatsappUrl: string;
    message: string;
    phoneNormalized: string | null;
    phoneValid: boolean;
    publicToken: string;
    publicLinkEnabled: boolean;
    status: string;
    statusChanged?: boolean;
  }>;

  updateSettings: (data: Partial<CompanySettings>) => Promise<void>;
  createUser: (data: Partial<User> & { password?: string; roleId?: number }) => Promise<User>;
  updateUser: (id: string, data: Partial<User> & { password?: string; roleId?: number }) => Promise<User>;
  deleteUser: (id: string) => Promise<void>;

  // UI state for Quotation Flow
  activeQuotationForPreview: Quotation | null;
  previewQuotation: Quotation | null;
  openPreview: (quotation: Quotation) => void;
  closePreview: () => void;

  globalSearch: string;
  setGlobalSearch: (term: string) => void;

  isBuilderOpen: boolean;
  editingQuotation: Quotation | null;
  syncQuotations: (incoming: Quotation[]) => void;
  prepareBuilder: (quotation: Quotation | null) => void;
  openBuilder: (quotationToEdit?: Quotation, prefilledOpportunity?: Opportunity, customerId?: string) => void;
  closeBuilder: () => void;

  isImportModalOpen: boolean;
  setIsImportModalOpen: (open: boolean) => void;

  selectedProductForDetail: Product | null;
  setSelectedProductForDetail: (prod: Product | null) => void;

  // Toast notifications
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  setToast: React.Dispatch<React.SetStateAction<{ message: string; type: 'success' | 'error' | 'info' } | null>>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Theme support (light / dark)
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;

  // Public quote viewer state
  publicQuoteToken: string | null;
  setPublicQuoteToken: (token: string | null) => void;

  // Quotation visual mode state ('standard' | 'luxury')
  quotationVisualMode: QuotationVisualMode;
  setQuotationVisualMode: (mode: QuotationVisualMode) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentRole, setCurrentRole] = useState<RoleSlug>('sales');
  const [permissions, setPermissions] = useState<string[]>([]);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const activeSection: NavigationSection =
    sectionFromPathname(location.pathname) ?? 'dashboard';
  const isBuilderOpen = isQuotationBuilderPath(location.pathname);

  // Collections
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(INITIAL_COMPANY_SETTINGS);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Modals & Navigation
  const [activeQuotationForPreview, setActiveQuotationForPreview] = useState<Quotation | null>(null);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<Product | null>(null);

  const setActiveSection = useCallback(
    (section: NavigationSection) => {
      navigate(SECTION_PATHS[section]);
    },
    [navigate]
  );

  const prepareBuilder = useCallback((quotation: Quotation | null) => {
    setEditingQuotation(quotation);
  }, []);

  // Public Quote Token detection
  const [publicQuoteToken, setPublicQuoteToken] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Theme state: defaults to 'light' per user request
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('divanya_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('divanya_theme', newTheme);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  // Quotation Visual Mode ('standard' | 'luxury')
  const [quotationVisualMode, setQuotationVisualModeState] = useState<QuotationVisualMode>(() => {
    try {
      const saved = localStorage.getItem('divanya_quote_mode');
      if (saved === 'standard' || saved === 'luxury') return saved;
    } catch {
      // ignore
    }
    return 'luxury';
  });

  const setQuotationVisualMode = (mode: QuotationVisualMode) => {
    setQuotationVisualModeState(mode);
    try {
      localStorage.setItem('divanya_quote_mode', mode);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('divanya_theme', theme);
    } catch {
      // ignore
    }
    const root = document.documentElement;
    const body = document.body;
    if (theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      body.classList.add('light');
      body.classList.remove('dark');
      body.setAttribute('data-theme', 'light');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
      root.setAttribute('data-theme', 'dark');
      body.classList.add('dark');
      body.classList.remove('light');
      body.setAttribute('data-theme', 'dark');
    }
  }, [theme]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  // Check URL for public token on mount
  useEffect(() => {
    const handleHashOrPath = () => {
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      if (hash.startsWith('#/quote/public/')) {
        setPublicQuoteToken(hash.replace('#/quote/public/', ''));
      } else if (pathname.startsWith('/quote/public/')) {
        setPublicQuoteToken(pathname.replace('/quote/public/', ''));
      } else if (hash.startsWith('#quote-')) {
        setPublicQuoteToken(hash.replace('#quote-', ''));
      }
    };
    handleHashOrPath();
    window.addEventListener('hashchange', handleHashOrPath);
    return () => window.removeEventListener('hashchange', handleHashOrPath);
  }, []);

  const clearSessionState = () => {
    setCurrentUser(null);
    setCurrentRole('sales');
    setPermissions([]);
    setDashboard(null);
    setEditingQuotation(null);
    setProducts([]);
    setCustomers([]);
    setOpportunities([]);
    setQuotations([]);
    setUsers([]);
    setAuditLogs([]);
  };

  const applyBootstrap = (boot: NonNullable<Awaited<ReturnType<typeof api.getBootstrap>>>) => {
    setProducts(boot.products);
    setCustomers(boot.customers);
    setOpportunities(boot.opportunities);
    setQuotations(boot.quotations);
    setCompanySettings({
      ...boot.settings,
      logoUrl:
        !boot.settings.logoUrl || String(boot.settings.logoUrl).includes('WhatsApp Image 2026-09-03 at 11.17.35')
          ? '/divanya-logo-transparent.png'
          : boot.settings.logoUrl,
      showroomImage:
        !boot.settings.showroomImage ||
        String(boot.settings.showroomImage).includes('divanya-showroom-facade')
          ? '/showroom-facade.jpg'
          : boot.settings.showroomImage,
      defaultQuotationMode: 'luxury',
    });
    setDashboard(boot.dashboard);
    setUsers(boot.users ?? []);
    setAuditLogs(boot.auditLogs ?? []);
  };

  const refreshAllData = async (_effectivePermissions?: string[], _roleSlug?: RoleSlug) => {
    const boot = await api.getBootstrap();
    if (!boot) {
      clearSessionState();
      return;
    }
    applyBootstrap(boot);
  };

  useEffect(() => {
    api.onUnauthorized = () => {
      clearSessionState();
    };
    return () => {
      api.onUnauthorized = null;
    };
  }, []);

  useEffect(() => {
    const initializeAuthentication = async () => {
      try {
        const boot = await api.getBootstrap();
        if (!boot) return;

        setCurrentUser(boot.user);
        setCurrentRole((boot.role?.slug as RoleSlug) ?? boot.user.role);
        setPermissions(boot.permissions ?? []);
        applyBootstrap(boot);
      } catch (err) {
        console.error('Failed to restore the authenticated session:', err);
        clearSessionState();
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuthentication();
  }, []);

  const login = async (email: string, password: string, remember = false) => {
    setIsLoading(true);
    try {
      const session = await api.login(email, password, remember);
      setCurrentUser(session.user);
      setCurrentRole(session.role?.slug ?? session.user.role);
      setPermissions(session.permissions ?? []);
      const boot = await api.getBootstrap();
      if (boot) {
        applyBootstrap(boot);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      clearSessionState();
    }
  };

  const withErrorToast = async <T,>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Une erreur est survenue', 'error');
      throw error;
    }
  };

  // Product actions
  const createProduct = async (data: Partial<Product>) => withErrorToast(async () => {
    const created = await api.createProduct(data);
    setProducts(prev => [created, ...prev]);
    showToast(`Produit ${created.reference} créé avec succès`);
    return created;
  });

  const updateProduct = async (id: string, data: Partial<Product>) => withErrorToast(async () => {
    const updated = await api.updateProduct(id, data);
    setProducts(prev => prev.map(p => p.id === id ? updated : p));
    showToast(`Produit ${updated.reference} mis à jour`);
    return updated;
  });

  const deleteProduct = async (id: string) => {
    await withErrorToast(async () => {
      await api.deleteProduct(id);
      setProducts(prev => prev.filter(p => p.id !== id));
      showToast('Produit supprimé avec succès.');
    });
  };

  const importProducts = async (items: any[]) => withErrorToast(async () => {
    const result = await api.importProducts(items);
    await refreshAllData();
    showToast(`${result.importedCount} produits importés, ${result.updatedCount} mis à jour`, 'success');
    return result;
  });

  // Customer actions
  const createCustomer = async (data: Partial<Customer>) => withErrorToast(async () => {
    const created = await api.createCustomer(data);
    setCustomers(prev => [created, ...prev]);
    showToast(`Client ${created.companyName} ajouté`);
    return created;
  });

  const updateCustomer = async (id: string, data: Partial<Customer>) => withErrorToast(async () => {
    const updated = await api.updateCustomer(id, data);
    setCustomers(prev => prev.map(c => c.id === id ? updated : c));
    // Les devis déjà chargés portent une copie du client : elle doit suivre la modification.
    const withClient = (q: Quotation): Quotation => (q.customerId === id ? { ...q, customer: updated } : q);
    setQuotations(prev => prev.map(withClient));
    setActiveQuotationForPreview(prev => (prev ? withClient(prev) : prev));
    setEditingQuotation(prev => (prev ? withClient(prev) : prev));
    showToast(`Client ${updated.companyName} mis à jour`);
    return updated;
  });

  const deleteCustomer = async (id: string) => {
    await withErrorToast(async () => {
      await api.deleteCustomer(id);
      setCustomers(prev => prev.filter(c => c.id !== id));
      showToast('Client supprimé avec succès.');
    });
  };

  // Opportunity actions
  const createOpportunity = async (data: Partial<Opportunity>) => withErrorToast(async () => {
    const created = await api.createOpportunity(data);
    setOpportunities(prev => [created, ...prev]);
    showToast(`Opportunité "${created.title}" créée`);
    return created;
  });

  const updateOpportunity = async (id: string, data: Partial<Opportunity>) => withErrorToast(async () => {
    const updated = await api.updateOpportunity(id, data);
    setOpportunities(prev => prev.map(o => o.id === id ? updated : o));
    showToast(`Opportunité mise à jour (${updated.status})`);
    return updated;
  });

  const deleteOpportunity = async (id: string) => {
    await withErrorToast(async () => {
      await api.deleteOpportunity(id);
      setOpportunities(prev => prev.filter(o => o.id !== id));
      showToast('Opportunité supprimée avec succès.');
    });
  };

  const duplicateOpportunity = async (id: string) => withErrorToast(async () => {
    const duplicated = await api.duplicateOpportunity(id);
    setOpportunities(prev => [duplicated, ...prev]);
    showToast(`Opportunité dupliquée : "${duplicated.title}"`);
    return duplicated;
  });

  const addOpportunityActivity = async (id: string, activity: { type: string; title: string; description: string }) => withErrorToast(async () => {
    const updated = await api.addOpportunityActivity(id, activity);
    setOpportunities(prev => prev.map(o => o.id === id ? updated : o));
    showToast('Activité enregistrée');
    return updated;
  });

  const archiveOpportunity = async (id: string) => withErrorToast(async () => {
    const updated = await api.archiveOpportunity(id);
    setOpportunities(prev => prev.map(o => o.id === id ? updated : o));
    showToast(updated.archived ? 'Opportunité archivée' : 'Opportunité restaurée');
    return updated;
  });

  // Quotation actions
  const createQuotation = async (data: any) => withErrorToast(async () => {
    const created = await api.createQuotation(data);
    setQuotations(prev => [created, ...prev]);
    showToast(`Devis ${created.quotationNumber} généré avec succès`);
    return created;
  });

  const updateQuotation = async (id: string, data: any) => withErrorToast(async () => {
    const updated = await api.updateQuotation(id, data);
    setQuotations(prev => prev.map(q => q.id === id ? updated : q));
    showToast(`Devis ${updated.quotationNumber} mis à jour`);
    return updated;
  });

  const duplicateQuotation = async (id: string) => withErrorToast(async () => {
    const duplicated = await api.duplicateQuotation(id);
    setQuotations(prev => [duplicated, ...prev]);
    showToast(`Devis dupliqué : ${duplicated.quotationNumber}`);
    return duplicated;
  });

  const deleteQuotation = async (id: string) => {
    await withErrorToast(async () => {
      await api.deleteQuotation(id);
      setQuotations(prev => prev.filter(q => q.id !== id));
      showToast('Devis supprimé avec succès.');
    });
  };

  const togglePublicLink = async (id: string, enabled?: boolean) => withErrorToast(async () => {
    const res = await api.togglePublicLink(id, enabled);
    setQuotations(prev => prev.map(q => q.id === id ? { ...q, ...res } : q));
    if (res.publicLinkEnabled) {
      showToast('Lien public de partage activé');
    } else {
      showToast('Lien public désactivé');
    }
    return res;
  });

  const patchQuotationLocal = useCallback((id: string, patch: Partial<Quotation>) => {
    setQuotations(prev => prev.map(q => (q.id === id ? { ...q, ...patch } : q)));
    setActiveQuotationForPreview(prev => (prev?.id === id ? { ...prev, ...patch } : prev));
    setEditingQuotation(prev => (prev?.id === id ? { ...prev, ...patch } : prev));
  }, []);

  const shareQuotationWhatsApp = async (id: string) => withErrorToast(async () => {
    const known =
      quotations.find(q => q.id === id) ||
      (activeQuotationForPreview?.id === id ? activeQuotationForPreview : null) ||
      (editingQuotation?.id === id ? editingQuotation : null);

    // PDF et message préparés en parallèle pour garder le geste de l'utilisateur « frais ».
    const [payload, file] = await Promise.all([
      api.shareQuotation(id),
      fetchQuotationPdfFile({ id, quotationNumber: known?.quotationNumber || '' }),
    ]);

    // Persist backend status into CRM state.
    if (payload.status) {
      patchQuotationLocal(id, {
        status: payload.status as Quotation['status'],
        publicLinkEnabled: payload.publicLinkEnabled,
        publicToken: payload.publicToken,
      });
    }

    const result = await sendPdfOnWhatsApp({
      file,
      message: payload.message,
      whatsappUrl: payload.whatsappUrl,
      phone: payload.phoneNormalized || null,
      clientName: known?.customer?.contactName || known?.customer?.companyName || 'Client',
    });

    if (result === 'shared') {
      showToast('Devis PDF envoyé sur WhatsApp');
    } else if (result === 'cancelled') {
      showToast('Fenêtre fermée : le PDF n’a pas été envoyé.', 'info');
    } else {
      showToast('Glissez le PDF dans la discussion WhatsApp : le texte reste dessous, envoyez une seule fois.', 'info');
    }

    // Sur téléphone le contact est choisi dans WhatsApp : pas d'alerte « numéro invalide ».
    return { ...payload, phoneValid: payload.phoneValid || result === 'shared' || result === 'cancelled' };
  });

  /** Intègre des devis à jour du serveur (et leurs clients) dans l'état de l'application. */
  const syncQuotations = useCallback((incoming: Quotation[]) => {
    if (!incoming.length) return;
    // Les clients créés ailleurs (demande du site, autre appareil) arrivent avec leur devis :
    // sans eux, « Modifier » ne retrouverait pas le bon client.
    setCustomers(prev => {
      const map = new Map(prev.map(c => [c.id, c]));
      const added: Customer[] = [];
      for (const { customer } of incoming) {
        if (!customer?.id) continue;
        if (!map.has(customer.id)) added.push(customer);
        map.set(customer.id, customer);
      }
      return [...added.map(c => map.get(c.id)!), ...prev.map(c => map.get(c.id)!)];
    });
    setQuotations(prev => {
      const map = new Map(prev.map(q => [q.id, q]));
      for (const q of incoming) {
        map.set(q.id, { ...(map.get(q.id) || {}), ...q });
      }
      // Même ordre que le chargement initial (latest() = date de création décroissante) :
      // le dernier devis créé reste en haut, même si un ancien devis vient d'être modifié.
      return Array.from(map.values()).sort((a, b) =>
        String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
      );
    });
    setActiveQuotationForPreview(prev => {
      if (!prev) return prev;
      const updated = incoming.find(q => q.id === prev.id);
      return updated ? { ...prev, ...updated } : prev;
    });
    setEditingQuotation(prev => {
      if (!prev) return prev;
      const updated = incoming.find(q => q.id === prev.id);
      return updated ? { ...prev, ...updated } : prev;
    });
  }, []);

  // Soft real-time: poll quotation updates (RBAC-scoped) while authenticated.
  useEffect(() => {
    if (!currentUser) return;

    let since = new Date().toISOString();
    let cancelled = false;

    const tick = async () => {
      if (cancelled || document.hidden) return;
      try {
        const res = await api.getQuotationUpdates(since);
        if (cancelled) return;
        syncQuotations(res.quotations || []);
        if (res.serverTime) since = res.serverTime;
      } catch {
        /* ignore transient sync errors */
      }
    };

    const intervalId = window.setInterval(tick, 8000);
    const onVisible = () => {
      if (!document.hidden) void tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [currentUser, syncQuotations]);

  const updateSettings = async (data: Partial<CompanySettings>) => {
    await withErrorToast(async () => {
      const updated = await api.updateSettings(data);
      setCompanySettings(updated);
      showToast('Paramètres de société enregistrés');
    });
  };

  const createUser = async (data: Partial<User>) => withErrorToast(async () => {
    const created = await api.createUser(data);
    setUsers(prev => [...prev, created]);
    showToast(`Utilisateur ${created.name} ajouté`);
    return created;
  });

  const updateUser = async (id: string, data: Partial<User>) => withErrorToast(async () => {
    const updated = await api.updateUser(id, data);
    setUsers(prev => prev.map(u => u.id === id ? updated : u));
    showToast(`Utilisateur ${updated.name} modifié`);
    return updated;
  });

  const deleteUser = async (id: string) => {
    await withErrorToast(async () => {
      await api.deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      showToast('Utilisateur supprimé avec succès.');
    });
  };

  // Preview helper
  const openPreview = (quotation: Quotation) => {
    setActiveQuotationForPreview(quotation);
  };

  const closePreview = () => {
    setActiveQuotationForPreview(null);
  };

  // Builder helper — navigates to real quotation routes
  const openBuilder = (
    quotationToEdit?: Quotation,
    prefilledOpportunity?: Opportunity,
    customerId?: string
  ) => {
    const canCreate = permissions.includes('quotations.create') || currentRole === 'superadmin';
    const canUpdate =
      permissions.includes('quotations.update') ||
      permissions.includes('quotations.update_assigned') ||
      currentRole === 'superadmin';

    if (quotationToEdit) {
      if (!canUpdate && !canCreate) {
        showToast('Vous n’avez pas la permission de modifier un devis', 'error');
        return;
      }
      setEditingQuotation(quotationToEdit);
      navigate(paths.quotationEdit(quotationToEdit.quotationNumber));
      return;
    }

    if (!canCreate) {
      showToast('Vous n’avez pas la permission de créer ou modifier un devis', 'error');
      return;
    }

    if (prefilledOpportunity || customerId) {
      const cust = customers.find(c => c.id === (prefilledOpportunity?.customerId || customerId));
      if (!cust) {
        showToast('Client introuvable. Actualisez la page puis réessayez.', 'error');
        return;
      }
      setEditingQuotation({
        id: '',
        quotationNumber: '',
        customerId: cust.id,
        customer: cust,
        commercialId: prefilledOpportunity?.commercialId || currentUser?.id || 'usr-1',
        commercialName: prefilledOpportunity?.commercialName || currentUser?.name || 'Maria Tber',
        opportunityId: prefilledOpportunity?.id,
        projectTitle: prefilledOpportunity?.title || '',
        deliveryLocation: 'Casablanca, Maroc',
        date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
        validityDays: 30,
        status: 'Brouillon',
        items: [],
        totalHT: 0,
        vatRate: companySettings.defaultVat ?? 0.2,
        vatAmount: 0,
        totalTTC: 0,
        notes: companySettings.deliveryConditions,
        deliveryDelay: companySettings.deliveryConditions,
        paymentTerms: companySettings.paymentConditions,
        publicToken: '',
        publicLinkEnabled: true,
        visualMode: 'luxury',
        createdAt: '',
        updatedAt: '',
      });
      navigate(paths.quotationsCreate, { state: { prefill: true } });
      return;
    }

    setEditingQuotation(null);
    navigate(paths.quotationsCreate);
  };

  const closeBuilder = () => {
    setEditingQuotation(null);
    navigate(paths.quotations);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        currentRole,
        permissions,
        dashboard,
        login,
        logout,
        activeSection,
        setActiveSection,
        products,
        customers,
        opportunities,
        quotations,
        companySettings,
        users,
        auditLogs,
        isLoading,
        refreshAllData,
        createProduct,
        updateProduct,
        deleteProduct,
        importProducts,
        createCustomer,
        updateCustomer,
        deleteCustomer,
        createOpportunity,
        updateOpportunity,
        deleteOpportunity,
        duplicateOpportunity,
        addOpportunityActivity,
        archiveOpportunity,
        createQuotation,
        updateQuotation,
        duplicateQuotation,
        deleteQuotation,
        togglePublicLink,
        patchQuotationLocal,
        shareQuotationWhatsApp,
        updateSettings,
        createUser,
        updateUser,
        deleteUser,
        activeQuotationForPreview,
        previewQuotation: activeQuotationForPreview,
        openPreview,
        closePreview,
        globalSearch,
        setGlobalSearch,
        isBuilderOpen,
        editingQuotation,
        prepareBuilder,
        syncQuotations,
        openBuilder,
        closeBuilder,
        isImportModalOpen,
        setIsImportModalOpen,
        selectedProductForDetail,
        setSelectedProductForDetail,
        toast,
        setToast,
        showToast,
        theme,
        setTheme,
        toggleTheme,
        publicQuoteToken,
        setPublicQuoteToken,
        quotationVisualMode,
        setQuotationVisualMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
