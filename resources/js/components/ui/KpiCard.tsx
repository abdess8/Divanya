import React from 'react';

type KpiTone = 'default' | 'primary' | 'success' | 'warning';

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  context?: React.ReactNode;
  trend?: React.ReactNode;
  tone?: KpiTone;
  className?: string;
}

const valueTone: Record<KpiTone, string> = {
  default: 'text-[var(--color-text)]',
  primary: 'text-[var(--color-primary)]',
  success: 'text-[var(--color-success)]',
  warning: 'text-[var(--color-warning)]',
};

const iconTone: Record<KpiTone, string> = {
  default: 'text-[var(--color-text-muted)] bg-[var(--color-bg-subtle)]',
  primary: 'text-[var(--color-primary)] bg-[var(--color-primary-muted)]',
  success: 'text-[var(--color-success)] bg-[var(--color-success-bg)]',
  warning: 'text-[var(--color-warning)] bg-[var(--color-warning-bg)]',
};

export const KpiCard: React.FC<KpiCardProps> = ({
  icon,
  label,
  value,
  context,
  trend,
  tone = 'default',
  className = '',
}) => (
  <div
    className={`bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-5 ${className}`}
  >
    <div className="flex items-start justify-between gap-3 mb-3">
      <div
        className={`w-9 h-9 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${iconTone[tone]}`}
      >
        {icon}
      </div>
      {trend && (
        <span className="text-[10px] font-semibold text-[var(--color-success)]">{trend}</span>
      )}
    </div>
    <p className="text-[11px] font-medium text-[var(--color-text-muted)] mb-1">{label}</p>
    <div className={`text-xl sm:text-2xl font-semibold tracking-tight tabular-nums ${valueTone[tone]}`}>
      {value}
    </div>
    {context && (
      <p className="text-[11px] text-[var(--color-text-muted)] mt-1.5 leading-snug">{context}</p>
    )}
  </div>
);
