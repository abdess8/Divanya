import React from 'react';
import { Link } from 'react-router-dom';
import { useApp, NavigationSection } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { DivanyaLogo } from '../brand/DivanyaLogo';
import { SECTION_PATHS } from '../../routing/paths';
import {
  LayoutDashboard,
  Package,
  TrendingUp,
  FileText,
  Users,
  ShieldCheck,
  History,
  KeyRound,
  Landmark,
  Palette,
  Building2,
  UserCog,
  Store,
  Images,
  LayoutGrid,
  Sparkles,
  ShoppingBag,
  MessageSquare,
  Settings2,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

type NavItem = {
  id: NavigationSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  visible: boolean;
};

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const {
    activeSection,
    currentUser,
    quotations,
    opportunities,
    companySettings,
  } = useApp();
  const { hasPermission, hasAnyPermission } = usePermissions();

  const primaryNav: NavItem[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, visible: hasPermission('dashboard.read') },
    { id: 'customers', label: 'Clients', icon: Users, visible: hasAnyPermission(['customers.read', 'customers.read_assigned']) },
    { id: 'products', label: 'Produits', icon: Package, visible: hasPermission('products.read') },
    { id: 'opportunities', label: 'Opportunités', icon: TrendingUp, count: opportunities.length, visible: hasAnyPermission(['opportunities.read', 'opportunities.read_assigned']) },
    { id: 'quotations', label: 'Devis', icon: FileText, count: quotations.length, visible: hasAnyPermission(['quotations.read', 'quotations.read_assigned']) },
  ];

  const settingsGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Administration',
      items: [
        { id: 'users', label: 'Utilisateurs', icon: UserCog, visible: hasPermission('users.read') },
        { id: 'roles', label: 'Rôles', icon: ShieldCheck, visible: hasPermission('roles.read') },
        { id: 'permissions', label: 'Permissions', icon: KeyRound, visible: hasPermission('permissions.read') },
        { id: 'audit', label: 'Audit', icon: History, visible: hasPermission('audit.read') },
      ],
    },
    {
      title: 'Entreprise',
      items: [
        { id: 'settings', label: 'Entreprise', icon: Building2, visible: hasPermission('settings.read') },
      ],
    },
    {
      title: 'Finance',
      items: [
        {
          id: 'finance',
          label: 'Finance',
          icon: Landmark,
          visible: hasAnyPermission(['finance.read', 'tax_rates.read', 'settings.read']),
        },
      ],
    },
    {
      title: 'Apparence',
      items: [
        { id: 'appearance', label: 'Logo & couleurs', icon: Palette, visible: hasPermission('settings.read') },
      ],
    },
    {
      title: 'Boutique',
      items: [
        { id: 'storeVitrine', label: 'Vitrine', icon: Images, visible: hasAnyPermission(['store.read', 'store.update']) },
        { id: 'storeCollections', label: 'Collections', icon: LayoutGrid, visible: hasAnyPermission(['store.read', 'store.update']) },
        { id: 'storeSelection', label: 'Sélection', icon: Sparkles, visible: hasAnyPermission(['store.read', 'store.update']) },
        { id: 'storeOrders', label: 'Commandes', icon: ShoppingBag, visible: hasAnyPermission(['store.read', 'store.update', 'store.orders']) },
        { id: 'storeInquiries', label: 'Demandes', icon: MessageSquare, visible: hasAnyPermission(['store.read', 'store.update', 'store.orders']) },
        { id: 'storeSettings', label: 'Réglages', icon: Settings2, visible: hasAnyPermission(['store.read', 'store.update']) },
      ],
    },
  ];

  const NavButton = ({ item }: { item: NavItem }) => {
    const Icon = item.icon;
    const to = SECTION_PATHS[item.id];
    const isActive = activeSection === item.id;

    return (
      <Link
        id={`nav-${item.id}`}
        to={to}
        onClick={() => onCloseMobile?.()}
        className={`w-full flex items-center justify-between px-3 py-2 text-[13px] transition-colors cursor-pointer text-left rounded-[var(--radius-md)] relative ${
          isActive
            ? 'bg-[var(--color-primary-muted)] text-[var(--color-text)] font-semibold'
            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)]'
        }`}
        aria-current={isActive ? 'page' : undefined}
      >
        {isActive && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] bg-[var(--color-primary)] rounded-r-full" />
        )}
        <div className="flex items-center gap-2.5">
          <Icon
            className={`w-4 h-4 ${
              isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'
            }`}
          />
          <span>{item.label}</span>
        </div>
        {item.count !== undefined && (
          <span
            className={`px-1.5 py-0.5 text-[10px] font-medium rounded-full tabular-nums ${
              isActive
                ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-muted)]'
            }`}
          >
            {item.count}
          </span>
        )}
      </Link>
    );
  };

  const hasAnySettings = settingsGroups.some(g => g.items.some(i => i.visible));

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 h-full bg-[var(--color-bg-elevated)] border-r border-[var(--color-border)] flex flex-col transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 pt-6 pb-4">
          <Link to={SECTION_PATHS.dashboard} onClick={() => onCloseMobile?.()}>
            <DivanyaLogo variant="sidebar" showSubtitle={false} src={companySettings.logoUrl} />
          </Link>
          <p className="mt-2.5 text-[10px] font-medium text-[var(--color-text-muted)] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
            {companySettings.city || 'Casablanca'}
          </p>
        </div>

        <div className="mx-5 border-t border-[var(--color-border)]" />

        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
          <div className="space-y-0.5">
            {primaryNav.filter(item => item.visible).map(item => (
              <NavButton key={item.id} item={item} />
            ))}
          </div>

          {hasAnySettings && (
            <>
              {settingsGroups.map(group => {
                const visible = group.items.filter(i => i.visible);
                if (!visible.length) return null;
                return (
                  <div key={group.title} className="pt-4">
                    <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                      {group.title}
                    </p>
                    <div className="space-y-0.5">
                      {visible.map(item => (
                        <NavButton key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {hasAnyPermission(['store.read', 'store.update', 'store.orders']) && (
            <Link
              to="/boutique"
              target="_blank"
              className="mt-4 flex items-center gap-2 px-3 py-2 text-[12px] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
            >
              <Store className="h-4 w-4" />
              Ouvrir la boutique
            </Link>
          )}
        </nav>

        <div className="border-t border-[var(--color-border)] p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border)] flex items-center justify-center font-medium text-[10px] text-[var(--color-text)] shrink-0">
              {currentUser?.name
                ? currentUser.name
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase()
                : 'DV'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[var(--color-text)] truncate">
                {currentUser?.name || 'Utilisateur'}
              </div>
              <div className="text-[10px] text-[var(--color-text-muted)] truncate">
                {currentUser?.roleName || ''}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
