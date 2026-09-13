import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { paths } from '../routing/paths';

export const NotFoundView: React.FC = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-bg-subtle)] border border-[var(--color-border)]">
      <FileQuestion className="h-7 w-7 text-[var(--color-text-muted)]" />
    </div>
    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)]">
      Erreur 404
    </p>
    <h1 className="mt-2 text-xl font-semibold tracking-tight text-[var(--color-text)]">
      Page introuvable
    </h1>
    <p className="mt-2 max-w-sm text-xs text-[var(--color-text-muted)]">
      Cette adresse n’existe pas ou n’est plus disponible. Vérifiez l’URL ou revenez au tableau de bord.
    </p>
    <Link
      to={paths.dashboard}
      className="btn-gold-cta mt-6 inline-flex items-center px-4 py-2.5 text-xs"
    >
      Retour au tableau de bord
    </Link>
  </div>
);
