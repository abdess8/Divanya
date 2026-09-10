import { useApp } from '../context/AppContext';

export function usePermissions() {
  const { permissions, currentRole } = useApp();

  const isSuperAdmin = currentRole === 'superadmin';

  const hasPermission = (slug: string) => isSuperAdmin || permissions.includes(slug);

  const hasAnyPermission = (slugs: string[]) => isSuperAdmin || slugs.some(slug => permissions.includes(slug));

  const hasRole = (slug: string) => currentRole === slug;

  return {
    permissions,
    currentRole,
    hasPermission,
    hasAnyPermission,
    hasRole,
    isSuperAdmin,
  };
}
