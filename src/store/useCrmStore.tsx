import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  CommunicationRecord,
  Customer,
  Deal,
  IndustryConfig,
  IndustryIconName,
  IndustryId,
  IndustryModuleItem,
  Lead,
  NavSection,
  NotificationItem,
  Project,
  TaskItem,
  TaskStatus,
  UserProfile,
  WorkspaceScope,
} from '../types/crm';
import { buildDefaultIndustryConfig, createIndustrySlug, INDUSTRIES } from '../data/industries';
import {
  SEED_COMMUNICATIONS,
  SEED_CUSTOMERS,
  SEED_DEALS,
  SEED_LEADS,
  SEED_NOTIFICATIONS,
  SEED_PROJECTS,
  SEED_TASKS,
  SEED_USER_PROFILE,
} from '../data/seedData';
import { getDefaultProbabilityForStage } from '../utils/format';
import { getSupabaseClient, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  addIndustryModuleItemDb,
  createCommunicationDb,
  createCustomerDb,
  createDealDb,
  createIndustryDb,
  createLeadDb,
  createNotificationDb,
  createProjectDb,
  createTaskDb,
  deleteCustomerDb,
  deleteIndustryDb,
  fetchAllCrmData,
  loadStarterSampleDataDb,
  markAllNotificationsReadDb,
  markNotificationReadDb,
  resetUserCrmDataDb,
  updateCustomerDb,
  updateDealDb,
  updateIndustryDb,
  updateIndustryModuleItemStatusDb,
  updateIndustryWorkflowsDb,
  updateLeadDb,
  updateProjectDb,
  updateTaskStatusDb,
  upsertUserProfileDb,
} from '../lib/crmDatabase';

const LOCAL_STORAGE_KEY = 'crm_prototype_inr_v1';

interface CrmState {
  customers: Customer[];
  leads: Lead[];
  deals: Deal[];
  projects: Project[];
  tasks: TaskItem[];
  communications: CommunicationRecord[];
  notifications: NotificationItem[];
  industries: Record<IndustryId, IndustryConfig>;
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
  userProfile: SEED_USER_PROFILE,
};

const LEGACY_NON_PALETTE_HEX = new Set([
  '#91A88D',
  '#E89A7A',
  '#303A36',
  '#637C5F',
  '#C97A5B',
  '#D6A665',
  '#6C7A74',
  '#B59F84',
  '#20A39E',
  '#3B6EA5',
  '#23395B',
  '#829780',
  '#C58B70',
  '#B45309',
  '#059669',
  '#2563EB',
  '#4F46E5',
  '#EA580C',
  '#0284C7',
  '#334155',
  '#8957E5',
  '#FF786B',
  '#FFC857',
  '#B48CF2',
  '#FF9F68',
  '#E06C9F',
  '#9E7BFF',
  '#F4A261',
]);

function normalizeAccentHex(hex: string | undefined, fallback: string): string {
  if (!hex || LEGACY_NON_PALETTE_HEX.has(hex.toUpperCase())) return fallback;
  return hex;
}

function getLocalFallbackState(): CrmState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CrmState>;
      if (parsed.customers && parsed.leads && parsed.deals && parsed.industries) {
        const normalizedIndustries: Record<string, IndustryConfig> = {};
        Object.entries(parsed.industries).forEach(([indKey, saved]) => {
          if (!saved) return;
          const seedDefault = INDUSTRIES[indKey];
          if (seedDefault) {
            normalizedIndustries[indKey] = {
              ...seedDefault,
              name: saved.name || seedDefault.name,
              shortName: saved.shortName || saved.name || seedDefault.shortName,
              description: saved.description || seedDefault.description,
              icon: saved.icon || seedDefault.icon,
              accentHex: normalizeAccentHex(saved.accentHex, seedDefault.accentHex),
              moduleItems: saved.moduleItems ?? seedDefault.moduleItems,
              workflows: seedDefault.workflows.map((wf) => {
                const match = saved.workflows?.find((sw) => sw.id === wf.id);
                return match ? { ...wf, enabled: match.enabled } : wf;
              }),
            };
          } else {
            normalizedIndustries[indKey] = {
              ...buildDefaultIndustryConfig({
                id: indKey,
                name: saved.name || indKey,
                description: saved.description || '',
                icon: saved.icon || 'briefcase',
                accentHex: normalizeAccentHex(saved.accentHex, '#415A77'),
              }),
              ...saved,
              id: indKey,
              icon: saved.icon || 'briefcase',
              accentHex: normalizeAccentHex(saved.accentHex, '#415A77'),
            };
          }
        });

        const finalIndustries =
          Object.keys(normalizedIndustries).length > 0
            ? normalizedIndustries
            : structuredClone(INDUSTRIES);

        return {
          customers: parsed.customers,
          leads: parsed.leads,
          deals: parsed.deals,
          projects: parsed.projects ?? SEED_PROJECTS,
          tasks: parsed.tasks ?? SEED_TASKS,
          communications: parsed.communications ?? SEED_COMMUNICATIONS,
          notifications: parsed.notifications ?? SEED_NOTIFICATIONS,
          industries: finalIndustries,
          userProfile: parsed.userProfile ?? SEED_USER_PROFILE,
        };
      }
    }
  } catch {
    // ignore corrupted localStorage and fall back to starter records
  }

  return {
    customers: SEED_CUSTOMERS,
    leads: SEED_LEADS,
    deals: SEED_DEALS,
    projects: SEED_PROJECTS,
    tasks: SEED_TASKS,
    communications: SEED_COMMUNICATIONS,
    notifications: SEED_NOTIFICATIONS,
    industries: structuredClone(INDUSTRIES),
    userProfile: SEED_USER_PROFILE,
  };
}

interface CrmContextValue extends CrmState {
  isSupabaseReady: boolean;
  session: Session | null;
  authLoading: boolean;
  isLoadingData: boolean;
  isSyncing: boolean;
  dbError: string | null;
  clearDbError: () => void;
  refreshData: () => Promise<void>;
  signOut: () => Promise<void>;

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

  // Dynamic Industry Management
  createIndustry: (input: {
    name: string;
    description: string;
    icon: IndustryIconName;
    accentHex: string;
  }) => Promise<IndustryConfig | null>;
  updateIndustry: (
    id: IndustryId,
    patch: Partial<Pick<IndustryConfig, 'name' | 'shortName' | 'description' | 'icon' | 'accentHex'>>
  ) => Promise<void>;
  deleteIndustry: (id: IndustryId) => Promise<void>;

  // CRUD actions
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Promise<Customer | null>;
  updateCustomer: (id: string, patch: Partial<Customer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;

  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => Promise<void>;
  updateLead: (id: string, patch: Partial<Lead>) => Promise<void>;
  convertLead: (leadId: string) => Promise<void>;

  addDeal: (deal: Omit<Deal, 'id' | 'updatedAt'>) => Promise<void>;
  updateDeal: (id: string, patch: Partial<Deal>) => Promise<void>;
  moveDealStage: (dealId: string, newStage: string) => Promise<void>;

  addProject: (project: Omit<Project, 'id'>) => Promise<void>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;

  addTask: (task: Omit<TaskItem, 'id'>) => Promise<void>;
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
  loadStarterData: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const [data, setData] = useState<CrmState>(() =>
    isSupabaseConfigured ? EMPTY_STATE : getLocalFallbackState()
  );
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [workspaceScope, setWorkspaceScopeState] = useState<WorkspaceScope>('all');
  const [focusedIndustry, setFocusedIndustry] = useState<IndustryId>(() => {
    if (!isSupabaseConfigured) {
      const local = getLocalFallbackState();
      return Object.keys(local.industries)[0] ?? 'oil-gas';
    }
    return '';
  });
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
    }, 2800);
  }, []);

  const clearDbError = useCallback(() => setDbError(null), []);

  // Persist local fallback state when Supabase credentials are not configured
  useEffect(() => {
    if (isSupabaseConfigured) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const loadWorkspaceData = useCallback(async (activeSession: Session) => {
    const client = getSupabaseClient();
    setIsLoadingData(true);
    setDbError(null);
    try {
      const loaded = await fetchAllCrmData(
        client,
        activeSession.user.id,
        activeSession.user.email ?? '',
        (activeSession.user.user_metadata?.name as string | undefined) ?? undefined
      );
      setData(loaded);
      setFocusedIndustry((prev) => {
        if (prev && loaded.industries[prev]) return prev;
        return Object.keys(loaded.industries)[0] ?? '';
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load workspace from PostgreSQL.';
      setDbError(msg);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data: sessionData, error }) => {
        if (!mounted) return;
        if (error) {
          setDbError(error.message);
        }
        const activeSession = sessionData.session ?? null;
        setSession(activeSession);
        setAuthLoading(false);
        if (activeSession) {
          void loadWorkspaceData(activeSession);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthLoading(false);
        setDbError(err instanceof Error ? err.message : 'Failed to inspect auth session.');
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession) {
        void loadWorkspaceData(nextSession);
      } else {
        setData(EMPTY_STATE);
        setWorkspaceScopeState('all');
        setFocusedIndustry('');
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadWorkspaceData]);

  const refreshData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setData(getLocalFallbackState());
      return;
    }
    if (!session) return;
    await loadWorkspaceData(session);
  }, [session, loadWorkspaceData]);

  const signOut = async () => {
    if (!supabase) return;
    setIsSyncing(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setData(EMPTY_STATE);
      setActiveSection('dashboard');
      showToast('Signed out');
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  const setWorkspaceScope = (scope: WorkspaceScope) => {
    setWorkspaceScopeState(scope);
    if (scope !== 'all' && data.industries[scope]) {
      setFocusedIndustry(scope);
    }
  };

  const requireSession = (): { client: ReturnType<typeof getSupabaseClient>; userId: string } => {
    if (!session) {
      throw new Error('You must be signed in to modify CRM data.');
    }
    return { client: getSupabaseClient(), userId: session.user.id };
  };

  const runDbAction = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setIsSyncing(true);
    setDbError(null);
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Database operation failed.';
      setDbError(msg);
      return null;
    } finally {
      setIsSyncing(false);
    }
  };

  const createIndustry: CrmContextValue['createIndustry'] = async (input) => {
    if (!isSupabaseConfigured) {
      const existingIds = Object.keys(data.industries);
      const id = createIndustrySlug(input.name, existingIds);
      const created = buildDefaultIndustryConfig({
        id,
        name: input.name,
        description: input.description,
        icon: input.icon,
        accentHex: input.accentHex,
      });
      setData((prev) => ({
        ...prev,
        industries: { ...prev.industries, [id]: created },
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Industry Added: ${created.name}`,
            message: 'Workspace created and saved locally.',
            industry: id,
            category: 'System',
            timestamp: 'Just now',
            read: false,
            targetSection: 'workspaces',
          },
          ...prev.notifications,
        ],
      }));
      showToast(`Created "${created.name}" workspace`);
      return created;
    }

    return runDbAction(async () => {
      const { client, userId } = requireSession();
      const existingNames = Object.values(data.industries).map((i) => i.name);
      const slug = createIndustrySlug(input.name, existingNames);
      const draft = buildDefaultIndustryConfig({
        id: slug,
        name: input.name,
        description: input.description,
        icon: input.icon,
        accentHex: input.accentHex,
      });
      const created = await createIndustryDb(client, userId, draft, existingNames);
      const notif = await createNotificationDb(client, userId, {
        title: `Industry Added: ${created.name}`,
        message: 'Workspace created and saved in PostgreSQL.',
        industry: created.id,
        category: 'System',
        read: false,
        targetSection: 'workspaces',
      });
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
    const target = data.industries[id];
    if (!target) return;
    const nextName = patch.name !== undefined ? patch.name.trim() : target.name;
    const nextShort =
      patch.shortName ??
      (nextName.length > 22 ? `${nextName.slice(0, 20).trim()}…` : nextName);
    const fullPatch = {
      ...patch,
      name: nextName || target.name,
      shortName: nextShort || target.shortName,
    };

    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        industries: {
          ...prev.industries,
          [id]: { ...prev.industries[id], ...fullPatch },
        },
      }));
      showToast('Industry details updated');
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateIndustryDb(client, id, fullPatch);
      setData((prev) => ({
        ...prev,
        industries: {
          ...prev.industries,
          [id]: { ...prev.industries[id], ...fullPatch },
        },
      }));
      showToast('Industry details updated');
    });
  };

  const deleteIndustry: CrmContextValue['deleteIndustry'] = async (id) => {
    const remainingKeys = Object.keys(data.industries).filter((k) => k !== id);
    if (remainingKeys.length === 0) return;
    const targetName = data.industries[id]?.name ?? 'Industry';

    const applyLocalDelete = () => {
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
    };

    if (!isSupabaseConfigured) {
      applyLocalDelete();
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await deleteIndustryDb(client, id);
      applyLocalDelete();
    });
  };

  const addCustomer: CrmContextValue['addCustomer'] = async (input) => {
    if (!isSupabaseConfigured) {
      const created: Customer = {
        ...input,
        id: `cust-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setData((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `New Customer: ${created.name}`,
            message: `Added to ${prev.industries[created.industry]?.name ?? created.industry} workspace.`,
            industry: created.industry,
            category: 'System',
            timestamp: 'Just now',
            read: false,
            targetSection: 'customers',
          },
          ...prev.notifications,
        ],
      }));
      showToast(`Added customer "${created.name}"`);
      return created;
    }

    return runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await createCustomerDb(client, userId, input);
      const notif = await createNotificationDb(client, userId, {
        title: `New Customer: ${created.name}`,
        message: `Added to ${data.industries[created.industry]?.name ?? 'CRM'} workspace.`,
        industry: created.industry,
        category: 'System',
        read: false,
        targetSection: 'customers',
      });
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
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateCustomerDb(client, id, patch);
      setData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      showToast('Customer updated');
    });
  };

  const deleteCustomer: CrmContextValue['deleteCustomer'] = async (id) => {
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      showToast('Customer deleted');
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await deleteCustomerDb(client, id);
      setData((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
      }));
      showToast('Customer deleted');
    });
  };

  const addLead: CrmContextValue['addLead'] = async (input) => {
    if (!isSupabaseConfigured) {
      const created: Lead = {
        ...input,
        id: `lead-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setData((prev) => ({ ...prev, leads: [created, ...prev.leads] }));
      showToast(`Added lead "${created.company}"`);
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await createLeadDb(client, userId, input);
      setData((prev) => ({ ...prev, leads: [created, ...prev.leads] }));
      showToast(`Added lead "${created.company}"`);
    });
  };

  const updateLead: CrmContextValue['updateLead'] = async (id, patch) => {
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateLeadDb(client, id, patch);
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    });
  };

  const convertLead: CrmContextValue['convertLead'] = async (leadId) => {
    const lead = data.leads.find((l) => l.id === leadId);
    if (!lead || lead.status === 'Converted') return;

    const tier =
      lead.estimatedValue >= 500000
        ? 'Enterprise'
        : lead.estimatedValue >= 200000
          ? 'Mid-Market'
          : 'Small Business';
    const stages = data.industries[lead.industry]?.pipelineStages ?? ['Discovery', 'Proposal'];
    const firstStage = stages[1] ?? stages[0];

    if (!isSupabaseConfigured) {
      const newCustId = `cust-${Date.now()}`;
      const newCustomer: Customer = {
        id: newCustId,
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
        id: `deal-${Date.now()}`,
        title: `${lead.company} Implementation`,
        customerId: newCustId,
        customerName: lead.company,
        industry: lead.industry,
        stage: firstStage,
        value: lead.estimatedValue,
        probability: getDefaultProbabilityForStage(lead.industry, firstStage, data.industries),
        closeDate: '2027-01-30',
        owner: lead.owner,
        nextStep: 'Schedule kickoff discussion',
        updatedAt: 'Just now',
      };
      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === leadId ? { ...l, status: 'Converted' } : l)),
        customers: [newCustomer, ...prev.customers],
        deals: [newDeal, ...prev.deals],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Lead Converted: ${lead.company}`,
            message: `Customer record and ${firstStage} deal created (₹${lead.estimatedValue.toLocaleString('en-IN')}).`,
            industry: lead.industry,
            category: 'Deal',
            timestamp: 'Just now',
            read: false,
            targetSection: 'pipeline',
          },
          ...prev.notifications,
        ],
      }));
      showToast('Lead converted to Customer & Deal');
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const createdCustomer = await createCustomerDb(client, userId, {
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
        customFields: lead.customFields,
      });

      const createdDeal = await createDealDb(client, userId, {
        title: `${lead.company} Implementation`,
        customerId: createdCustomer.id,
        customerName: lead.company,
        industry: lead.industry,
        stage: firstStage,
        value: lead.estimatedValue,
        probability: getDefaultProbabilityForStage(lead.industry, firstStage, data.industries),
        closeDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        owner: lead.owner,
        nextStep: 'Schedule kickoff discussion',
      });

      await updateLeadDb(client, leadId, { status: 'Converted' });
      const notif = await createNotificationDb(client, userId, {
        title: `Lead Converted: ${lead.company}`,
        message: `Customer record and ${firstStage} deal created (₹${lead.estimatedValue.toLocaleString('en-IN')}).`,
        industry: lead.industry,
        category: 'Deal',
        read: false,
        targetSection: 'pipeline',
      });

      setData((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === leadId ? { ...l, status: 'Converted' } : l)),
        customers: [createdCustomer, ...prev.customers],
        deals: [createdDeal, ...prev.deals],
        notifications: [notif, ...prev.notifications],
      }));
      showToast('Lead converted to Customer & Deal');
    });
  };

  const addDeal: CrmContextValue['addDeal'] = async (input) => {
    if (!isSupabaseConfigured) {
      const created: Deal = {
        ...input,
        id: `deal-${Date.now()}`,
        updatedAt: 'Just now',
      };
      setData((prev) => ({ ...prev, deals: [created, ...prev.deals] }));
      showToast(`Created deal "${created.title}"`);
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await createDealDb(client, userId, input);
      setData((prev) => ({ ...prev, deals: [created, ...prev.deals] }));
      showToast(`Created deal "${created.title}"`);
    });
  };

  const updateDeal: CrmContextValue['updateDeal'] = async (id, patch) => {
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: 'Just now' } : d)),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateDealDb(client, id, patch);
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) =>
          d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString().slice(0, 10) } : d
        ),
      }));
    });
  };

  const moveDealStage: CrmContextValue['moveDealStage'] = async (dealId, newStage) => {
    const deal = data.deals.find((d) => d.id === dealId);
    if (!deal) return;
    const nextProb = getDefaultProbabilityForStage(deal.industry, newStage, data.industries);

    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) =>
          d.id === dealId ? { ...d, stage: newStage, probability: nextProb, updatedAt: 'Just now' } : d
        ),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateDealDb(client, dealId, { stage: newStage, probability: nextProb });
      setData((prev) => ({
        ...prev,
        deals: prev.deals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                stage: newStage,
                probability: nextProb,
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : d
        ),
      }));
    });
  };

  const addProject: CrmContextValue['addProject'] = async (input) => {
    if (!isSupabaseConfigured) {
      const created: Project = { ...input, id: `proj-${Date.now()}` };
      setData((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
      showToast(`Created project "${created.name}"`);
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await createProjectDb(client, userId, input);
      setData((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
      showToast(`Created project "${created.name}"`);
    });
  };

  const updateProject: CrmContextValue['updateProject'] = async (id, patch) => {
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateProjectDb(client, id, patch);
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
    });
  };

  const addTask: CrmContextValue['addTask'] = async (input) => {
    if (!isSupabaseConfigured) {
      const created: TaskItem = { ...input, id: `task-${Date.now()}` };
      setData((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
      showToast(`Added task "${created.title}"`);
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await createTaskDb(client, userId, input);
      setData((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
      showToast(`Added task "${created.title}"`);
    });
  };

  const toggleTaskStatus: CrmContextValue['toggleTaskStatus'] = async (id, explicit) => {
    const target = data.tasks.find((t) => t.id === id);
    if (!target) return;
    const nextStatus: TaskStatus = explicit ?? (target.status === 'Done' ? 'Todo' : 'Done');

    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateTaskStatusDb(client, id, nextStatus);
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)),
      }));
    });
  };

  const addCommunication: CrmContextValue['addCommunication'] = async (input) => {
    if (!isSupabaseConfigured) {
      const now = new Date();
      const created: CommunicationRecord = {
        ...input,
        id: `comm-${Date.now()}`,
        timestamp: `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`,
      };
      setData((prev) => ({ ...prev, communications: [created, ...prev.communications] }));
      showToast('Activity logged');
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await createCommunicationDb(client, userId, input);
      setData((prev) => ({ ...prev, communications: [created, ...prev.communications] }));
      showToast('Activity logged');
    });
  };

  const markNotificationRead: CrmContextValue['markNotificationRead'] = async (id) => {
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await markNotificationReadDb(client, id);
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    });
  };

  const markAllNotificationsRead: CrmContextValue['markAllNotificationsRead'] = async () => {
    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
      showToast('All notifications marked read');
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      await markAllNotificationsReadDb(client, userId);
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
    const nextWorkflows = target.workflows.map((w) =>
      w.id === workflowId ? { ...w, enabled: !w.enabled } : w
    );

    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        industries: {
          ...prev.industries,
          [industryId]: { ...prev.industries[industryId], workflows: nextWorkflows },
        },
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateIndustryWorkflowsDb(client, industryId, nextWorkflows);
      setData((prev) => ({
        ...prev,
        industries: {
          ...prev.industries,
          [industryId]: { ...prev.industries[industryId], workflows: nextWorkflows },
        },
      }));
    });
  };

  const addIndustryModuleItem: CrmContextValue['addIndustryModuleItem'] = async (
    industryId,
    item
  ) => {
    if (!isSupabaseConfigured) {
      const created: IndustryModuleItem = {
        ...item,
        id: `${industryId}-${Date.now()}`,
        updatedAt: 'Just now',
      };
      setData((prev) => {
        const target = prev.industries[industryId];
        if (!target) return prev;
        return {
          ...prev,
          industries: {
            ...prev.industries,
            [industryId]: {
              ...target,
              moduleItems: [created, ...target.moduleItems],
            },
          },
        };
      });
      showToast('Record added');
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      const created = await addIndustryModuleItemDb(client, userId, industryId, item);
      setData((prev) => {
        const target = prev.industries[industryId];
        if (!target) return prev;
        return {
          ...prev,
          industries: {
            ...prev.industries,
            [industryId]: {
              ...target,
              moduleItems: [created, ...target.moduleItems],
            },
          },
        };
      });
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

    if (!isSupabaseConfigured) {
      setData((prev) => ({
        ...prev,
        industries: {
          ...prev.industries,
          [industryId]: {
            ...prev.industries[industryId],
            moduleItems: prev.industries[industryId].moduleItems.map((m) =>
              m.id === itemId ? { ...m, status: nextStatus, updatedAt: 'Just now' } : m
            ),
          },
        },
      }));
      return;
    }

    await runDbAction(async () => {
      const { client } = requireSession();
      await updateIndustryModuleItemStatusDb(client, itemId, nextStatus);
      setData((prev) => ({
        ...prev,
        industries: {
          ...prev.industries,
          [industryId]: {
            ...prev.industries[industryId],
            moduleItems: prev.industries[industryId].moduleItems.map((m) =>
              m.id === itemId ? { ...m, status: nextStatus, updatedAt: 'Just now' } : m
            ),
          },
        },
      }));
    });
  };

  const updateUserProfile = (patch: Partial<UserProfile>) => {
    setData((prev) => ({
      ...prev,
      userProfile: { ...prev.userProfile, ...patch },
    }));
  };

  const saveUserProfile = async () => {
    if (!isSupabaseConfigured) {
      showToast('Profile saved locally');
      return;
    }
    await runDbAction(async () => {
      const { client, userId } = requireSession();
      await upsertUserProfileDb(client, userId, data.userProfile);
      showToast('Profile saved to database');
    });
  };

  const loadStarterData = async () => {
    if (!isSupabaseConfigured) {
      await resetDemoData();
      return;
    }
    await runDbAction(async () => {
      const { client, userId } = requireSession();
      await loadStarterSampleDataDb(client, userId);
      const loaded = await fetchAllCrmData(
        client,
        userId,
        session?.user.email ?? '',
        data.userProfile.name
      );
      setData(loaded);
      setFocusedIndustry(Object.keys(loaded.industries)[0] ?? '');
      showToast('Starter CRM records inserted');
    });
  };

  const resetDemoData = async () => {
    if (!isSupabaseConfigured) {
      const fresh: CrmState = {
        customers: SEED_CUSTOMERS,
        leads: SEED_LEADS,
        deals: SEED_DEALS,
        projects: SEED_PROJECTS,
        tasks: SEED_TASKS,
        communications: SEED_COMMUNICATIONS,
        notifications: SEED_NOTIFICATIONS,
        industries: structuredClone(INDUSTRIES),
        userProfile: SEED_USER_PROFILE,
      };
      setData(fresh);
      setWorkspaceScopeState('all');
      setFocusedIndustry(Object.keys(fresh.industries)[0] ?? 'oil-gas');
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fresh));
      showToast('Sample data restored');
      return;
    }

    await runDbAction(async () => {
      const { client, userId } = requireSession();
      await resetUserCrmDataDb(client, userId);
      const loaded = await fetchAllCrmData(
        client,
        userId,
        session?.user.email ?? '',
        data.userProfile.name
      );
      setData(loaded);
      setWorkspaceScopeState('all');
      setFocusedIndustry(Object.keys(loaded.industries)[0] ?? '');
      showToast('Sample data reset in PostgreSQL');
    });
  };

  return (
    <CrmContext.Provider
      value={{
        ...data,
        isSupabaseReady: isSupabaseConfigured,
        session,
        authLoading,
        isLoadingData,
        isSyncing,
        dbError,
        clearDbError,
        refreshData,
        signOut,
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
        convertLead,
        addDeal,
        updateDeal,
        moveDealStage,
        addProject,
        updateProject,
        addTask,
        toggleTaskStatus,
        addCommunication,
        markNotificationRead,
        markAllNotificationsRead,
        toggleIndustryWorkflow,
        addIndustryModuleItem,
        cycleModuleItemStatus,
        updateUserProfile,
        saveUserProfile,
        loadStarterData,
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
