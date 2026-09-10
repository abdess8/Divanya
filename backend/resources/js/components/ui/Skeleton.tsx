import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div className={`skeleton ${className}`} aria-hidden="true" />
);

export const KpiSkeleton: React.FC = () => (
  <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] p-5 space-y-3">
    <Skeleton className="w-9 h-9" />
    <Skeleton className="h-3 w-24" />
    <Skeleton className="h-7 w-32" />
    <Skeleton className="h-3 w-40" />
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
    <div className="p-4 border-b border-[var(--color-border)] flex gap-4">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-3 w-16 ml-auto" />
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="p-4 border-b border-[var(--color-border)] last:border-0 flex gap-4 items-center">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-20 ml-auto" />
      </div>
    ))}
  </div>
);
