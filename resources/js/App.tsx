import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useParams,
} from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { LoginView } from './components/auth/LoginView';
import { NotFoundView } from './components/NotFoundView';
import { RequirePermission } from './routing/RequirePermission';
import { SECTION_PERMISSIONS, paths } from './routing/paths';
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
const QuotationBuilderRoute = lazy(() =>
  import('./components/quotations/QuotationBuilderRoute').then(m => ({ default: m.QuotationBuilderRoute }))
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
const StoreApp = lazy(() => import('./store/StoreApp').then(m => ({ default: m.StoreApp })));
const HomePage = lazy(() => import('./store/pages/HomePage').then(m => ({ default: m.HomePage })));
const CatalogPage = lazy(() => import('./store/pages/CatalogPages').then(m => ({ default: m.CatalogPage })));
const CollectionPage = lazy(() => import('./store/pages/CatalogPages').then(m => ({ default: m.CollectionPage })));
const SearchPage = lazy(() => import('./store/pages/CatalogPages').then(m => ({ default: m.SearchPage })));
const ProductPage = lazy(() => import('./store/pages/CatalogPages').then(m => ({ default: m.ProductPage })));
const FavoritesPage = lazy(() => import('./store/pages/CatalogPages').then(m => ({ default: m.FavoritesPage })));
const CartPage = lazy(() => import('./store/pages/CartPages').then(m => ({ default: m.CartPage })));
const AccountPage = lazy(() => import('./store/pages/CartPages').then(m => ({ default: m.AccountPage })));
const ContactPage = lazy(() => import('./store/pages/CartPages').then(m => ({ default: m.ContactPage })));
const AboutPage = lazy(() => import('./store/pages/CartPages').then(m => ({ default: m.AboutPage })));
const ProPage = lazy(() => import('./store/pages/CartPages').then(m => ({ default: m.ProPage })));
const InspirationsPage = lazy(() => import('./store/pages/CartPages').then(m => ({ default: m.InspirationsPage })));
const StoreVitrineView = lazy(() =>
  import('./admin/store/StoreVitrineView').then(m => ({ default: m.StoreVitrineView }))
);
const StoreCollectionsView = lazy(() =>
  import('./admin/store/StoreCatalogViews').then(m => ({ default: m.StoreCollectionsView }))
);
const StoreSelectionView = lazy(() =>
  import('./admin/store/StoreCatalogViews').then(m => ({ default: m.StoreSelectionView }))
);
const StoreSettingsView = lazy(() =>
  import('./admin/store/StoreCatalogViews').then(m => ({ default: m.StoreSettingsView }))
);
const StoreOrdersView = lazy(() =>
  import('./admin/store/StoreOrdersView').then(m => ({ default: m.StoreOrdersView }))
);
const StoreInquiriesView = lazy(() =>
  import('./admin/store/StoreOrdersView').then(m => ({ default: m.StoreInquiriesView }))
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
  const { previewQuotation, isImportModalOpen } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden relative bg-[var(--color-bg-canvas)] text-[var(--color-text)]">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col h-full relative overflow-hidden min-w-0">
        <Header onOpenMobile={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto bg-[var(--color-bg-canvas)] relative">
          <Suspense fallback={<SectionFallback />}>
            <Outlet />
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

const AuthenticatedShell: React.FC = () => {
  const { currentUser, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-bg-canvas)] flex items-center justify-center text-xs font-medium text-[var(--color-text-muted)]">
        Chargement…
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginView />
        <ToastOverlay />
      </>
    );
  }

  return <Outlet />;
};

const PublicQuoteRoute: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  if (!token) return <Navigate to={paths.dashboard} replace />;
  return (
    <PublicQuotationView
      token={token}
      onExit={() => {
        window.history.pushState({}, '', paths.dashboard);
        window.location.assign(paths.dashboard);
      }}
    />
  );
};

const AppRoutes: React.FC = () => (
  <Routes>
    <Route
      path="/quote/public/:token"
      element={
        <Suspense fallback={<SectionFallback />}>
          <PublicQuoteRoute />
        </Suspense>
      }
    />

    <Route
      path="/boutique"
      element={
        <Suspense fallback={<SectionFallback />}>
          <StoreApp />
        </Suspense>
      }
    >
      <Route index element={<HomePage />} />
      <Route path="produits" element={<CatalogPage />} />
      <Route path="produits/:id" element={<ProductPage />} />
      <Route path="collections/:slug" element={<CollectionPage />} />
      <Route path="recherche" element={<SearchPage />} />
      <Route path="panier" element={<CartPage />} />
      <Route path="favoris" element={<FavoritesPage />} />
      <Route path="compte" element={<AccountPage />} />
      <Route path="a-propos" element={<AboutPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="professionnels" element={<ProPage />} />
      <Route path="inspirations" element={<InspirationsPage />} />
    </Route>

    <Route element={<AuthenticatedShell />}>
      <Route element={<MainLayout />}>
        <Route
          index
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.dashboard.anyOf}>
              <DashboardView />
            </RequirePermission>
          }
        />
        <Route
          path="clients"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.customers.anyOf}>
              <CustomersView />
            </RequirePermission>
          }
        />
        <Route
          path="clients/:id"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.customers.anyOf}>
              <CustomersView />
            </RequirePermission>
          }
        />
        <Route
          path="produits"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.products.anyOf}>
              <ProductsView />
            </RequirePermission>
          }
        />
        <Route
          path="produits/:id"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.products.anyOf}>
              <ProductsView />
            </RequirePermission>
          }
        />
        <Route
          path="opportunites"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.opportunities.anyOf}>
              <OpportunitiesView />
            </RequirePermission>
          }
        />
        <Route
          path="opportunites/:id"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.opportunities.anyOf}>
              <OpportunitiesView />
            </RequirePermission>
          }
        />

        <Route
          path="devis"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.quotations.anyOf}>
              <QuotationsListView />
            </RequirePermission>
          }
        />
        <Route
          path="devis/nouveau"
          element={
            <RequirePermission anyOf={['quotations.create']}>
              <QuotationBuilderRoute mode="create" />
            </RequirePermission>
          }
        />
        <Route
          path="devis/:reference/edit"
          element={
            <RequirePermission anyOf={['quotations.update', 'quotations.update_assigned', 'quotations.create']}>
              <QuotationBuilderRoute mode="edit" />
            </RequirePermission>
          }
        />
        <Route
          path="devis/:reference"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.quotations.anyOf}>
              <QuotationBuilderRoute mode="show" />
            </RequirePermission>
          }
        />

        <Route
          path="users"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.users.anyOf}>
              <UsersView />
            </RequirePermission>
          }
        />
        <Route
          path="users/create"
          element={
            <RequirePermission anyOf={['users.create']}>
              <UsersView />
            </RequirePermission>
          }
        />
        <Route
          path="users/:id"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.users.anyOf}>
              <UsersView />
            </RequirePermission>
          }
        />
        <Route
          path="users/:id/edit"
          element={
            <RequirePermission anyOf={['users.update']}>
              <UsersView />
            </RequirePermission>
          }
        />

        <Route
          path="roles"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.roles.anyOf}>
              <RolesView />
            </RequirePermission>
          }
        />
        <Route
          path="roles/create"
          element={
            <RequirePermission anyOf={['roles.create']}>
              <RolesView />
            </RequirePermission>
          }
        />
        <Route
          path="roles/:id"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.roles.anyOf}>
              <RolesView />
            </RequirePermission>
          }
        />
        <Route
          path="roles/:id/edit"
          element={
            <RequirePermission anyOf={['roles.update']}>
              <RolesView />
            </RequirePermission>
          }
        />

        <Route
          path="permissions"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.permissions.anyOf}>
              <PermissionsView />
            </RequirePermission>
          }
        />
        <Route
          path="permissions/create"
          element={
            <RequirePermission anyOf={['permissions.create']}>
              <PermissionsView />
            </RequirePermission>
          }
        />
        <Route
          path="permissions/:id"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.permissions.anyOf}>
              <PermissionsView />
            </RequirePermission>
          }
        />
        <Route
          path="permissions/:id/edit"
          element={
            <RequirePermission anyOf={['permissions.update']}>
              <PermissionsView />
            </RequirePermission>
          }
        />

        <Route path="finance" element={<Navigate to={paths.financeTab('taxes')} replace />} />
        <Route
          path="finance/:tab"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.finance.anyOf}>
              <FinanceView />
            </RequirePermission>
          }
        />

        <Route
          path="entreprise"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.settings.anyOf}>
              <SettingsView />
            </RequirePermission>
          }
        />
        <Route
          path="apparence"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.appearance.anyOf}>
              <AppearanceView />
            </RequirePermission>
          }
        />
        <Route
          path="audit"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.audit.anyOf}>
              <AuditLogsView />
            </RequirePermission>
          }
        />

        <Route
          path="boutique-admin/vitrine"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.storeVitrine.anyOf}>
              <StoreVitrineView />
            </RequirePermission>
          }
        />
        <Route
          path="boutique-admin/collections"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.storeCollections.anyOf}>
              <StoreCollectionsView />
            </RequirePermission>
          }
        />
        <Route
          path="boutique-admin/selection"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.storeSelection.anyOf}>
              <StoreSelectionView />
            </RequirePermission>
          }
        />
        <Route
          path="boutique-admin/commandes"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.storeOrders.anyOf}>
              <StoreOrdersView />
            </RequirePermission>
          }
        />
        <Route
          path="boutique-admin/demandes"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.storeInquiries.anyOf}>
              <StoreInquiriesView />
            </RequirePermission>
          }
        />
        <Route
          path="boutique-admin/reglages"
          element={
            <RequirePermission anyOf={SECTION_PERMISSIONS.storeSettings.anyOf}>
              <StoreSettingsView />
            </RequirePermission>
          }
        />
        <Route path="boutique-admin" element={<Navigate to="/boutique-admin/vitrine" replace />} />

        <Route path="*" element={<NotFoundView />} />
      </Route>
    </Route>
  </Routes>
);

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
