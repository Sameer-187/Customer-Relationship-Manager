import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CommunicationRecord,
  CrmBackupPayload,
  Customer,
  Deal,
  IndustryConfig,
  IndustryIconName,
  IndustryId,
  IndustryModuleItem,
  Lead,
  LocalEmployee,
  ManagedUserRecord,
  NavSection,
  NotificationItem,
  Project,
  TaskItem,
  TaskStatus,
  TeamMemberSummary,
  UserProfile,
  UserRole,
  UserRoleRecord,
  WorkspaceScope,
} from '../types/crm';
import { buildDefaultIndustryConfig, createIndustrySlug } from '../data/industries';
import { SEED_USER_PROFILE } from '../data/seedData';
import { getDefaultProbabilityForStage } from '../utils/format';
import {
  canAccessSection,
  canAssignRoleToTarget,
  getRolePermissions,
  normalizeEmail,
  RolePermissions,
} from '../utils/permissions';
import {
  deleteCrmRecord,
  deleteCustomerCascadeDb,
  deleteIndustryCascadeDb,
  exportCrmBackupDb,
  generateId,
  initAndLoadCrmDb,
  markAllNotificationsReadDb,
  putCrmRecord,
  resetCrmDatabaseToSeedDb,
  restoreCrmBackupDb,
  saveCrmSettingDb,
  STORE_NAMES,
} from '../lib/crmIndexedDb';

interface CrmState {
  customers: Customer[];
  leads: Lead[];
  deals: Deal[];
  projects: Project[];
  tasks: TaskItem[];
  communications: CommunicationRecord[];
  notifications: NotificationItem[];
  industries: Record<IndustryId, IndustryConfig>;
  employees: LocalEmployee[];
  userRoles: UserRoleRecord[];
  activeEmployeeId: string;
  userProfile: UserProfile;
}

const EMPTY_STATE: CrmState = {
  customers: [],
  leads: [],
  deals: [],
  projects: [],
  tasks: [],
  communications: [],
  notifications: [],
  industries: {},
  employees: [],
  userRoles: [],
  activeEmployeeId: '',
  userProfile: SEED_USER_PROFILE,
};

interface CrmContextValue extends CrmState {
  isLoadingData: boolean;
  isSyncing: boolean;
  dbError: string | null;
  clearDbError: () => void;
  refreshData: () => Promise<void>;

  permissions: RolePermissions;
  teamMembers: TeamMemberSummary[];
  managedUsers: ManagedUserRecord[];
  switchActiveUser: (employeeId: string) => Promise<void>;
  assignUserRoleByEmail: (
    email: string,
    role: UserRole,
    name?: string
  ) => Promise<{ outcome: 'updated' | 'created'; email: string; role: UserRole } | null>;
  setUserAccountStatus: (userId: string, status: 'Active' | 'Disabled') => Promise<void>;
  removeLocalEmployee: (employeeId: string) => Promise<void>;

  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  workspaceScope: WorkspaceScope;
  setWorkspaceScope: (scope: WorkspaceScope) => void;
  focusedIndustry: IndustryId;
  setFocusedIndustry: (id: IndustryId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (message: string) => void;

  // Industry Management
  createIndustry: (input: {
    name: string;
    description: string;
    icon: IndustryIconName;
    accentHex: string;
  }) => Promise<IndustryConfig | null>;
  updateIndustry: (
    id: IndustryId,
    patch: Partial<
      Pick<
        IndustryConfig,
        'name' | 'shortName' | 'description' | 'icon' | 'accentHex' | 'pipelineStages' | 'customFields'
      >
    >
  ) => Promise<void>;
  deleteIndustry: (id: IndustryId) => Promise<void>;

  // CRUD actions
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Promise<Customer | null>;
  updateCustomer: (id: string, patch: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;

  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => Promise<void>;
  updateLead: (id: string, patch: Partial<Lead>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  convertLead: (leadId: string) => Promise<void>;

  addDeal: (deal: Omit<Deal, 'id' | 'updatedAt'>) => Promise<void>;
  updateDeal: (id: string, patch: Partial<Deal>) => Promise<void>;
  moveDealStage: (dealId: string, newStage: string) => Promise<void>;

  addProject: (project: Omit<Project, 'id'>) => Promise<void>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;

  addTask: (task: Omit<TaskItem, 'id'>) => Promise<void>;
  updateTask: (id: string, patch: Partial<TaskItem>) => Promise<void>;
  toggleTaskStatus: (id: string, status?: TaskStatus) => Promise<void>;

  addCommunication: (record: Omit<CommunicationRecord, 'id' | 'timestamp'>) => Promise<void>;

  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  toggleIndustryWorkflow: (industryId: IndustryId, workflowId: string) => Promise<void>;
  addIndustryModuleItem: (
    industryId: IndustryId,
    item: Omit<IndustryModuleItem, 'id' | 'updatedAt'>
  ) => Promise<void>;
  cycleModuleItemStatus: (industryId: IndustryId, itemId: string) => Promise<void>;

  updateUserProfile: (patch: Partial<UserProfile>) => void;
  saveUserProfile: () => Promise<void>;

  // Backup & Restore
  exportBackupPayload: () => Promise<CrmBackupPayload | null>;
  restoreFromBackupPayload: (payload: CrmBackupPayload) => Promise<boolean>;
  resetDemoData: () => Promise<void>;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<CrmState>(EMPTY_STATE);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const [activeSection, setActiveSectionState] = useState<NavSection>('dashboard');
  const [workspaceScope, setWorkspaceScopeState] = useState<WorkspaceScope>('all');
  const [focusedIndustry, setFocusedIndustry] = useState<IndustryId>('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  const clearDbError = useCallback(() => setDbError(null), []);

  const permissions = useMemo(
    () => getRolePermissions(data.userProfile.role),
    [data.userProfile.role]
  );

  const setActiveSection = useCallback(
    (section: NavSection) => {
      if (!canAccessSection(data.userProfile.role, section)) {
        setActiveSectionState('dashboard');
        return;
      }
      setActiveSectionState(section);
    },
    [data.userProfile.role]
  );

  useEffect(() => {
    if (!canAccessSection(data.userProfile.role, activeSection)) {
      setActiveSectionState('dashboard');
    }
  }, [data.userProfile.role, activeSection]);

  const applyLoadedDataset = useCallback(
    (loaded: Awaited<ReturnType<typeof initAndLoadCrmDb>>) => {
      setData({
        industries: loaded.industries,
        customers: loaded.customers,
        leads: loaded.leads,
        deals: loaded.deals,
        projects: loaded.projects,
        tasks: loaded.tasks,
        communications: loaded.activities,
        notifications: loaded.notifications,
        employees: loaded.employees,
        userRoles: loaded.userRoles,
        activeEmployeeId: loaded.activeEmployeeId,
        userProfile: loaded.userProfile,
      });
      setFocusedIndustry((prev) => {
        if (prev && loaded.industries[prev]) return prev;
        return Object.keys(loaded.industries)[0] ?? '';
      });
      if (loaded.recoveredFromCorruption) {
        showToast('Recovered from invalid records in local IndexedDB');
      }
    },
    [showToast]
  );

  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    setDbError(null);
    try {
      const loaded = await initAndLoadCrmDb();
      applyLoadedDataset(loaded);
    } catch (err) {
      setDbError(
        err instanceof Error
          ? err.message
          : 'Unable to open browser IndexedDB storage.'
      );
    } finally {
      setIsLoadingData(false);
    }
  }, [applyLoadedDataset]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const setWorkspaceScope = (scope: WorkspaceScope) => {
    setWorkspaceScopeState(scope);
    if (scope !== 'all' && data.industries[scope]) {
      setFocusedIndustry(scope);
    }
  };

  const runDbAction = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setIsSyncing(true);
    setDbError(null);
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'IndexedDB operation failed.';
      setDbError(msg);
      return null;
    } finally {
      setIsSyncing(false);
    }
  };

  // Convenience local role-based visibility (Admin & Manager see all; Employee sees owned/assigned)
  const visibleCustomers = useMemo(() => {
    if (permissions.canViewAllRecords) return data.customers;
    const uid = data.activeEmployeeId;
    return data.customers.filter((c) => c.userId === uid || c.assignedTo === uid);
  }, [data.customers, permissions.canViewAllRecords, data.activeEmployeeId]);

  const visibleCustomerIds = useMemo(
    () => new Set(visibleCustomers.map((c) => c.id)),
    [visibleCustomers]
  );

  const visibleLeads = useMemo(() => {
    if (permissions.canViewAllRecords) return data.leads;
    const uid = data.activeEmployeeId;
    return data.leads.filter(
      (l) =>
        l.userId === uid ||
        l.assignedTo === uid ||
        (l.customerId ? visibleCustomerIds.has(l.customerId) : false)
    );
  }, [data.leads, permissions.canViewAllRecords, data.activeEmployeeId, visibleCustomerIds]);

  const visibleDeals = useMemo(() => {
    if (permissions.canViewAllRecords) return data.deals;
    const uid = data.activeEmployeeId;
    return data.deals.filter(
      (d) => d.userId === uid || d.assignedTo === uid || visibleCustomerIds.has(d.customerId)
    );
  }, [data.deals, permissions.canViewAllRecords, data.activeEmployeeId, visibleCustomerIds]);

  const visibleProjects = useMemo(() => {
    if (permissions.canViewAllRecords) return data.projects;
    const uid = data.activeEmployeeId;
    return data.projects.filter(
      (p) => p.userId === uid || p.assignedTo === uid || visibleCustomerIds.has(p.customerId)
    );
  }, [data.projects, permissions.canViewAllRecords, data.activeEmployeeId, visibleCustomerIds]);

  const visibleTasks = useMemo(() => {
    if (permissions.canViewAllRecords) return data.tasks;
    const uid = data.activeEmployeeId;
    return data.tasks.filter((t) => t.userId === uid || t.assignedTo === uid);
  }, [data.tasks, permissions.canViewAllRecords, data.activeEmployeeId]);

  const visibleCommunications = useMemo(() => {
    if (permissions.canViewAllRecords) return data.communications;
    const uid = data.activeEmployeeId;
    return data.communications.filter(
      (c) => c.userId === uid || visibleCustomerIds.has(c.customerId)
    );
  }, [data.communications, permissions.canViewAllRecords, data.activeEmployeeId, visibleCustomerIds]);

  const teamMembers = useMemo<TeamMemberSummary[]>(
    () =>
      data.employees
        .filter((e) => e.status === 'Active')
        .map((e) => ({ id: e.id, name: e.name, email: e.email, role: e.role })),
    [data.employees]
  );

  const managedUsers = useMemo<ManagedUserRecord[]>(
    () =>
      data.employees.map((e) => ({
        id: e.id,
        userId: e.id,
        name: e.name,
        email: e.email,
        role: e.role,
        status: e.status,
        createdAt: e.createdAt,
        isCurrentUser: e.id === data.activeEmployeeId,
        isPendingRegistration: false,
      })),
    [data.employees, data.activeEmployeeId]
  );

  const switchActiveUser: CrmContextValue['switchActiveUser'] = async (employeeId) => {
    const target = data.employees.find((e) => e.id === employeeId);
    if (!target) return;
    if (target.status === 'Disabled') {
      setDbError('Cannot switch to a disabled user account. Activate it first.');
      return;
    }
    await runDbAction(async () => {
      await saveCrmSettingDb('activeEmployeeId', target.id);
      setData((prev) => ({
        ...prev,
        activeEmployeeId: target.id,
        userProfile: {
          id: target.id,
          name: target.name,
          role: target.role,
          email: target.email,
          region: target.region,
          currency: 'INR',
          emailDigest: target.emailDigest,
          status: target.status,
        },
      }));
      showToast(`Switched local profile to ${target.name} (${target.role})`);
    });
  };

  const assignUserRoleByEmail: CrmContextValue['assignUserRoleByEmail'] = async (
    email,
    role,
    name
  ) => {
    const normalized = normalizeEmail(email);
    const existing = data.employees.find((e) => e.email === normalized);
    const check = canAssignRoleToTarget({
      actorRole: data.userProfile.role,
      actorUserId: data.activeEmployeeId,
      actorEmail: data.userProfile.email,
      targetUserId: existing?.id,
      targetEmail: normalized,
    });
    if (!check.allowed) {
      setDbError(check.reason ?? 'Permission denied.');
      return null;
    }

    return runDbAction(async () => {
      if (existing) {
        const updated: LocalEmployee = {
          ...existing,
          role,
          name: name?.trim() ? name.trim() : existing.name,
        };
        await putCrmRecord(STORE_NAMES.employees, updated);
        setData((prev) => ({
          ...prev,
          employees: prev.employees.map((e) => (e.id === updated.id ? updated : e)),
        }));
        showToast(`Updated ${updated.email} to ${role}`);
        return { outcome: 'updated' as const, email: updated.email, role };
      }

      const created: LocalEmployee = {
        id: generateId('emp'),
        name: name?.trim() || normalized.split('@')[0] || 'CRM User',
        email: normalized,
        role,
        status: 'Active',
        region: 'India (IST)',
        emailDigest: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      await putCrmRecord(STORE_NAMES.employees, created);
      setData((prev) => ({
        ...prev,
        employees: [...prev.employees, created],
      }));
      showToast(`Added local user ${created.email} (${role})`);
      return { outcome: 'created' as const, email: created.email, role };
    });
  };

  const setUserAccountStatus: CrmContextValue['setUserAccountStatus'] = async (userId, status) => {
    if (!permissions.canManageUsers) {
      setDbError('Only Admins can update local user status.');
      return;
    }
    if (userId === data.activeEmployeeId) {
      setDbError('You cannot disable the currently active local user.');
      return;
    }
    const target = data.employees.find((e) => e.id === userId);
    if (!target) return;

    await runDbAction(async () => {
      const updated: LocalEmployee = { ...target, status };
      await putCrmRecord(STORE_NAMES.employees, updated);
      setData((prev) => ({
        ...prev,
        employees: prev.employees.map((e) => (e.id === userId ? updated : e)),
      }));
      showToast(`Account ${status === 'Active' ? 'activated' : 'disabled'}`);
    });
  };

  const removeLocalEmployee: CrmContextValue['removeLocalEmployee'] = async (employeeId) => {
    if (!permissions.canManageUsers) {
      setDbError('Only Admins can remove local users.');
      return;
    }
    if (employeeId === data.activeEmployeeId) {
      setDbError('You cannot remove the currently active local user.');
      return;
    }
    await runDbAction(async () => {
      await deleteCrmRecord(STORE_NAMES.employees, employeeId);
      setData((prev) => ({
        ...prev,
        employees: prev.employees.filter((e) => e.id !== employeeId),
      }));
      showToast('Local user removed');
    });
  };

  const createIndustry: CrmContextValue['createIndustry'] = async (input) => {
    if (!permissions.canManageIndustries) {
      setDbError('Only Admins can create industries.');
      return null;
    }
    return runDbAction(async () => {
      const existingIds = Object.keys(data.industries);
      const id = createIndustrySlug(input.name, existingIds);
      const created = buildDefaultIndustryConfig({
        id,
        name: input.name,
        description: input.description,
        icon: input.icon,
        accentHex: input.accentHex,
      });
      const notif: NotificationItem = {
        id: generateId('notif'),
        title: `Industry Added: ${created.name}`,
        message: 'Workspace saved locally in IndexedDB.',
        industry: created.id,
        category: 'System',
        timestamp: new Date().toISOString().slice(0, 10),
        read: false,
        targetSection: 'workspaces',
      };
      await putCrmRecord(STORE_NAMES.industries, created);
      await putCrmRecord(STORE_NAMES.notifications, notif);
      setData((prev) => ({
        ...prev,
        industries: { ...prev.industries, [created.id]: created },
        notifications: [notif, ...prev.notifications],
      }));
      showToast(`Created "${created.name}" workspace`);
      return created;
    });
  };

  const updateIndustry: CrmContextValue['updateIndustry'] = async (id, patch) => {
    if (!permissions.canManageIndustries) {
      setDbError('Only Admins can update industries.');
      return;
    }
    const target = data.industries[id];
    if (!target) return;
    const nextName = patch.name !== undefined ? patch.name.trim() : target.name;
    const nextShort =
      patch.shortName ??
      (nextName.length > 22 ? `${nextName.slice(0, 20).trim()}…` : nextName);
    const updated: IndustryConfig = {
      ...target,
      ...patch,
      name: nextName || target.name,
      shortName: nextShort || target.shortName,
    };

    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.industries, updated);
      setData((prev) => ({
        ...prev,
        industries: { ...prev.industries, [id]: updated },
      }));
      showToast('Industry details updated');
    });
  };

  const deleteIndustry: CrmContextValue['deleteIndustry'] = async (id) => {
    if (!permissions.canManageIndustries) {
      setDbError('Only Admins can delete industries.');
      return;
    }
    const remainingKeys = Object.keys(data.industries).filter((k) => k !== id);
    if (remainingKeys.length === 0) return;
    const targetName = data.industries[id]?.name ?? 'Industry';

    await runDbAction(async () => {
      await deleteIndustryCascadeDb(id);
      setData((prev) => {
        const nextIndustries = { ...prev.industries };
        delete nextIndustries[id];
        return {
          ...prev,
          industries: nextIndustries,
          customers: prev.customers.filter((c) => c.industry !== id),
          leads: prev.leads.filter((l) => l.industry !== id),
          deals: prev.deals.filter((d) => d.industry !== id),
          projects: prev.projects.filter((p) => p.industry !== id),
          tasks: prev.tasks.filter((t) => t.industry !== id),
          communications: prev.communications.filter((c) => c.industry !== id),
          notifications: prev.notifications.filter((n) => n.industry !== id),
        };
      });
      if (workspaceScope === id) setWorkspaceScopeState('all');
      if (focusedIndustry === id) setFocusedIndustry(remainingKeys[0]);
      showToast(`Deleted "${targetName}"`);
    });
  };

  const addCustomer: CrmContextValue['addCustomer'] = async (input) => {
    return runDbAction(async () => {
      const created: Customer = {
        ...input,
        id: generateId('cust'),
        userId: data.activeEmployeeId,
        assignedTo: input.assignedTo ?? data.activeEmployeeId,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const notif: NotificationItem = {
        id: generateId('notif'),
        title: `New Customer: ${created.name}`,
        message: `Added to ${data.industries[created.industry]?.name ?? created.industry} workspace.`,
        industry: created.industry,
        category: 'System',
        timestamp: new Date().toISOString().slice(0, 10),
        read: false,
        targetSection: 'customers',
      };
      await putCrmRecord(STORE_NAMES.customers, created);
      await putCrmRecord(STORE_NAMES.notifications, notif);
      setData((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
        notifications: [notif, ...prev.notifications],
      }));
      showToast(`Added customer "${created.name}"`);
      return created;
    });
  };

  const updateCustomer: CrmContextValue['updateCustomer'] = async (id, patch) => {
    const existing = data.customers.find((c) => c.id === id);
    if (!existing) return;
    const updated: Customer = { ...existing, ...patch };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.customers, updated);
      setData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === id ? updated : c)),
      }));
      showToast('Customer updated');
    });
  };

  const deleteCustomer: CrmContextValue['deleteCustomer'] = async (id) => {
    if (!permissions.canDeleteRecords) {
      setDbError('Permission denied: only Admins can delete customer records.');
      return;
    }
    await runDbAction(async () => {
      await deleteCustomerCascadeDb(id);
      setData((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
        leads: prev.leads.map((l) =>
          l.customerId === id || l.convertedCustomerId === id
            ? {
                ...l,
                customerId: l.customerId === id ? undefined : l.customerId,
                customerName: l.customerId === id ? undefined : l.customerName,
                convertedCustomerId: l.convertedCustomerId === id ? undefined : l.convertedCustomerId,
              }
            : l
        ),
      }));
      showToast('Customer deleted');
    });
  };

  const addLead: CrmContextValue['addLead'] = async (input) => {
    await runDbAction(async () => {
      const created: Lead = {
        ...input,
        id: generateId('lead'),
        userId: data.activeEmployeeId,
        assignedTo: input.assignedTo ?? data.activeEmployeeId,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      await putCrmRecord(STORE_NAMES.leads, created);
      setData((prev) => ({ ...prev, leads: [created, ...prev.leads] }));
      showToast(`Added lead "${created.company}"`);
    });
  };

  const updateLead: CrmContextValue['updateLead'] = async (id, patch) => {
    const existing = data.leads.find((l) => l.id === id);
    if (!existing) return;
    const updated: Lead = { ...existing, ...patch };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.leads, updated);
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? updated : l)),
      }));
      showToast('Lead updated');
    });
  };

  const deleteLead: CrmContextValue['deleteLead'] = async (id) => {
    if (!permissions.canDeleteRecords) {
      setDbError('Permission denied: only Admins can delete lead records.');
      return;
    }
    await runDbAction(async () => {
      await deleteCrmRecord(STORE_NAMES.leads, id);
      setData((prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
      }));
      showToast('Lead deleted');
    });
  };

  const convertLead: CrmContextValue['convertLead'] = async (leadId) => {
    const lead = data.leads.find((l) => l.id === leadId);
    if (!lead || lead.status === 'Converted') return;

    const existingLinkedCustomer = lead.customerId
      ? data.customers.find((c) => c.id === lead.customerId)
      : undefined;

    const tier =
      lead.estimatedValue >= 500000
        ? 'Enterprise'
        : lead.estimatedValue >= 200000
          ? 'Mid-Market'
          : 'Small Business';
    const stages = data.industries[lead.industry]?.pipelineStages ?? ['Discovery', 'Proposal'];
    const firstStage = stages[1] ?? stages[0];

    await runDbAction(async () => {
      const targetCustomer: Customer =
        existingLinkedCustomer ?? {
          id: generateId('cust'),
          userId: data.activeEmployeeId,
          assignedTo: lead.assignedTo ?? data.activeEmployeeId,
          name: lead.company,
          industry: lead.industry,
          tier,
          status: 'Onboarding',
          primaryContact: lead.contactName,
          email: lead.email,
          phone: lead.phone,
          location: 'India',
          annualValue: lead.estimatedValue,
          owner: lead.owner,
          createdAt: new Date().toISOString().slice(0, 10),
          customFields: lead.customFields,
        };

      const newDeal: Deal = {
        id: generateId('deal'),
        userId: data.activeEmployeeId,
        assignedTo: lead.assignedTo ?? data.activeEmployeeId,
        title: `${lead.company} Implementation`,
        customerId: targetCustomer.id,
        customerName: targetCustomer.name,
        industry: lead.industry,
        stage: firstStage,
        value: lead.estimatedValue,
        probability: getDefaultProbabilityForStage(lead.industry, firstStage, data.industries),
        closeDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        owner: lead.owner,
        nextStep: 'Schedule kickoff discussion',
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      const updatedLead: Lead = {
        ...lead,
        status: 'Converted',
        customerId: targetCustomer.id,
        customerName: targetCustomer.name,
        convertedCustomerId: targetCustomer.id,
      };

      const notif: NotificationItem = {
        id: generateId('notif'),
        title: `Lead Converted: ${lead.company}`,
        message: `${existingLinkedCustomer ? 'Linked customer' : 'Customer record'} and ${firstStage} deal created (₹${lead.estimatedValue.toLocaleString('en-IN')}).`,
        industry: lead.industry,
        category: 'Deal',
        timestamp: new Date().toISOString().slice(0, 10),
        read: false,
        targetSection: 'pipeline',
      };

      if (!existingLinkedCustomer) {
        await putCrmRecord(STORE_NAMES.customers, targetCustomer);
      }
      await putCrmRecord(STORE_NAMES.deals, newDeal);
      await putCrmRecord(STORE_NAMES.leads, updatedLead);
      await putCrmRecord(STORE_NAMES.notifications, notif);

      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === leadId ? updatedLead : l)),
        customers: existingLinkedCustomer ? prev.customers : [targetCustomer, ...prev.customers],
        deals: [newDeal, ...prev.deals],
        notifications: [notif, ...prev.notifications],
      }));
      showToast('Lead converted to Customer & Deal');
    });
  };

  const addDeal: CrmContextValue['addDeal'] = async (input) => {
    await runDbAction(async () => {
      const created: Deal = {
        ...input,
        id: generateId('deal'),
        userId: data.activeEmployeeId,
        assignedTo: input.assignedTo ?? data.activeEmployeeId,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      await putCrmRecord(STORE_NAMES.deals, created);
      setData((prev) => ({ ...prev, deals: [created, ...prev.deals] }));
      showToast(`Created deal "${created.title}"`);
    });
  };

  const updateDeal: CrmContextValue['updateDeal'] = async (id, patch) => {
    const existing = data.deals.find((d) => d.id === id);
    if (!existing) return;
    const updated: Deal = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.deals, updated);
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) => (d.id === id ? updated : d)),
      }));
    });
  };

  const moveDealStage: CrmContextValue['moveDealStage'] = async (dealId, newStage) => {
    const deal = data.deals.find((d) => d.id === dealId);
    if (!deal) return;
    const nextProb = getDefaultProbabilityForStage(deal.industry, newStage, data.industries);
    await updateDeal(dealId, { stage: newStage, probability: nextProb });
  };

  const addProject: CrmContextValue['addProject'] = async (input) => {
    await runDbAction(async () => {
      const created: Project = {
        ...input,
        id: generateId('proj'),
        userId: data.activeEmployeeId,
        assignedTo: input.assignedTo ?? data.activeEmployeeId,
      };
      await putCrmRecord(STORE_NAMES.projects, created);
      setData((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
      showToast(`Created project "${created.name}"`);
    });
  };

  const updateProject: CrmContextValue['updateProject'] = async (id, patch) => {
    const existing = data.projects.find((p) => p.id === id);
    if (!existing) return;
    const updated: Project = { ...existing, ...patch };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.projects, updated);
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? updated : p)),
      }));
    });
  };

  const addTask: CrmContextValue['addTask'] = async (input) => {
    await runDbAction(async () => {
      const created: TaskItem = {
        ...input,
        id: generateId('task'),
        userId: data.activeEmployeeId,
        assignedTo: input.assignedTo ?? data.activeEmployeeId,
      };
      await putCrmRecord(STORE_NAMES.tasks, created);
      setData((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
      showToast(`Added task "${created.title}"`);
    });
  };

  const updateTask: CrmContextValue['updateTask'] = async (id, patch) => {
    const existing = data.tasks.find((t) => t.id === id);
    if (!existing) return;
    const updated: TaskItem = { ...existing, ...patch };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.tasks, updated);
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? updated : t)),
      }));
      showToast('Task updated');
    });
  };

  const toggleTaskStatus: CrmContextValue['toggleTaskStatus'] = async (id, explicit) => {
    const target = data.tasks.find((t) => t.id === id);
    if (!target) return;
    const nextStatus: TaskStatus = explicit ?? (target.status === 'Done' ? 'Todo' : 'Done');
    const updated: TaskItem = { ...target, status: nextStatus };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.tasks, updated);
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? updated : t)),
      }));
    });
  };

  const addCommunication: CrmContextValue['addCommunication'] = async (input) => {
    await runDbAction(async () => {
      const now = new Date();
      const created: CommunicationRecord = {
        ...input,
        id: generateId('act'),
        userId: data.activeEmployeeId,
        timestamp: `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`,
      };
      await putCrmRecord(STORE_NAMES.activities, created);
      setData((prev) => ({ ...prev, communications: [created, ...prev.communications] }));
      showToast('Activity logged');
    });
  };

  const markNotificationRead: CrmContextValue['markNotificationRead'] = async (id) => {
    const target = data.notifications.find((n) => n.id === id);
    if (!target) return;
    const updated: NotificationItem = { ...target, read: true };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.notifications, updated);
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? updated : n)),
      }));
    });
  };

  const markAllNotificationsRead: CrmContextValue['markAllNotificationsRead'] = async () => {
    await runDbAction(async () => {
      await markAllNotificationsReadDb();
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
      showToast('All notifications marked read');
    });
  };

  const toggleIndustryWorkflow: CrmContextValue['toggleIndustryWorkflow'] = async (
    industryId,
    workflowId
  ) => {
    const target = data.industries[industryId];
    if (!target) return;
    const updated: IndustryConfig = {
      ...target,
      workflows: target.workflows.map((w) =>
        w.id === workflowId ? { ...w, enabled: !w.enabled } : w
      ),
    };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.industries, updated);
      setData((prev) => ({
        ...prev,
        industries: { ...prev.industries, [industryId]: updated },
      }));
    });
  };

  const addIndustryModuleItem: CrmContextValue['addIndustryModuleItem'] = async (
    industryId,
    item
  ) => {
    const target = data.industries[industryId];
    if (!target) return;
    const created: IndustryModuleItem = {
      ...item,
      id: generateId('mod'),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const updated: IndustryConfig = {
      ...target,
      moduleItems: [created, ...target.moduleItems],
    };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.industries, updated);
      setData((prev) => ({
        ...prev,
        industries: { ...prev.industries, [industryId]: updated },
      }));
      showToast('Record added');
    });
  };

  const cycleModuleItemStatus: CrmContextValue['cycleModuleItemStatus'] = async (
    industryId,
    itemId
  ) => {
    const order: IndustryModuleItem['status'][] = ['Operational', 'Review', 'Alert'];
    const target = data.industries[industryId];
    const item = target?.moduleItems.find((m) => m.id === itemId);
    if (!target || !item) return;
    const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
    const updated: IndustryConfig = {
      ...target,
      moduleItems: target.moduleItems.map((m) =>
        m.id === itemId
          ? { ...m, status: nextStatus, updatedAt: new Date().toISOString().slice(0, 10) }
          : m
      ),
    };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.industries, updated);
      setData((prev) => ({
        ...prev,
        industries: { ...prev.industries, [industryId]: updated },
      }));
    });
  };

  const updateUserProfile = (patch: Partial<UserProfile>) => {
    const {
      role: _ignoredRole,
      email: _ignoredEmail,
      status: _ignoredStatus,
      id: _ignoredId,
      ...safePatch
    } = patch;
    setData((prev) => ({
      ...prev,
      userProfile: { ...prev.userProfile, ...safePatch },
    }));
  };

  const saveUserProfile = async () => {
    const active = data.employees.find((e) => e.id === data.activeEmployeeId);
    if (!active) return;
    const updatedEmployee: LocalEmployee = {
      ...active,
      name: data.userProfile.name.trim() || active.name,
      region: data.userProfile.region.trim() || 'India (IST)',
      emailDigest: data.userProfile.emailDigest,
    };
    await runDbAction(async () => {
      await putCrmRecord(STORE_NAMES.employees, updatedEmployee);
      setData((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === updatedEmployee.id ? updatedEmployee : e
        ),
      }));
      showToast('Profile saved to IndexedDB');
    });
  };

  const exportBackupPayload: CrmContextValue['exportBackupPayload'] = async () => {
    return runDbAction(async () => {
      const payload = await exportCrmBackupDb();
      showToast('Backup JSON prepared');
      return payload;
    });
  };

  const restoreFromBackupPayload: CrmContextValue['restoreFromBackupPayload'] = async (payload) => {
    const result = await runDbAction(async () => {
      const loaded = await restoreCrmBackupDb(payload);
      applyLoadedDataset(loaded);
      setWorkspaceScopeState('all');
      showToast('Backup restored into IndexedDB');
      return true;
    });
    return Boolean(result);
  };

  const resetDemoData = async () => {
    if (!permissions.isAdmin) {
      setDbError('Only Admins can reset CRM data.');
      return;
    }
    await runDbAction(async () => {
      const loaded = await resetCrmDatabaseToSeedDb();
      applyLoadedDataset(loaded);
      setWorkspaceScopeState('all');
      showToast('Sample data restored in IndexedDB');
    });
  };

  return (
    <CrmContext.Provider
      value={{
        ...data,
        customers: visibleCustomers,
        leads: visibleLeads,
        deals: visibleDeals,
        projects: visibleProjects,
        tasks: visibleTasks,
        communications: visibleCommunications,
        isLoadingData,
        isSyncing,
        dbError,
        clearDbError,
        refreshData,
        permissions,
        teamMembers,
        managedUsers,
        switchActiveUser,
        assignUserRoleByEmail,
        setUserAccountStatus,
        removeLocalEmployee,
        activeSection,
        setActiveSection,
        workspaceScope,
        setWorkspaceScope,
        focusedIndustry,
        setFocusedIndustry,
        sidebarCollapsed,
        setSidebarCollapsed,
        commandOpen,
        setCommandOpen,
        toastMessage,
        showToast,
        createIndustry,
        updateIndustry,
        deleteIndustry,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addLead,
        updateLead,
        deleteLead,
        convertLead,
        addDeal,
        updateDeal,
        moveDealStage,
        addProject,
        updateProject,
        addTask,
        updateTask,
        toggleTaskStatus,
        addCommunication,
        markNotificationRead,
        markAllNotificationsRead,
        toggleIndustryWorkflow,
        addIndustryModuleItem,
        cycleModuleItemStatus,
        updateUserProfile,
        saveUserProfile,
        exportBackupPayload,
        restoreFromBackupPayload,
        resetDemoData,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
};

export function useCrmStore(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrmStore must be used inside CrmProvider');
  return ctx;
}
