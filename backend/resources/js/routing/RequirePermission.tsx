import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { usePermissions } from '../hooks/usePermissions';
import { AccessDeniedView } from '../components/AccessDeniedView';
import { paths } from './paths';

interface RequirePermissionProps {
  anyOf: string[];
  children: React.ReactNode;
  /** Where to send unauthorized users (default: dashboard). */
  fallbackTo?: string;
}

export const RequirePermission: React.FC<RequirePermissionProps> = ({
  anyOf,
  children,
  fallbackTo = paths.dashboard,
}) => {
  const { hasAnyPermission } = usePermissions();
  const location = useLocation();

  if (!hasAnyPermission(anyOf)) {
    const normalized = location.pathname.replace(/\/+$/, '') || '/';
    const fallbackNormalized = fallbackTo.replace(/\/+$/, '') || '/';
    if (normalized === fallbackNormalized) {
      return <AccessDeniedView />;
    }
    return <Navigate to={fallbackTo} replace state={{ from: location.pathname, denied: true }} />;
  }

  return <>{children}</>;
};
