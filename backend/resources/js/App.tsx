import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { LoginView } from './components/auth/LoginView';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const DashboardView = lazy(() =>
  import('./components/dashboard/DashboardView').then(m => ({ default: m.DashboardView }))
);
const ProductsView = lazy(() =>
  import('./components/products/ProductsView').then(m => ({ default: m.ProductsView }))
);
const QuotationsListView = lazy(() =>
  import('./components/quotations/QuotationsListView').then(m => ({ default: m.QuotationsListView }))
);
const QuotationBuilderView = lazy(() =>
  import('./components/quotations/QuotationBuilderView').then(m => ({ default: m.QuotationBuilderView }))
);
const QuotationPreviewModal = lazy(() =>
  import('./components/quotations/QuotationPreviewModal').then(m => ({ default: m.QuotationPreviewModal }))
);
const ProductImportModal = lazy(() =>
  import('./components/products/ProductImportModal').then(m => ({ default: m.ProductImportModal }))
);
const OpportunitiesView = lazy(() =>
  import('./components/opportunities/OpportunitiesView').then(m => ({ default: m.OpportunitiesView }))
);
const CustomersView = lazy(() =>
  import('./components/customers/CustomersView').then(m => ({ default: m.CustomersView }))
);
const SettingsView = lazy(() =>
  import('./components/settings/SettingsView').then(m => ({ default: m.SettingsView }))
);
const UsersView = lazy(() =>
  import('./components/users/UsersView').then(m => ({ default: m.UsersView }))
);
const AuditLogsView = lazy(() =>
  import('./components/audit/AuditLogsView').then(m => ({ default: m.AuditLogsView }))
);
const RolesView = lazy(() =>
  import('./components/settings/RolesView').then(m => ({ default: m.RolesView }))
);
const PermissionsView = lazy(() =>
  import('./components/settings/PermissionsView').then(m => ({ default: m.PermissionsView }))
);
const FinanceView = lazy(() =>
  import('./components/settings/FinanceView').then(m => ({ default: m.FinanceView }))
);
const AppearanceView = lazy(() =>
  import('./components/settings/AppearanceView').then(m => ({ default: m.AppearanceView }))
);
const PublicQuotationView = lazy(() =>
  import('./components/quotations/PublicQuotationView').then(m => ({ default: m.PublicQuotationView }))
);

const SectionFallback = () => (
  <div className="flex h-full min-h-[40vh] items-center justify-center text-xs font-medium text-[var(--color-text-muted)]">
    Chargement…
  </div>
);

const ToastOverlay: React.FC = () => {
  const { toast, setToast } = useApp();

  if (!toast) return null;

  return (
    <div className="fixed bottom-5 right-5 z-70 max-w-sm w-full animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div
        className={`p-4 rounded-[var(--radius-lg)] border shadow-[var(--shadow-md)] flex items-start gap-3 text-xs ${
          toast.type === 'error'
            ? 'bg-[var(--color-danger-bg)] border-rose-200 text-[var(--color-danger)]'
            : toast.type === 'info'
            ? 'bg-[var(--color-info-bg)] border-sky-200 text-[var(--color-info)]'
            : 'bg-[var(--color-bg-elevated)] border-[var(--color-primary-border)] text-[var(--color-text)]'
        }`}
      >
        {toast.type === 'error' ? (
          <AlertCircle className="w-5 h-5 text-[var(--color-danger)] shrink-0 mt-0.5" />
        ) : toast.type === 'info' ? (
          <Info className="w-5 h-5 text-[var(--color-info)] shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
        )}

        <div className="flex-1">
          <p className="font-semibold">{toast.message}</p>
        </div>

        <button
          onClick={() => setToast(null)}
          className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white p-0.5 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const MainLayout: React.FC = () => {
  const { activeSection, isBuilderOpen, previewQuotation, isImportModalOpen } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'products':
        return <ProductsView />;
      case 'quotations':
        return <QuotationsListView />;
      case 'opportunities':
        return <OpportunitiesView />;
      case 'customers':
        return <CustomersView />;
      case 'settings':
        return <SettingsView />;
      case 'users':
        return <UsersView />;
      case 'roles':
        return <RolesView />;
      case 'permissions':
        return <PermissionsView />;
      case 'finance':
        return <FinanceView />;
      case 'appearance':
        return <AppearanceView />;
      case 'audit':
        return <AuditLogsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden relative bg-[var(--color-bg-canvas)] text-[var(--color-text)]">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col h-full relative overflow-hidden min-w-0">
        <Header onOpenMobile={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto bg-[var(--color-bg-canvas)] relative">
          <Suspense fallback={<SectionFallback />}>
            {isBuilderOpen ? <QuotationBuilderView /> : renderSection()}
          </Suspense>
        </main>
      </div>

      <Suspense fallback={null}>
        {previewQuotation && <QuotationPreviewModal />}
        {isImportModalOpen && <ProductImportModal />}
      </Suspense>
      <ToastOverlay />
    </div>
  );
};

const AuthenticatedApp: React.FC = () => {
  const { currentUser, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-bg-canvas)] flex items-center justify-center text-xs font-medium text-[var(--color-text-muted)]">
        Chargement…
      </div>
    );
  }

  return currentUser ? <MainLayout /> : <LoginView />;
};

export default function App() {
  // Check for public quotation link in path or hash (e.g. /quote/public/:token or #/quote/public/:token)
  const [publicToken, setPublicToken] = useState<string | null>(null);

  useEffect(() => {
    const checkRoute = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;

      const publicMatch = path.match(/\/quote\/public\/([a-zA-Z0-9_-]+)/) ||
                          hash.match(/\/quote\/public\/([a-zA-Z0-9_-]+)/);

      if (publicMatch && publicMatch[1]) {
        setPublicToken(publicMatch[1]);
      } else {
        setPublicToken(null);
      }
    };

    checkRoute();
    window.addEventListener('popstate', checkRoute);
    window.addEventListener('hashchange', checkRoute);
    return () => {
      window.removeEventListener('popstate', checkRoute);
      window.removeEventListener('hashchange', checkRoute);
    };
  }, []);

  if (publicToken) {
    return (
      <Suspense fallback={<SectionFallback />}>
        <PublicQuotationView token={publicToken} onExit={() => setPublicToken(null)} />
      </Suspense>
    );
  }

  return (
    <AppProvider>
      <AuthenticatedApp />
    </AppProvider>
  );
}
