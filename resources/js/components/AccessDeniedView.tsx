import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { paths } from '../routing/paths';

export const AccessDeniedView: React.FC = () => (
  <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
      <ShieldOff className="h-7 w-7 text-[var(--color-text-muted)]" />
    </div>
    <h1 className="text-lg font-semibold text-[var(--color-text)]">Accès refusé</h1>
    <p className="mt-2 max-w-sm text-xs text-[var(--color-text-muted)]">
      Vous n’avez pas la permission d’accéder à cette page.
    </p>
    <Link to={paths.dashboard} className="btn-gold-cta mt-6 inline-flex px-4 py-2.5 text-xs">
      Retour au tableau de bord
    </Link>
  </div>
);
