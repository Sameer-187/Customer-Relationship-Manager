import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Info,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { ManagedUserRecord, UserRole } from '../../types/crm';
import {
  canAssignRoleToTarget,
  isValidEmail,
  normalizeEmail,
  ROLE_LABELS,
  USER_ROLES,
} from '../../utils/permissions';
import { DataTable, TableColumn } from '../ui/DataTable';
import { StatusBadge } from '../ui/StatusBadge';

export const UserManagementView: React.FC = () => {
  const {
    activeEmployeeId,
    userProfile,
    permissions,
    managedUsers,
    userRoles,
    assignUserRoleByEmail,
    setUserAccountStatus,
    removeLocalEmployee,
    switchActiveUser,
    setActiveSection,
    isSyncing,
  } = useCrmStore();

  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [roleInput, setRoleInput] = useState<UserRole>('EMPLOYEE');
  const [emailTouched, setEmailTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});

  const emailInputRef = useRef<HTMLInputElement>(null);

  const trimmedNormalizedEmail = normalizeEmail(emailInput);
  const inlineEmailError = useMemo(() => {
    if (!emailTouched) return null;
    if (!trimmedNormalizedEmail) return 'Enter a user email address.';
    if (!isValidEmail(trimmedNormalizedEmail)) return 'Enter a valid email address (e.g., name@company.in).';
    if (normalizeEmail(userProfile.email) === trimmedNormalizedEmail) {
      return 'You cannot assign or change your own role.';
    }
    return null;
  }, [emailTouched, trimmedNormalizedEmail, userProfile.email]);

  const counts = useMemo(() => {
    return {
      total: managedUsers.length,
      admins: managedUsers.filter((u) => u.role === 'ADMIN').length,
      managers: managedUsers.filter((u) => u.role === 'MANAGER').length,
      employees: managedUsers.filter((u) => u.role === 'EMPLOYEE').length,
      active: managedUsers.filter((u) => u.status === 'Active').length,
    };
  }, [managedUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        ROLE_LABELS[u.role].toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q)
      );
    });
  }, [managedUsers, searchQuery, roleFilter]);

  if (!permissions.canManageUsers) {
    return (
      <div className="crm-panel mx-auto max-w-xl rounded-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B263B] text-[#D4C4A8]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-[#0D1B2A]">Admin Role Required</h1>
        <p className="mt-1.5 text-sm text-[#415A77]">
          Local User Management is hidden when operating as a Manager or Employee. You can switch
          back to a local Admin profile in Settings.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
          >
            Open Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#0D1B2A]"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleAssignByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailTouched(true);
    setFormError(null);
    setFormSuccess(null);

    const targetRecord = managedUsers.find((u) => u.email === trimmedNormalizedEmail);
    const check = canAssignRoleToTarget({
      actorRole: userProfile.role,
      actorUserId: activeEmployeeId,
      actorEmail: userProfile.email,
      targetUserId: targetRecord?.userId,
      targetEmail: trimmedNormalizedEmail,
    });

    if (!check.allowed) {
      setFormError(check.reason ?? 'Cannot assign role.');
      emailInputRef.current?.focus();
      return;
    }

    const result = await assignUserRoleByEmail(
      trimmedNormalizedEmail,
      roleInput,
      nameInput.trim() || undefined
    );
    if (result) {
      setFormSuccess(
        result.outcome === 'updated'
          ? `Role updated: ${result.email} is now ${ROLE_LABELS[result.role]}.`
          : `Added local user ${result.email} with the ${ROLE_LABELS[result.role]} role.`
      );
      setNameInput('');
      setEmailInput('');
      setEmailTouched(false);
    }
  };

  const handleApplyRowRole = async (row: ManagedUserRecord) => {
    setFormError(null);
    setFormSuccess(null);
    const nextRole = draftRoles[row.id] ?? row.role;
    if (nextRole === row.role) return;

    const result = await assignUserRoleByEmail(row.email, nextRole);
    if (result) {
      setDraftRoles((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
      setFormSuccess(`Updated ${result.email} to ${ROLE_LABELS[result.role]}.`);
    }
  };

  const roleTone = (role: UserRole): 'navy' | 'blue' | 'sage' => {
    if (role === 'ADMIN') return 'navy';
    if (role === 'MANAGER') return 'blue';
    return 'sage';
  };

  const statusTone = (status: ManagedUserRecord['status']): 'sage' | 'beige' | 'navy' => {
    if (status === 'Active') return 'sage';
    if (status === 'Pending Registration') return 'beige';
    return 'navy';
  };

  const columns: TableColumn<ManagedUserRecord>[] = [
    {
      key: 'name',
      label: 'User Name',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#0D1B2A]">{r.name}</span>
          {r.isCurrentUser && (
            <span className="rounded-full bg-[#EDE6D3] px-2 py-0.5 text-[10px] font-bold text-[#415A77] ring-1 ring-[#D4C4A8]">
              Active
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email Address',
      sortable: true,
      sortValue: (r) => r.email,
      render: (r) => <span className="font-mono text-xs text-[#1B263B]">{r.email}</span>,
    },
    {
      key: 'role',
      label: 'Current Role',
      sortable: true,
      sortValue: (r) => ROLE_LABELS[r.role],
      render: (r) => <StatusBadge label={ROLE_LABELS[r.role]} tone={roleTone(r.role)} />,
    },
    {
      key: 'status',
      label: 'Account Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge label={r.status} tone={statusTone(r.status)} />,
    },
    {
      key: 'actions',
      label: 'Role Management Actions',
      align: 'right',
      render: (r) => {
        const selectedRole = draftRoles[r.id] ?? r.role;
        const isDirty = selectedRole !== r.role;

        if (r.isCurrentUser) {
          return (
            <span className="text-xs font-medium text-[#415A77]">
              Current active user
            </span>
          );
        }

        return (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <label htmlFor={`role-select-${r.id}`} className="sr-only">
              Select role for {r.email}
            </label>
            <select
              id={`role-select-${r.id}`}
              value={selectedRole}
              disabled={isSyncing}
              onChange={(e) =>
                setDraftRoles((prev) => ({
                  ...prev,
                  [r.id]: e.target.value as UserRole,
                }))
              }
              className="rounded-lg border border-[#D4C4A8] bg-[#F4F1DE] px-2 py-1 text-xs font-semibold text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
            >
              {USER_ROLES.map((roleOpt) => (
                <option key={roleOpt} value={roleOpt}>
                  {ROLE_LABELS[roleOpt]}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!isDirty || isSyncing}
              onClick={() => void handleApplyRowRole(r)}
              className="rounded-lg bg-[#415A77] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#1B263B] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Apply
            </button>

            {r.status === 'Active' && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void switchActiveUser(r.id)}
                title={`Switch active browser profile to ${r.name}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2 py-1 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77]"
              >
                <ArrowLeftRight className="h-3 w-3 text-[#415A77]" aria-hidden="true" />
                Switch
              </button>
            )}

            <button
              type="button"
              disabled={isSyncing}
              onClick={() =>
                void setUserAccountStatus(
                  r.id,
                  r.status === 'Active' ? 'Disabled' : 'Active'
                )
              }
              className="rounded-lg border border-[#D4C4A8] bg-[#EDE6D3] px-2 py-1 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77]"
            >
              {r.status === 'Active' ? 'Disable' : 'Activate'}
            </button>

            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void removeLocalEmployee(r.id)}
              aria-label={`Remove ${r.email}`}
              title="Remove local user"
              className="inline-flex items-center rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] p-1.5 text-[#1B263B] hover:border-[#0D1B2A] hover:bg-[#1B263B] hover:text-[#F4F1DE]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Local User Management</h1>
        <p className="mt-1 text-sm text-[#415A77]">
          Manage local team profiles and Admin, Manager, and Employee roles stored in browser IndexedDB.
        </p>
      </div>

      {/* Security Disclaimer */}
      <div
        role="note"
        className="crm-beige-card flex items-start gap-3 rounded-2xl p-4 text-xs text-[#0D1B2A]"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B263B]" aria-hidden="true" />
        <div>
          <strong className="font-bold">Local Browser Convenience Only (Not Secure Authentication):</strong>{' '}
          This CRM runs offline in your browser with IndexedDB and has no backend server. Roles
          control visible sections and actions for local workflow convenience only; anyone with
          access to this browser or DevTools can inspect or modify IndexedDB data.
        </div>
      </div>

      {/* Role Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="crm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#415A77]">
            <span>Total Users</span>
            <Users className="h-4 w-4 text-[#415A77]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#0D1B2A] tabular-nums">
            {counts.total}
          </div>
        </div>
        <div className="crm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#415A77]">
            <span>Admins</span>
            <ShieldCheck className="h-4 w-4 text-[#0D1B2A]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#0D1B2A] tabular-nums">{counts.admins}</div>
        </div>
        <div className="crm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#415A77]">
            <span>Managers</span>
            <UserCheck className="h-4 w-4 text-[#415A77]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#0D1B2A] tabular-nums">
            {counts.managers}
          </div>
        </div>
        <div className="crm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#415A77]">
            <span>Employees</span>
            <UserPlus className="h-4 w-4 text-[#778D7A]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#0D1B2A] tabular-nums">
            {counts.employees}
          </div>
        </div>
        <div className="crm-card col-span-2 rounded-2xl p-4 sm:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#415A77]">
            <span>Active</span>
            <CheckCircle2 className="h-4 w-4 text-[#778D7A]" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#0D1B2A] tabular-nums">
            {counts.active}
          </div>
        </div>
      </div>

      {/* Add / Assign Local Role Form */}
      <section className="crm-panel rounded-2xl p-6" aria-labelledby="assign-role-heading">
        <div className="border-b border-[#D4C4A8] pb-3">
          <h2 id="assign-role-heading" className="text-sm font-bold text-[#0D1B2A]">
            Add User or Assign Role by Email
          </h2>
          <p className="mt-0.5 text-xs text-[#415A77]">
            Updates an existing local user&apos;s role or creates a new local team member in IndexedDB.
          </p>
        </div>

        <form
          onSubmit={handleAssignByEmail}
          aria-labelledby="assign-role-heading"
          className="mt-4 space-y-4"
        >
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#1B263B] bg-[#1B263B] px-3.5 py-2.5 text-xs font-medium text-[#F4F1DE]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4C4A8]" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-[#778D7A] bg-[#778D7A]/20 px-3.5 py-2.5 text-xs font-semibold text-[#0D1B2A]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#415A77]" aria-hidden="true" />
              <span>{formSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-start">
            <div className="md:col-span-3">
              <label
                htmlFor="assign-role-name"
                className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
              >
                Full Name (Optional)
              </label>
              <input
                id="assign-role-name"
                name="name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g., Priya Sharma"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="assign-role-email"
                className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
              >
                Email Address <span aria-hidden="true">*</span>
              </label>
              <input
                ref={emailInputRef}
                id="assign-role-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  if (formError) setFormError(null);
                }}
                onBlur={() => setEmailTouched(true)}
                aria-invalid={inlineEmailError ? 'true' : 'false'}
                aria-describedby={inlineEmailError ? 'assign-role-email-error' : 'assign-role-email-help'}
                placeholder="teammate@company.in"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
              {inlineEmailError ? (
                <p id="assign-role-email-error" className="mt-1 text-xs font-semibold text-[#1B263B]">
                  {inlineEmailError}
                </p>
              ) : (
                <p id="assign-role-email-help" className="mt-1 text-[11px] text-[#415A77]">
                  Case-insensitive matching across local users.
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="assign-role-select"
                className="mb-1 block text-xs font-semibold text-[#0D1B2A]"
              >
                Role <span aria-hidden="true">*</span>
              </label>
              <select
                id="assign-role-select"
                name="role"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value as UserRole)}
                className="h-[38px] w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-sm font-semibold text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              >
                <option value="ADMIN">Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="EMPLOYEE">Employee</option>
              </select>
            </div>

            <div className="md:col-span-3 md:pt-5">
              <button
                type="submit"
                disabled={isSyncing}
                className="inline-flex h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#415A77] px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Assign / Add User
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Local Users Table */}
      <div className="space-y-3">
        <div className="crm-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#415A77]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name, email, role, or status..."
              aria-label="Search local users"
              className="h-9 w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] pr-3 pl-9 text-xs text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'ALL' | UserRole)}
              className="h-9 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-xs font-semibold text-[#0D1B2A]"
            >
              <option value="ALL">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="MANAGER">Manager</option>
              <option value="EMPLOYEE">Employee</option>
            </select>

            <span className="rounded-full bg-[#D4C4A8]/65 px-2.5 py-1 text-xs font-bold text-[#0D1B2A] tabular-nums">
              {filteredUsers.length} {filteredUsers.length === 1 ? 'user' : 'users'}
            </span>
          </div>
        </div>

        <DataTable
          caption="Local CRM users and role assignments"
          columns={columns}
          rows={filteredUsers}
          emptyMessage="No local users match your search filters."
        />
      </div>

      {/* Role Definitions Stored in IndexedDB */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {userRoles.map((roleDef) => (
          <div key={roleDef.role} className="crm-card rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0D1B2A]">{roleDef.label}</h3>
              <StatusBadge label={roleDef.role} tone={roleTone(roleDef.role)} showDot={false} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#415A77]">{roleDef.description}</p>
          </div>
        ))}
      </section>
    </div>
  );
};
