import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USER_ROLES,
  canAccessSection,
  canAssignRoleToTarget,
  getRolePermissions,
  isValidEmail,
  normalizeEmail,
  normalizeUserRole,
} from '../src/utils/permissions.ts';
import type { NavSection } from '../src/types/crm.ts';

test('supports exactly three RBAC roles: ADMIN, MANAGER, EMPLOYEE', () => {
  assert.deepEqual([...USER_ROLES], ['ADMIN', 'MANAGER', 'EMPLOYEE']);
});

test('normalizeUserRole never defaults unknown/legacy roles to ADMIN', () => {
  assert.equal(normalizeUserRole('ADMIN'), 'ADMIN');
  assert.equal(normalizeUserRole('admin '), 'ADMIN');
  assert.equal(normalizeUserRole('manager'), 'MANAGER');
  assert.equal(normalizeUserRole('EMPLOYEE'), 'EMPLOYEE');
  assert.equal(normalizeUserRole('Sales Director'), 'EMPLOYEE');
  assert.equal(normalizeUserRole(''), 'EMPLOYEE');
  assert.equal(normalizeUserRole(null), 'EMPLOYEE');
  assert.equal(normalizeUserRole(undefined), 'EMPLOYEE');
});

test('ADMIN has full CRM, deletion, user management, and industry admin permissions', () => {
  const perms = getRolePermissions('ADMIN');
  assert.equal(perms.isAdmin, true);
  assert.equal(perms.canViewAllRecords, true);
  assert.equal(perms.canAddRecords, true);
  assert.equal(perms.canEditAuthorizedRecords, true);
  assert.equal(perms.canDeleteRecords, true);
  assert.equal(perms.canManageUsers, true);
  assert.equal(perms.canAssignRoles, true);
  assert.equal(perms.canManageIndustries, true);
  assert.equal(perms.canAccessAdminSettings, true);
  assert.equal(perms.canViewAnalytics, true);
  assert.equal(perms.canViewWorkspaces, true);
  assert.equal(perms.canReassignRecords, true);
});

test('MANAGER can view/edit all operational CRM records and reports, but cannot delete or manage roles/admin settings', () => {
  const perms = getRolePermissions('MANAGER');
  assert.equal(perms.isManager, true);
  assert.equal(perms.canViewAllRecords, true);
  assert.equal(perms.canAddRecords, true);
  assert.equal(perms.canEditAuthorizedRecords, true);
  assert.equal(perms.canViewAnalytics, true);
  assert.equal(perms.canViewWorkspaces, true);
  assert.equal(perms.canReassignRecords, true);

  // Restricted actions
  assert.equal(perms.canDeleteRecords, false);
  assert.equal(perms.canManageUsers, false);
  assert.equal(perms.canAssignRoles, false);
  assert.equal(perms.canManageIndustries, false);
  assert.equal(perms.canAccessAdminSettings, false);
});

test('EMPLOYEE can only access daily work features and cannot delete, manage users, assign roles, or access admin settings', () => {
  const perms = getRolePermissions('EMPLOYEE');
  assert.equal(perms.isEmployee, true);
  assert.equal(perms.canAddRecords, true);
  assert.equal(perms.canEditAuthorizedRecords, true);

  // Restricted actions
  assert.equal(perms.canViewAllRecords, false);
  assert.equal(perms.canDeleteRecords, false);
  assert.equal(perms.canManageUsers, false);
  assert.equal(perms.canAssignRoles, false);
  assert.equal(perms.canManageIndustries, false);
  assert.equal(perms.canAccessAdminSettings, false);
  assert.equal(perms.canViewAnalytics, false);
  assert.equal(perms.canViewWorkspaces, false);
  assert.equal(perms.canReassignRecords, false);
});

test('navigation section access matches role permissions', () => {
  const allSections: NavSection[] = [
    'dashboard',
    'customers',
    'leads',
    'pipeline',
    'projects',
    'tasks',
    'communication',
    'workspaces',
    'manage-industries',
    'analytics',
    'notifications',
    'user-management',
    'settings',
  ];

  for (const section of allSections) {
    assert.equal(canAccessSection('ADMIN', section), true);
  }

  assert.equal(canAccessSection('MANAGER', 'analytics'), true);
  assert.equal(canAccessSection('MANAGER', 'workspaces'), true);
  assert.equal(canAccessSection('MANAGER', 'user-management'), false);
  assert.equal(canAccessSection('MANAGER', 'manage-industries'), false);

  assert.equal(canAccessSection('EMPLOYEE', 'dashboard'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'customers'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'leads'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'pipeline'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'projects'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'tasks'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'communication'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'notifications'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'settings'), true);
  assert.equal(canAccessSection('EMPLOYEE', 'user-management'), false);
  assert.equal(canAccessSection('EMPLOYEE', 'manage-industries'), false);
  assert.equal(canAccessSection('EMPLOYEE', 'analytics'), false);
  assert.equal(canAccessSection('EMPLOYEE', 'workspaces'), false);
});

test('email normalization and validation handle casing and whitespace consistently', () => {
  assert.equal(normalizeEmail('  Admin.User@Company.IN '), 'admin.user@company.in');
  assert.equal(isValidEmail('User@Domain.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);
});

test('role assignment blocks non-admins and prevents case-insensitive self-assignment', () => {
  // Non-admins rejected
  assert.equal(
    canAssignRoleToTarget({
      actorRole: 'MANAGER',
      actorUserId: 'mgr-1',
      actorEmail: 'mgr@company.in',
      targetUserId: 'emp-1',
      targetEmail: 'emp@company.in',
    }).allowed,
    false
  );
  assert.equal(
    canAssignRoleToTarget({
      actorRole: 'EMPLOYEE',
      actorUserId: 'emp-1',
      actorEmail: 'emp@company.in',
      targetUserId: 'emp-2',
      targetEmail: 'emp2@company.in',
    }).allowed,
    false
  );

  // Self-assignment rejected (by userId or case-insensitive email)
  assert.equal(
    canAssignRoleToTarget({
      actorRole: 'ADMIN',
      actorUserId: 'adm-1',
      actorEmail: 'admin@company.in',
      targetUserId: 'adm-1',
      targetEmail: 'other@company.in',
    }).allowed,
    false
  );
  assert.equal(
    canAssignRoleToTarget({
      actorRole: 'ADMIN',
      actorUserId: 'adm-1',
      actorEmail: 'admin@company.in',
      targetEmail: '  ADMIN@Company.IN ',
    }).allowed,
    false
  );

  // Valid Admin -> other user or pre-registration email allowed
  assert.equal(
    canAssignRoleToTarget({
      actorRole: 'ADMIN',
      actorUserId: 'adm-1',
      actorEmail: 'admin@company.in',
      targetUserId: 'emp-1',
      targetEmail: 'Employee@Company.in',
    }).allowed,
    true
  );
  assert.equal(
    canAssignRoleToTarget({
      actorRole: 'ADMIN',
      actorUserId: 'adm-1',
      actorEmail: 'admin@company.in',
      targetEmail: 'new.hire@company.in',
    }).allowed,
    true
  );
});
