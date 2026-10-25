import React, { useState } from 'react';
import { useApp, NavigationSection } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import {
  Menu,
  Plus,
  Search,
  Bell,
  X,
  LogOut,
} from 'lucide-react';

interface HeaderProps {
  onOpenMobile: () => void;
}

const sectionTitles: Record<NavigationSection, { title: string; subtitle: string }> = {
  dashboard: { title: 'Tableau de bord', subtitle: 'Activité commerciale' },
  products: { title: 'Produits', subtitle: 'Catalogue & tarifs' },
  opportunities: { title: 'Opportunités', subtitle: 'Pipeline commercial' },
  quotations: { title: 'Devis', subtitle: 'Propositions commerciales' },
  customers: { title: 'Clients', subtitle: 'Portefeuille clients' },
  users: { title: 'Utilisateurs', subtitle: 'Comptes & accès' },
  roles: { title: 'Rôles', subtitle: 'Rôles & habilitations' },
  permissions: { title: 'Permissions', subtitle: 'Catalogue des droits' },
  finance: { title: 'Finance', subtitle: 'Taxes, tarifs & paiements' },
  settings: { title: 'Entreprise', subtitle: 'Identité & mentions légales' },
  appearance: { title: 'Apparence', subtitle: 'Logo & couleurs' },
  audit: { title: 'Audit', subtitle: 'Journal des actions' },
  storeVitrine: { title: 'Vitrine', subtitle: 'Accueil de la boutique' },
  storeCollections: { title: 'Collections', subtitle: 'Rayons de la boutique' },
  storeSelection: { title: 'Sélection', subtitle: 'Produits mis en avant' },
  storeOrders: { title: 'Commandes', subtitle: 'Demandes de la boutique' },
  storeInquiries: { title: 'Demandes', subtitle: 'Contact et devis pro' },
  storeSettings: { title: 'Réglages boutique', subtitle: 'Marque, menu et textes' },
};

/** Sections where a single header CTA makes sense (avoids duplicating page actions). */
const headerCreate: Partial<
  Record<NavigationSection, { label: string; permission: string; action: 'builder' }>
> = {
  quotations: { label: 'Nouveau devis', permission: 'quotations.create', action: 'builder' },
};

export const Header: React.FC<HeaderProps> = ({ onOpenMobile }) => {
  const {
    activeSection,
    currentUser,
    logout,
    openBuilder,
    globalSearch,
    setGlobalSearch,
  } = useApp();
  const { hasPermission } = usePermissions();

  const info = sectionTitles[activeSection] || sectionTitles.quotations;
  const createConfig = headerCreate[activeSection];
  const canQuickCreate = Boolean(
    createConfig && hasPermission(createConfig.permission)
  );

  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <header className="h-16 bg-[var(--color-bg-elevated)] border-b border-[var(--color-border)] px-5 sm:px-8 flex items-center justify-between sticky top-0 z-30 gap-4">
      <div className="flex items-center gap-3 shrink-0 min-w-0">
        <button
          onClick={onOpenMobile}
          className="p-2 -ml-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] lg:hidden cursor-pointer"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base font-semibold text-[var(--color-text)] tracking-tight truncate">
            {info.title}
          </h1>
          <p className="text-[11px] text-[var(--color-text-muted)] truncate hidden sm:block">
            {info.subtitle}
          </p>
        </div>
      </div>

      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={globalSearch}
            onChange={e => setGlobalSearch(e.target.value)}
            placeholder="Rechercher client, produit, devis…"
            aria-label="Recherche globale"
            className="w-full bg-[var(--color-bg-canvas)] border border-[var(--color-border)] rounded-[var(--radius-md)] pl-9 pr-8 py-2 text-xs text-[var(--color-text)] placeholder-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-muted)] outline-none transition-all"
          />
          {globalSearch && (
            <button
              onClick={() => setGlobalSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
              aria-label="Effacer la recherche"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {canQuickCreate && createConfig && (
          <button
            id="header-quick-action-btn"
            onClick={() => openBuilder()}
            className="btn-gold-cta py-2 px-3.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.25} />
            <span className="hidden sm:inline">{createConfig.label}</span>
          </button>
        )}

        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-2 border border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] transition-colors cursor-pointer relative"
            title="Notifications"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
          >
            <Bell className="w-4 h-4" />
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] absolute top-2 right-2" />
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] shadow-[var(--shadow-md)] rounded-[var(--radius-lg)] p-3 z-50 text-xs">
              <div className="font-semibold text-[var(--color-text)] pb-2 border-b border-[var(--color-border)]">
                Notifications
              </div>
              <div className="py-2 space-y-2">
                <div className="p-2 rounded-[var(--radius-sm)] bg-[var(--color-bg-canvas)]">
                  <div className="font-medium text-[var(--color-text)]">Devis consulté</div>
                  <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                    Cabinet Benzekri a ouvert la proposition
                  </div>
                </div>
                <div className="p-2 rounded-[var(--radius-sm)] hover:bg-[var(--color-bg-canvas)]">
                  <div className="font-medium text-[var(--color-text)]">Relance requise</div>
                  <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                    Penthouse Anfa — échéance sous 48h
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 pl-2.5 border-l border-[var(--color-border)]">
          <div className="w-8 h-8 rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border)] flex items-center justify-center text-xs font-semibold text-[var(--color-text)] shrink-0">
            {currentUser?.name ? currentUser.name[0].toUpperCase() : 'U'}
          </div>
          <div className="hidden lg:block text-left min-w-0">
            <div className="text-xs font-semibold text-[var(--color-text)] leading-tight truncate max-w-[120px]">
              {currentUser?.name || 'Utilisateur'}
            </div>
            <div className="text-[10px] text-[var(--color-text-muted)] leading-tight truncate">
              {currentUser?.roleName || ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="p-2 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-danger)] cursor-pointer"
            title="Se déconnecter"
            aria-label="Se déconnecter"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
