import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}

/**
 * In-page actions row. Page title lives in the app Header —
 * use this only for description + primary/secondary actions.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  meta,
  className = '',
}) => (
  <div
    className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${className}`}
  >
    <div className="min-w-0">
      <h2 className="sr-only">{title}</h2>
      {description && (
        <p className="text-sm font-bold text-[var(--color-text)] max-w-2xl">{description}</p>
      )}
      {meta && <div className="mt-1.5 text-xs text-[var(--color-text-muted)]">{meta}</div>}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
  </div>
);
