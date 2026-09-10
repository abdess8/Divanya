import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`flex flex-col items-center justify-center text-center py-14 px-6 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] ${className}`}
  >
    {icon && (
      <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--color-bg-subtle)] text-[var(--color-text-muted)] flex items-center justify-center mb-4">
        {icon}
      </div>
    )}
    <h3 className="text-sm font-semibold text-[var(--color-text)]">{title}</h3>
    {description && (
      <p className="text-xs text-[var(--color-text-muted)] mt-1.5 max-w-sm leading-relaxed">
        {description}
      </p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
