import type { NavSection, UserRole } from '../types/crm.ts';

export const USER_ROLES: readonly UserRole[] = ['ADMIN', 'MANAGER', 'EMPLOYEE'] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  EMPLOYEE: 'Employee',
};

export interface RolePermissions {
  role: UserRole;
  isAdmin: boolean;
  isManager: boolean;
  isEmployee: boolean;
  canViewAllRecords: boolean;
  canAddRecords: boolean;
  canEditAuthorizedRecords: boolean;
  canDeleteRecords: boolean;
  canManageUsers: boolean;
  canAssignRoles: boolean;
  canManageIndustries: boolean;
  canAccessAdminSettings: boolean;
  canViewAnalytics: boolean;
  canViewWorkspaces: boolean;
  canReassignRecords: boolean;
}

export function normalizeUserRole(rawRole: unknown): UserRole {
  const normalized = typeof rawRole === 'string' ? rawRole.trim().toUpperCase() : '';
  if (normalized === 'ADMIN') return 'ADMIN';
  if (normalized === 'MANAGER') return 'MANAGER';
  return 'EMPLOYEE';
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export function getRolePermissions(role: UserRole): RolePermissions {
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER';
  const isEmployee = role === 'EMPLOYEE';

  return {
    role,
    isAdmin,
    isManager,
    isEmployee,
    canViewAllRecords: isAdmin || isManager,
    canAddRecords: true,
    canEditAuthorizedRecords: true,
    canDeleteRecords: isAdmin,
    canManageUsers: isAdmin,
    canAssignRoles: isAdmin,
    canManageIndustries: isAdmin,
    canAccessAdminSettings: isAdmin,
    canViewAnalytics: isAdmin || isManager,
    canViewWorkspaces: isAdmin || isManager,
    canReassignRecords: isAdmin || isManager,
  };
}

export function canAccessSection(role: UserRole, section: NavSection): boolean {
  const perms = getRolePermissions(role);
  switch (section) {
    case 'user-management':
      return perms.canManageUsers;
    case 'manage-industries':
      return perms.canManageIndustries;
    case 'analytics':
      return perms.canViewAnalytics;
    case 'workspaces':
      return perms.canViewWorkspaces;
    case 'dashboard':
    case 'customers':
    case 'leads':
    case 'pipeline':
    case 'projects':
    case 'tasks':
    case 'communication':
    case 'notifications':
    case 'settings':
      return true;
  }
}

export function canAssignRoleToTarget(params: {
  actorRole: UserRole;
  actorUserId?: string;
  actorEmail?: string;
  targetUserId?: string;
  targetEmail: string;
}): { allowed: boolean; reason?: string } {
  if (params.actorRole !== 'ADMIN') {
    return { allowed: false, reason: 'Only Admins can assign or change user roles.' };
  }
  const normalizedTarget = normalizeEmail(params.targetEmail);
  if (!isValidEmail(normalizedTarget)) {
    return { allowed: false, reason: 'Please enter a valid email address.' };
  }
  if (params.actorUserId && params.targetUserId && params.actorUserId === params.targetUserId) {
    return { allowed: false, reason: 'You cannot assign or change your own role.' };
  }
  if (params.actorEmail && normalizeEmail(params.actorEmail) === normalizedTarget) {
    return { allowed: false, reason: 'You cannot assign or change your own role.' };
  }
  return { allowed: true };
}
