export type UserRole = 'admin' | 'admin_project' | 'staff';

export const VALID_ROLES: readonly UserRole[] = ['admin', 'admin_project', 'staff'];
export const ADMIN_ROLES: readonly string[] = ['admin', 'admin_project'];

export function isAdminRole(role?: string | null): boolean {
  return Boolean(role && ADMIN_ROLES.includes(role));
}

export function normalizeRole(role?: string | null): UserRole {
  if (role === 'admin') return 'admin';
  if (role === 'admin_project') return 'admin_project';
  return 'staff';
}

export function getRoleLabel(role?: string | null): string {
  if (role === 'admin_project') return 'ADMIN PROJECT';
  if (role === 'admin') return 'ADMIN';
  return 'STAFF';
}
