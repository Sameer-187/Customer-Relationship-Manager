import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CommunicationRecord,
  Customer,
  Deal,
  IndustryConfig,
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
import { INDUSTRIES } from '../data/industries';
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

const STORAGE_KEY = 'crm_prototype_inr_v1';

interface PersistedState {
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

interface CrmContextValue extends PersistedState {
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
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;

  // CRUD actions
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;

  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => void;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  convertLead: (leadId: string) => void;

  addDeal: (deal: Omit<Deal, 'id' | 'updatedAt'>) => void;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  moveDealStage: (dealId: string, newStage: string) => void;

  addProject: (project: Omit<Project, 'id'>) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;

  addTask: (task: Omit<TaskItem, 'id'>) => void;
  toggleTaskStatus: (id: string, status?: TaskStatus) => void;

  addCommunication: (record: Omit<CommunicationRecord, 'id' | 'timestamp'>) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  toggleIndustryWorkflow: (industryId: IndustryId, workflowId: string) => void;
  addIndustryModuleItem: (industryId: IndustryId, item: Omit<IndustryModuleItem, 'id' | 'updatedAt'>) => void;
  cycleModuleItemStatus: (industryId: IndustryId, itemId: string) => void;

  updateUserProfile: (patch: Partial<UserProfile>) => void;
  resetDemoData: () => void;
}

function getInitialPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.customers && parsed.leads && parsed.deals && parsed.industries) {
        return {
          customers: parsed.customers,
          leads: parsed.leads,
          deals: parsed.deals,
          projects: parsed.projects ?? SEED_PROJECTS,
          tasks: parsed.tasks ?? SEED_TASKS,
          communications: parsed.communications ?? SEED_COMMUNICATIONS,
          notifications: parsed.notifications ?? SEED_NOTIFICATIONS,
          industries: parsed.industries,
          userProfile: parsed.userProfile ?? SEED_USER_PROFILE,
        };
      }
    }
  } catch {
    // ignore corrupted localStorage and fall back to seed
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

const CrmContext = createContext<CrmContextValue | null>(null);

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PersistedState>(getInitialPersisted);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [workspaceScope, setWorkspaceScopeState] = useState<WorkspaceScope>('all');
  const [focusedIndustry, setFocusedIndustry] = useState<IndustryId>('oil-gas');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const setWorkspaceScope = (scope: WorkspaceScope) => {
    setWorkspaceScopeState(scope);
    if (scope !== 'all') {
      setFocusedIndustry(scope);
    }
  };

  const addCustomer: CrmContextValue['addCustomer'] = (input) => {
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
          message: `Added to ${prev.industries[created.industry].name} workspace.`,
          industry: created.industry,
          category: 'System',
          timestamp: 'Just now',
          read: false,
          targetSection: 'customers',
        },
        ...prev.notifications,
      ],
    }));
    return created;
  };

  const updateCustomer: CrmContextValue['updateCustomer'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const deleteCustomer: CrmContextValue['deleteCustomer'] = (id) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
  };

  const addLead: CrmContextValue['addLead'] = (input) => {
    const created: Lead = {
      ...input,
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setData((prev) => ({
      ...prev,
      leads: [created, ...prev.leads],
    }));
  };

  const updateLead: CrmContextValue['updateLead'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const convertLead: CrmContextValue['convertLead'] = (leadId) => {
    setData((prev) => {
      const lead = prev.leads.find((l) => l.id === leadId);
      if (!lead || lead.status === 'Converted') return prev;
      const newCustId = `cust-${Date.now()}`;
      const newCustomer: Customer = {
        id: newCustId,
        name: lead.company,
        industry: lead.industry,
        tier: lead.estimatedValue >= 500000 ? 'Enterprise' : lead.estimatedValue >= 200000 ? 'Mid-Market' : 'Small Business',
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
      const firstStage = prev.industries[lead.industry].pipelineStages[1] ?? prev.industries[lead.industry].pipelineStages[0];
      const newDeal: Deal = {
        id: `deal-${Date.now()}`,
        title: `${lead.company} Implementation`,
        customerId: newCustId,
        customerName: lead.company,
        industry: lead.industry,
        stage: firstStage,
        value: lead.estimatedValue,
        probability: getDefaultProbabilityForStage(lead.industry, firstStage),
        closeDate: '2027-01-30',
        owner: lead.owner,
        nextStep: 'Schedule kickoff discussion',
        updatedAt: 'Just now',
      };
      return {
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
      };
    });
  };

  const addDeal: CrmContextValue['addDeal'] = (input) => {
    const created: Deal = {
      ...input,
      id: `deal-${Date.now()}`,
      updatedAt: 'Just now',
    };
    setData((prev) => ({
      ...prev,
      deals: [created, ...prev.deals],
    }));
  };

  const updateDeal: CrmContextValue['updateDeal'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: 'Just now' } : d)),
    }));
  };

  const moveDealStage: CrmContextValue['moveDealStage'] = (dealId, newStage) => {
    setData((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === dealId
          ? {
              ...d,
              stage: newStage,
              probability: getDefaultProbabilityForStage(d.industry, newStage),
              updatedAt: 'Just now',
            }
          : d
      ),
    }));
  };

  const addProject: CrmContextValue['addProject'] = (input) => {
    const created: Project = {
      ...input,
      id: `proj-${Date.now()}`,
    };
    setData((prev) => ({
      ...prev,
      projects: [created, ...prev.projects],
    }));
  };

  const updateProject: CrmContextValue['updateProject'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const addTask: CrmContextValue['addTask'] = (input) => {
    const created: TaskItem = {
      ...input,
      id: `task-${Date.now()}`,
    };
    setData((prev) => ({
      ...prev,
      tasks: [created, ...prev.tasks],
    }));
  };

  const toggleTaskStatus: CrmContextValue['toggleTaskStatus'] = (id, explicit) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const nextStatus: TaskStatus = explicit ?? (t.status === 'Done' ? 'Todo' : 'Done');
        return { ...t, status: nextStatus };
      }),
    }));
  };

  const addCommunication: CrmContextValue['addCommunication'] = (input) => {
    const now = new Date();
    const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    const created: CommunicationRecord = {
      ...input,
      id: `comm-${Date.now()}`,
      timestamp: ts,
    };
    setData((prev) => ({
      ...prev,
      communications: [created, ...prev.communications],
    }));
  };

  const markNotificationRead = (id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const toggleIndustryWorkflow = (industryId: IndustryId, workflowId: string) => {
    setData((prev) => {
      const target = prev.industries[industryId];
      return {
        ...prev,
        industries: {
          ...prev.industries,
          [industryId]: {
            ...target,
            workflows: target.workflows.map((w) =>
              w.id === workflowId ? { ...w, enabled: !w.enabled } : w
            ),
          },
        },
      };
    });
  };

  const addIndustryModuleItem: CrmContextValue['addIndustryModuleItem'] = (industryId, item) => {
    setData((prev) => {
      const target = prev.industries[industryId];
      const created: IndustryModuleItem = {
        ...item,
        id: `${industryId}-${Date.now()}`,
        updatedAt: 'Just now',
      };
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
  };

  const cycleModuleItemStatus = (industryId: IndustryId, itemId: string) => {
    const order: IndustryModuleItem['status'][] = ['Operational', 'Review', 'Alert'];
    setData((prev) => {
      const target = prev.industries[industryId];
      return {
        ...prev,
        industries: {
          ...prev.industries,
          [industryId]: {
            ...target,
            moduleItems: target.moduleItems.map((m) => {
              if (m.id !== itemId) return m;
              const next = order[(order.indexOf(m.status) + 1) % order.length];
              return { ...m, status: next, updatedAt: 'Just now' };
            }),
          },
        },
      };
    });
  };

  const updateUserProfile = (patch: Partial<UserProfile>) => {
    setData((prev) => ({
      ...prev,
      userProfile: { ...prev.userProfile, ...patch },
    }));
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  return (
    <CrmContext.Provider
      value={{
        ...data,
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
        helpOpen,
        setHelpOpen,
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
