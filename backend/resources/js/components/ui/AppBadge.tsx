import React from 'react';

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

interface AppBadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const toneClass: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)]',
  primary: 'bg-[var(--color-primary-muted)] text-[var(--color-primary)]',
  success: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  info: 'bg-[var(--color-info-bg)] text-[var(--color-info)]',
};

export const AppBadge: React.FC<AppBadgeProps> = ({
  children,
  tone = 'neutral',
  className = '',
}) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${toneClass[tone]} ${className}`}
  >
    {children}
  </span>
);

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className = '',
}) => {
  const normalized = status.toLowerCase();
  let tone: BadgeTone = 'neutral';

  if (
    ['accepté', 'gagné', 'en stock', 'actif', 'validé', 'signé', 'conclu'].some(s =>
      normalized.includes(s)
    )
  ) {
    tone = 'success';
  } else if (
    ['envoyé', 'négociation', 'sur commande', 'en attente', 'pending', 'discussion'].some(s =>
      normalized.includes(s)
    )
  ) {
    tone = 'warning';
  } else if (['perdu', 'refusé', 'rupture', 'annulé', 'erreur'].some(s => normalized.includes(s))) {
    tone = 'danger';
  } else if (['brouillon', 'nouveau'].some(s => normalized.includes(s))) {
    tone = 'info';
  }

  return (
    <AppBadge tone={tone} className={className}>
      {status}
    </AppBadge>
  );
};
