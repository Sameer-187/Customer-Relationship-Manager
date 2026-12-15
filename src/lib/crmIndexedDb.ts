import { INDUSTRIES } from '../data/industries.ts';
import {
  SEED_COMMUNICATIONS,
  SEED_CUSTOMERS,
  SEED_DEALS,
  SEED_EMPLOYEES,
  SEED_LEADS,
  SEED_NOTIFICATIONS,
  SEED_PROJECTS,
  SEED_TASKS,
  SEED_USER_PROFILE,
  SEED_USER_ROLES,
} from '../data/seedData.ts';
import type {
  CommunicationRecord,
  CrmBackupPayload,
  CrmBackupSummary,
  CrmSettingsRecord,
  Customer,
  Deal,
  IndustryConfig,
  IndustryId,
  Lead,
  LocalEmployee,
  NotificationItem,
  Project,
  TaskItem,
  UserProfile,
  UserRoleRecord,
} from '../types/crm.ts';
import { normalizeEmail, normalizeUserRole } from '../utils/permissions.ts';

export const CRM_IDB_NAME = 'crm_browser_db';
export const CRM_IDB_VERSION = 1;
export const BACKUP_SCHEMA_VERSION = 1;

export const STORE_NAMES = {
  industries: 'industries',
  customers: 'customers',
  leads: 'leads',
  deals: 'deals',
  projects: 'projects',
  tasks: 'tasks',
  activities: 'activities',
  notifications: 'notifications',
  employees: 'employees',
  userRoles: 'user_roles',
  crmSettings: 'crm_settings',
} as const;

export type CrmStoreName = (typeof STORE_NAMES)[keyof typeof STORE_NAMES];

const ALL_STORES: CrmStoreName[] = Object.values(STORE_NAMES);

export interface LoadedLocalCrmDataset {
  industries: Record<IndustryId, IndustryConfig>;
  customers: Customer[];
  leads: Lead[];
  deals: Deal[];
  projects: Project[];
  tasks: TaskItem[];
  activities: CommunicationRecord[];
  notifications: NotificationItem[];
  employees: LocalEmployee[];
  userRoles: UserRoleRecord[];
  activeEmployeeId: string;
  userProfile: UserProfile;
  recoveredFromCorruption: boolean;
}

export function generateId(prefix = 'rec'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getIdbFactory(customFactory?: IDBFactory): IDBFactory {
  const factory = customFactory ?? (typeof globalThis !== 'undefined' ? globalThis.indexedDB : undefined);
  if (!factory) {
    throw new Error('IndexedDB is not supported in this browser.');
  }
  return factory;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
  });
}

function ensureSchema(db: IDBDatabase) {
  if (!db.objectStoreNames.contains(STORE_NAMES.industries)) {
    const store = db.createObjectStore(STORE_NAMES.industries, { keyPath: 'id' });
    store.createIndex('name', 'name', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.customers)) {
    const store = db.createObjectStore(STORE_NAMES.customers, { keyPath: 'id' });
    store.createIndex('industry', 'industry', { unique: false });
    store.createIndex('status', 'status', { unique: false });
    store.createIndex('assignedTo', 'assignedTo', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.leads)) {
    const store = db.createObjectStore(STORE_NAMES.leads, { keyPath: 'id' });
    store.createIndex('industry', 'industry', { unique: false });
    store.createIndex('customerId', 'customerId', { unique: false });
    store.createIndex('status', 'status', { unique: false });
    store.createIndex('assignedTo', 'assignedTo', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.deals)) {
    const store = db.createObjectStore(STORE_NAMES.deals, { keyPath: 'id' });
    store.createIndex('industry', 'industry', { unique: false });
    store.createIndex('customerId', 'customerId', { unique: false });
    store.createIndex('stage', 'stage', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.projects)) {
    const store = db.createObjectStore(STORE_NAMES.projects, { keyPath: 'id' });
    store.createIndex('industry', 'industry', { unique: false });
    store.createIndex('customerId', 'customerId', { unique: false });
    store.createIndex('status', 'status', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.tasks)) {
    const store = db.createObjectStore(STORE_NAMES.tasks, { keyPath: 'id' });
    store.createIndex('industry', 'industry', { unique: false });
    store.createIndex('status', 'status', { unique: false });
    store.createIndex('assignedTo', 'assignedTo', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.activities)) {
    const store = db.createObjectStore(STORE_NAMES.activities, { keyPath: 'id' });
    store.createIndex('industry', 'industry', { unique: false });
    store.createIndex('customerId', 'customerId', { unique: false });
    store.createIndex('channel', 'channel', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.notifications)) {
    const store = db.createObjectStore(STORE_NAMES.notifications, { keyPath: 'id' });
    store.createIndex('read', 'read', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.employees)) {
    const store = db.createObjectStore(STORE_NAMES.employees, { keyPath: 'id' });
    store.createIndex('email', 'email', { unique: false });
    store.createIndex('role', 'role', { unique: false });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.userRoles)) {
    db.createObjectStore(STORE_NAMES.userRoles, { keyPath: 'role' });
  }
  if (!db.objectStoreNames.contains(STORE_NAMES.crmSettings)) {
    db.createObjectStore(STORE_NAMES.crmSettings, { keyPath: 'key' });
  }
}

export function openCrmDatabase(customFactory?: IDBFactory): Promise<IDBDatabase> {
  const factory = getIdbFactory(customFactory);
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = factory.open(CRM_IDB_NAME, CRM_IDB_VERSION);
    req.onupgradeneeded = () => {
      ensureSchema(req.result);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Unable to open IndexedDB database.'));
    req.onblocked = () => reject(new Error('IndexedDB database upgrade was blocked by another tab.'));
  });
}

async function readAllFromStore<T>(db: IDBDatabase, storeName: CrmStoreName): Promise<T[]> {
  try {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const items = await requestToPromise(store.getAll());
    await txDone(tx);
    return Array.isArray(items) ? (items as T[]) : [];
  } catch {
    return [];
  }
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizeIndustry(raw: unknown): IndustryConfig | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  return {
    id: raw.id,
    name: raw.name.trim() || 'Untitled Industry',
    shortName:
      typeof raw.shortName === 'string' && raw.shortName.trim()
        ? raw.shortName.trim()
        : raw.name.trim(),
    description: typeof raw.description === 'string' ? raw.description : '',
    icon: (typeof raw.icon === 'string' ? raw.icon : 'briefcase') as IndustryConfig['icon'],
    accentHex: typeof raw.accentHex === 'string' && raw.accentHex ? raw.accentHex : '#415A77',
    badgeBg: typeof raw.badgeBg === 'string' ? raw.badgeBg : 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: typeof raw.badgeText === 'string' ? raw.badgeText : 'text-[#0D1B2A]',
    pipelineStages: Array.isArray(raw.pipelineStages) && raw.pipelineStages.length > 0
      ? raw.pipelineStages.map(String)
      : ['Lead Intake', 'Discovery', 'Proposal', 'Negotiation', 'Closed Won'],
    customFields: Array.isArray(raw.customFields) ? (raw.customFields as IndustryConfig['customFields']) : [],
    moduleTitle: typeof raw.moduleTitle === 'string' ? raw.moduleTitle : 'Operations Registry',
    moduleSubtitle: typeof raw.moduleSubtitle === 'string' ? raw.moduleSubtitle : '',
    moduleColumns:
      Array.isArray(raw.moduleColumns) && raw.moduleColumns.length === 4
        ? (raw.moduleColumns.map(String) as [string, string, string, string])
        : ['Record / Item', 'Customer', 'Primary Metric', 'Notes'],
    moduleItems: Array.isArray(raw.moduleItems) ? (raw.moduleItems as IndustryConfig['moduleItems']) : [],
    workflows: Array.isArray(raw.workflows) ? (raw.workflows as IndustryConfig['workflows']) : [],
  };
}

function sanitizeCustomer(raw: unknown): Customer | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  return {
    id: raw.id,
    userId: typeof raw.userId === 'string' ? raw.userId : undefined,
    assignedTo: typeof raw.assignedTo === 'string' ? raw.assignedTo : null,
    name: raw.name,
    industry: typeof raw.industry === 'string' ? raw.industry : 'general',
    tier: (['Enterprise', 'Mid-Market', 'Small Business'].includes(String(raw.tier))
      ? raw.tier
      : 'Mid-Market') as Customer['tier'],
    status: (['Active', 'Onboarding', 'Inactive'].includes(String(raw.status))
      ? raw.status
      : 'Active') as Customer['status'],
    primaryContact: typeof raw.primaryContact === 'string' ? raw.primaryContact : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    location: typeof raw.location === 'string' ? raw.location : '',
    annualValue: Number.isFinite(Number(raw.annualValue)) ? Number(raw.annualValue) : 0,
    owner: typeof raw.owner === 'string' ? raw.owner : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString().slice(0, 10),
    customFields: isPlainRecord(raw.customFields)
      ? (raw.customFields as Record<string, string | number>)
      : {},
  };
}

function sanitizeLead(raw: unknown): Lead | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.company !== 'string') return null;
  return {
    id: raw.id,
    userId: typeof raw.userId === 'string' ? raw.userId : undefined,
    assignedTo: typeof raw.assignedTo === 'string' ? raw.assignedTo : null,
    customerId: typeof raw.customerId === 'string' ? raw.customerId : undefined,
    customerName: typeof raw.customerName === 'string' ? raw.customerName : undefined,
    convertedCustomerId: typeof raw.convertedCustomerId === 'string' ? raw.convertedCustomerId : undefined,
    company: raw.company,
    contactName: typeof raw.contactName === 'string' ? raw.contactName : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    industry: typeof raw.industry === 'string' ? raw.industry : 'general',
    source: (['Website', 'Referral', 'Event', 'Outbound', 'Partner'].includes(String(raw.source))
      ? raw.source
      : 'Website') as Lead['source'],
    status: (['New', 'Contacted', 'Qualified', 'Proposal', 'Converted', 'Disqualified'].includes(String(raw.status))
      ? raw.status
      : 'New') as Lead['status'],
    estimatedValue: Number.isFinite(Number(raw.estimatedValue)) ? Number(raw.estimatedValue) : 0,
    owner: typeof raw.owner === 'string' ? raw.owner : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString().slice(0, 10),
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    customFields: isPlainRecord(raw.customFields)
      ? (raw.customFields as Record<string, string | number>)
      : {},
  };
}

function sanitizeDeal(raw: unknown): Deal | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') return null;
  return {
    id: raw.id,
    userId: typeof raw.userId === 'string' ? raw.userId : undefined,
    assignedTo: typeof raw.assignedTo === 'string' ? raw.assignedTo : null,
    title: raw.title,
    customerId: typeof raw.customerId === 'string' ? raw.customerId : '',
    customerName: typeof raw.customerName === 'string' ? raw.customerName : '',
    industry: typeof raw.industry === 'string' ? raw.industry : 'general',
    stage: typeof raw.stage === 'string' ? raw.stage : 'Discovery',
    value: Number.isFinite(Number(raw.value)) ? Number(raw.value) : 0,
    probability: Number.isFinite(Number(raw.probability)) ? Number(raw.probability) : 25,
    closeDate: typeof raw.closeDate === 'string' ? raw.closeDate : new Date().toISOString().slice(0, 10),
    owner: typeof raw.owner === 'string' ? raw.owner : '',
    nextStep: typeof raw.nextStep === 'string' ? raw.nextStep : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString().slice(0, 10),
  };
}

function sanitizeProject(raw: unknown): Project | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  return {
    id: raw.id,
    userId: typeof raw.userId === 'string' ? raw.userId : undefined,
    assignedTo: typeof raw.assignedTo === 'string' ? raw.assignedTo : null,
    name: raw.name,
    customerId: typeof raw.customerId === 'string' ? raw.customerId : '',
    customerName: typeof raw.customerName === 'string' ? raw.customerName : '',
    industry: typeof raw.industry === 'string' ? raw.industry : 'general',
    status: (['Planning', 'In Progress', 'On Hold', 'Completed'].includes(String(raw.status))
      ? raw.status
      : 'Planning') as Project['status'],
    health: (['On Track', 'Needs Attention', 'Critical'].includes(String(raw.health))
      ? raw.health
      : 'On Track') as Project['health'],
    progress: Number.isFinite(Number(raw.progress)) ? Number(raw.progress) : 0,
    budget: Number.isFinite(Number(raw.budget)) ? Number(raw.budget) : 0,
    startDate: typeof raw.startDate === 'string' ? raw.startDate : new Date().toISOString().slice(0, 10),
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : new Date().toISOString().slice(0, 10),
    leadEngineer: typeof raw.leadEngineer === 'string' ? raw.leadEngineer : '',
    deliverableSummary: typeof raw.deliverableSummary === 'string' ? raw.deliverableSummary : '',
  };
}

function sanitizeTask(raw: unknown): TaskItem | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') return null;
  return {
    id: raw.id,
    userId: typeof raw.userId === 'string' ? raw.userId : undefined,
    assignedTo: typeof raw.assignedTo === 'string' ? raw.assignedTo : null,
    title: raw.title,
    industry: typeof raw.industry === 'string' ? raw.industry : 'general',
    relatedProject: typeof raw.relatedProject === 'string' ? raw.relatedProject : 'General Workspace',
    priority: (['Low', 'Medium', 'High', 'Urgent'].includes(String(raw.priority))
      ? raw.priority
      : 'Medium') as TaskItem['priority'],
    status: (['Todo', 'In Progress', 'Done'].includes(String(raw.status))
      ? raw.status
      : 'Todo') as TaskItem['status'],
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : new Date().toISOString().slice(0, 10),
    assignee: typeof raw.assignee === 'string' ? raw.assignee : '',
  };
}

function sanitizeActivity(raw: unknown): CommunicationRecord | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.subject !== 'string') return null;
  return {
    id: raw.id,
    userId: typeof raw.userId === 'string' ? raw.userId : undefined,
    channel: (['Email', 'Call', 'Meeting', 'Note'].includes(String(raw.channel))
      ? raw.channel
      : 'Note') as CommunicationRecord['channel'],
    subject: raw.subject,
    customerId: typeof raw.customerId === 'string' ? raw.customerId : '',
    customerName: typeof raw.customerName === 'string' ? raw.customerName : '',
    contactName: typeof raw.contactName === 'string' ? raw.contactName : '',
    industry: typeof raw.industry === 'string' ? raw.industry : 'general',
    timestamp: typeof raw.timestamp === 'string' ? raw.timestamp : new Date().toISOString().slice(0, 16),
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    author: typeof raw.author === 'string' ? raw.author : '',
  };
}

function sanitizeNotification(raw: unknown): NotificationItem | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') return null;
  return {
    id: raw.id,
    title: raw.title,
    message: typeof raw.message === 'string' ? raw.message : '',
    industry: typeof raw.industry === 'string' ? raw.industry : 'system',
    category: (['Deal', 'Task', 'System'].includes(String(raw.category))
      ? raw.category
      : 'System') as NotificationItem['category'],
    timestamp: typeof raw.timestamp === 'string' ? raw.timestamp : 'Today',
    read: Boolean(raw.read),
    targetSection: (typeof raw.targetSection === 'string' ? raw.targetSection : 'dashboard') as NotificationItem['targetSection'],
  };
}

function sanitizeEmployee(raw: unknown): LocalEmployee | null {
  if (!isPlainRecord(raw) || typeof raw.id !== 'string' || typeof raw.email !== 'string') return null;
  return {
    id: raw.id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : normalizeEmail(raw.email).split('@')[0] || 'CRM User',
    email: normalizeEmail(raw.email),
    role: normalizeUserRole(raw.role),
    status: raw.status === 'Disabled' ? 'Disabled' : 'Active',
    region: typeof raw.region === 'string' && raw.region.trim() ? raw.region : 'India (IST)',
    emailDigest: raw.emailDigest !== false,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString().slice(0, 10),
  };
}

function sanitizeUserRoleRecord(raw: unknown): UserRoleRecord | null {
  if (!isPlainRecord(raw) || typeof raw.role !== 'string') return null;
  const role = normalizeUserRole(raw.role);
  return {
    role,
    label: typeof raw.label === 'string' ? raw.label : role,
    description: typeof raw.description === 'string' ? raw.description : '',
    capabilities: Array.isArray(raw.capabilities) ? raw.capabilities.map(String) : [],
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString().slice(0, 10),
  };
}

function sanitizeList<T>(items: unknown[], sanitizer: (raw: unknown) => T | null): { list: T[]; dropped: number } {
  const list: T[] = [];
  let dropped = 0;
  for (const item of items) {
    const clean = sanitizer(item);
    if (clean) list.push(clean);
    else dropped += 1;
  }
  return { list, dropped };
}

function buildSeedPayload(): CrmBackupPayload {
  const nowIso = new Date().toISOString();
  return {
    app: 'customer-relationship-manager',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: nowIso,
    data: {
      industries: structuredClone(Object.values(INDUSTRIES)),
      customers: structuredClone(SEED_CUSTOMERS),
      leads: structuredClone(SEED_LEADS),
      deals: structuredClone(SEED_DEALS),
      projects: structuredClone(SEED_PROJECTS),
      tasks: structuredClone(SEED_TASKS),
      activities: structuredClone(SEED_COMMUNICATIONS),
      notifications: structuredClone(SEED_NOTIFICATIONS),
      employees: structuredClone(SEED_EMPLOYEES),
      user_roles: structuredClone(SEED_USER_ROLES),
      crm_settings: [
        { key: 'initialized', value: true, updatedAt: nowIso },
        { key: 'activeEmployeeId', value: SEED_EMPLOYEES[0].id, updatedAt: nowIso },
        { key: 'currency', value: 'INR', updatedAt: nowIso },
      ],
    },
  };
}

async function writeFullDataset(db: IDBDatabase, payload: CrmBackupPayload): Promise<void> {
  const tx = db.transaction(ALL_STORES, 'readwrite');

  for (const storeName of ALL_STORES) {
    tx.objectStore(storeName).clear();
  }

  for (const item of payload.data.industries) tx.objectStore(STORE_NAMES.industries).put(item);
  for (const item of payload.data.customers) tx.objectStore(STORE_NAMES.customers).put(item);
  for (const item of payload.data.leads) tx.objectStore(STORE_NAMES.leads).put(item);
  for (const item of payload.data.deals) tx.objectStore(STORE_NAMES.deals).put(item);
  for (const item of payload.data.projects) tx.objectStore(STORE_NAMES.projects).put(item);
  for (const item of payload.data.tasks) tx.objectStore(STORE_NAMES.tasks).put(item);
  for (const item of payload.data.activities) tx.objectStore(STORE_NAMES.activities).put(item);
  for (const item of payload.data.notifications) tx.objectStore(STORE_NAMES.notifications).put(item);
  for (const item of payload.data.employees) tx.objectStore(STORE_NAMES.employees).put(item);
  for (const item of payload.data.user_roles) tx.objectStore(STORE_NAMES.userRoles).put(item);
  for (const item of payload.data.crm_settings) tx.objectStore(STORE_NAMES.crmSettings).put(item);

  await txDone(tx);
}

export async function initAndLoadCrmDb(customFactory?: IDBFactory): Promise<LoadedLocalCrmDataset> {
  const db = await openCrmDatabase(customFactory);
  try {
    const settingsRaw = await readAllFromStore<CrmSettingsRecord>(db, STORE_NAMES.crmSettings);
    const initialized = settingsRaw.some((s) => s.key === 'initialized' && s.value === true);

    let [
      rawIndustries,
      rawCustomers,
      rawLeads,
      rawDeals,
      rawProjects,
      rawTasks,
      rawActivities,
      rawNotifications,
      rawEmployees,
      rawRoles,
    ] = await Promise.all([
      readAllFromStore<unknown>(db, STORE_NAMES.industries),
      readAllFromStore<unknown>(db, STORE_NAMES.customers),
      readAllFromStore<unknown>(db, STORE_NAMES.leads),
      readAllFromStore<unknown>(db, STORE_NAMES.deals),
      readAllFromStore<unknown>(db, STORE_NAMES.projects),
      readAllFromStore<unknown>(db, STORE_NAMES.tasks),
      readAllFromStore<unknown>(db, STORE_NAMES.activities),
      readAllFromStore<unknown>(db, STORE_NAMES.notifications),
      readAllFromStore<unknown>(db, STORE_NAMES.employees),
      readAllFromStore<unknown>(db, STORE_NAMES.userRoles),
    ]);

    if (!initialized && rawIndustries.length === 0 && rawEmployees.length === 0) {
      const seed = buildSeedPayload();
      await writeFullDataset(db, seed);
      rawIndustries = seed.data.industries;
      rawCustomers = seed.data.customers;
      rawLeads = seed.data.leads;
      rawDeals = seed.data.deals;
      rawProjects = seed.data.projects;
      rawTasks = seed.data.tasks;
      rawActivities = seed.data.activities;
      rawNotifications = seed.data.notifications;
      rawEmployees = seed.data.employees;
      rawRoles = seed.data.user_roles;
    }

    const industriesSan = sanitizeList(rawIndustries, sanitizeIndustry);
    const customersSan = sanitizeList(rawCustomers, sanitizeCustomer);
    const leadsSan = sanitizeList(rawLeads, sanitizeLead);
    const dealsSan = sanitizeList(rawDeals, sanitizeDeal);
    const projectsSan = sanitizeList(rawProjects, sanitizeProject);
    const tasksSan = sanitizeList(rawTasks, sanitizeTask);
    const activitiesSan = sanitizeList(rawActivities, sanitizeActivity);
    const notificationsSan = sanitizeList(rawNotifications, sanitizeNotification);
    const employeesSan = sanitizeList(rawEmployees, sanitizeEmployee);
    const rolesSan = sanitizeList(rawRoles, sanitizeUserRoleRecord);

    const recoveredFromCorruption =
      industriesSan.dropped +
        customersSan.dropped +
        leadsSan.dropped +
        dealsSan.dropped +
        projectsSan.dropped +
        tasksSan.dropped +
        activitiesSan.dropped +
        notificationsSan.dropped +
        employeesSan.dropped +
        rolesSan.dropped >
      0;

    let employees = employeesSan.list;
    if (employees.length === 0) {
      employees = structuredClone(SEED_EMPLOYEES);
      const tx = db.transaction(STORE_NAMES.employees, 'readwrite');
      for (const emp of employees) tx.objectStore(STORE_NAMES.employees).put(emp);
      await txDone(tx);
    }

    let userRoles = rolesSan.list;
    if (userRoles.length === 0) {
      userRoles = structuredClone(SEED_USER_ROLES);
      const tx = db.transaction(STORE_NAMES.userRoles, 'readwrite');
      for (const r of userRoles) tx.objectStore(STORE_NAMES.userRoles).put(r);
      await txDone(tx);
    }

    const activeSetting = settingsRaw.find((s) => s.key === 'activeEmployeeId');
    const requestedActiveId = typeof activeSetting?.value === 'string' ? activeSetting.value : '';
    const activeEmployee =
      employees.find((e) => e.id === requestedActiveId && e.status === 'Active') ??
      employees.find((e) => e.status === 'Active' && e.role === 'ADMIN') ??
      employees.find((e) => e.status === 'Active') ??
      employees[0];

    const industriesMap: Record<IndustryId, IndustryConfig> = {};
    for (const ind of industriesSan.list) {
      industriesMap[ind.id] = ind;
    }

    const userProfile: UserProfile = activeEmployee
      ? {
          id: activeEmployee.id,
          name: activeEmployee.name,
          role: activeEmployee.role,
          email: activeEmployee.email,
          region: activeEmployee.region,
          currency: 'INR',
          emailDigest: activeEmployee.emailDigest,
          status: activeEmployee.status,
        }
      : SEED_USER_PROFILE;

    return {
      industries: industriesMap,
      customers: customersSan.list,
      leads: leadsSan.list,
      deals: dealsSan.list,
      projects: projectsSan.list,
      tasks: tasksSan.list,
      activities: activitiesSan.list,
      notifications: notificationsSan.list,
      employees,
      userRoles,
      activeEmployeeId: activeEmployee?.id ?? SEED_EMPLOYEES[0].id,
      userProfile,
      recoveredFromCorruption,
    };
  } finally {
    db.close();
  }
}

export async function putCrmRecord<T>(
  storeName: CrmStoreName,
  record: T,
  customFactory?: IDBFactory
): Promise<void> {
  const db = await openCrmDatabase(customFactory);
  try {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(record);
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function deleteCrmRecord(
  storeName: CrmStoreName,
  id: string,
  customFactory?: IDBFactory
): Promise<void> {
  const db = await openCrmDatabase(customFactory);
  try {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function deleteIndustryCascadeDb(
  industryId: string,
  customFactory?: IDBFactory
): Promise<void> {
  const db = await openCrmDatabase(customFactory);
  try {
    const [customers, leads, deals, projects, tasks, activities, notifications] = await Promise.all([
      readAllFromStore<Customer>(db, STORE_NAMES.customers),
      readAllFromStore<Lead>(db, STORE_NAMES.leads),
      readAllFromStore<Deal>(db, STORE_NAMES.deals),
      readAllFromStore<Project>(db, STORE_NAMES.projects),
      readAllFromStore<TaskItem>(db, STORE_NAMES.tasks),
      readAllFromStore<CommunicationRecord>(db, STORE_NAMES.activities),
      readAllFromStore<NotificationItem>(db, STORE_NAMES.notifications),
    ]);

    const tx = db.transaction(
      [
        STORE_NAMES.industries,
        STORE_NAMES.customers,
        STORE_NAMES.leads,
        STORE_NAMES.deals,
        STORE_NAMES.projects,
        STORE_NAMES.tasks,
        STORE_NAMES.activities,
        STORE_NAMES.notifications,
      ],
      'readwrite'
    );

    tx.objectStore(STORE_NAMES.industries).delete(industryId);
    for (const c of customers) if (c.industry === industryId) tx.objectStore(STORE_NAMES.customers).delete(c.id);
    for (const l of leads) if (l.industry === industryId) tx.objectStore(STORE_NAMES.leads).delete(l.id);
    for (const d of deals) if (d.industry === industryId) tx.objectStore(STORE_NAMES.deals).delete(d.id);
    for (const p of projects) if (p.industry === industryId) tx.objectStore(STORE_NAMES.projects).delete(p.id);
    for (const t of tasks) if (t.industry === industryId) tx.objectStore(STORE_NAMES.tasks).delete(t.id);
    for (const a of activities) if (a.industry === industryId) tx.objectStore(STORE_NAMES.activities).delete(a.id);
    for (const n of notifications) if (n.industry === industryId) tx.objectStore(STORE_NAMES.notifications).delete(n.id);

    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function deleteCustomerCascadeDb(
  customerId: string,
  customFactory?: IDBFactory
): Promise<void> {
  const db = await openCrmDatabase(customFactory);
  try {
    const leads = await readAllFromStore<Lead>(db, STORE_NAMES.leads);
    const tx = db.transaction([STORE_NAMES.customers, STORE_NAMES.leads], 'readwrite');
    tx.objectStore(STORE_NAMES.customers).delete(customerId);
    for (const l of leads) {
      if (l.customerId === customerId || l.convertedCustomerId === customerId) {
        tx.objectStore(STORE_NAMES.leads).put({
          ...l,
          customerId: l.customerId === customerId ? undefined : l.customerId,
          customerName: l.customerId === customerId ? undefined : l.customerName,
          convertedCustomerId: l.convertedCustomerId === customerId ? undefined : l.convertedCustomerId,
        });
      }
    }
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function markAllNotificationsReadDb(customFactory?: IDBFactory): Promise<void> {
  const db = await openCrmDatabase(customFactory);
  try {
    const notifications = await readAllFromStore<NotificationItem>(db, STORE_NAMES.notifications);
    const tx = db.transaction(STORE_NAMES.notifications, 'readwrite');
    const store = tx.objectStore(STORE_NAMES.notifications);
    for (const n of notifications) {
      if (!n.read) store.put({ ...n, read: true });
    }
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function saveCrmSettingDb(
  key: string,
  value: unknown,
  customFactory?: IDBFactory
): Promise<void> {
  const record: CrmSettingsRecord = {
    key,
    value,
    updatedAt: new Date().toISOString(),
  };
  await putCrmRecord(STORE_NAMES.crmSettings, record, customFactory);
}

export async function searchCustomersDb(
  params: { query?: string; industryId?: string; status?: string },
  customFactory?: IDBFactory
): Promise<Customer[]> {
  const db = await openCrmDatabase(customFactory);
  try {
    const all = await readAllFromStore<Customer>(db, STORE_NAMES.customers);
    const q = (params.query ?? '').trim().toLowerCase();
    return all.filter((c) => {
      if (params.industryId && params.industryId !== 'all' && c.industry !== params.industryId) return false;
      if (params.status && params.status !== 'all' && c.status !== params.status) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.primaryContact.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  } finally {
    db.close();
  }
}

export async function filterLeadsDb(
  params: { query?: string; industryId?: string; status?: string },
  customFactory?: IDBFactory
): Promise<Lead[]> {
  const db = await openCrmDatabase(customFactory);
  try {
    const all = await readAllFromStore<Lead>(db, STORE_NAMES.leads);
    const q = (params.query ?? '').trim().toLowerCase();
    return all.filter((l) => {
      if (params.industryId && params.industryId !== 'all' && l.industry !== params.industryId) return false;
      if (params.status && params.status !== 'all' && l.status !== params.status) return false;
      if (!q) return true;
      return (
        l.company.toLowerCase().includes(q) ||
        l.contactName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        (l.customerName ?? '').toLowerCase().includes(q)
      );
    });
  } finally {
    db.close();
  }
}

export async function exportCrmBackupDb(customFactory?: IDBFactory): Promise<CrmBackupPayload> {
  const db = await openCrmDatabase(customFactory);
  try {
    const [
      industries,
      customers,
      leads,
      deals,
      projects,
      tasks,
      activities,
      notifications,
      employees,
      user_roles,
      crm_settings,
    ] = await Promise.all([
      readAllFromStore<IndustryConfig>(db, STORE_NAMES.industries),
      readAllFromStore<Customer>(db, STORE_NAMES.customers),
      readAllFromStore<Lead>(db, STORE_NAMES.leads),
      readAllFromStore<Deal>(db, STORE_NAMES.deals),
      readAllFromStore<Project>(db, STORE_NAMES.projects),
      readAllFromStore<TaskItem>(db, STORE_NAMES.tasks),
      readAllFromStore<CommunicationRecord>(db, STORE_NAMES.activities),
      readAllFromStore<NotificationItem>(db, STORE_NAMES.notifications),
      readAllFromStore<LocalEmployee>(db, STORE_NAMES.employees),
      readAllFromStore<UserRoleRecord>(db, STORE_NAMES.userRoles),
      readAllFromStore<CrmSettingsRecord>(db, STORE_NAMES.crmSettings),
    ]);

    return {
      app: 'customer-relationship-manager',
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        industries,
        customers,
        leads,
        deals,
        projects,
        tasks,
        activities,
        notifications,
        employees,
        user_roles,
        crm_settings,
      },
    };
  } finally {
    db.close();
  }
}

export function parseAndValidateCrmBackup(
  rawJson: string
): { ok: true; payload: CrmBackupPayload; summary: CrmBackupSummary } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'The selected file is not valid JSON.' };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }

  const rawData = isPlainRecord(parsed.data) ? parsed.data : parsed;
  if (!Array.isArray(rawData.industries) || !Array.isArray(rawData.customers) || !Array.isArray(rawData.leads)) {
    return {
      ok: false,
      error: 'Invalid CRM backup structure: missing industries, customers, or leads arrays.',
    };
  }

  const industries = sanitizeList(rawData.industries, sanitizeIndustry).list;
  if (industries.length === 0) {
    return { ok: false, error: 'Backup contains zero valid industry records.' };
  }

  const customers = sanitizeList(rawData.customers, sanitizeCustomer).list;
  const leads = sanitizeList(rawData.leads, sanitizeLead).list;
  const deals = sanitizeList(Array.isArray(rawData.deals) ? rawData.deals : [], sanitizeDeal).list;
  const projects = sanitizeList(Array.isArray(rawData.projects) ? rawData.projects : [], sanitizeProject).list;
  const tasks = sanitizeList(Array.isArray(rawData.tasks) ? rawData.tasks : [], sanitizeTask).list;
  const activities = sanitizeList(
    Array.isArray(rawData.activities)
      ? rawData.activities
      : Array.isArray(rawData.communications)
        ? rawData.communications
        : [],
    sanitizeActivity
  ).list;
  const notifications = sanitizeList(
    Array.isArray(rawData.notifications) ? rawData.notifications : [],
    sanitizeNotification
  ).list;
  let employees = sanitizeList(
    Array.isArray(rawData.employees) ? rawData.employees : [],
    sanitizeEmployee
  ).list;
  if (!employees.some((e) => e.role === 'ADMIN' && e.status === 'Active')) {
    employees = employees.length > 0 ? employees : structuredClone(SEED_EMPLOYEES);
    if (!employees.some((e) => e.role === 'ADMIN' && e.status === 'Active')) {
      employees = [SEED_EMPLOYEES[0], ...employees];
    }
  }

  let user_roles = sanitizeList(
    Array.isArray(rawData.user_roles) ? rawData.user_roles : [],
    sanitizeUserRoleRecord
  ).list;
  if (user_roles.length === 0) {
    user_roles = structuredClone(SEED_USER_ROLES);
  }

  const rawSettings = Array.isArray(rawData.crm_settings) ? rawData.crm_settings : [];
  const crm_settings: CrmSettingsRecord[] = rawSettings
    .filter((s): s is CrmSettingsRecord => isPlainRecord(s) && typeof s.key === 'string')
    .map((s) => ({
      key: s.key,
      value: s.value,
      updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : new Date().toISOString(),
    }));

  if (!crm_settings.some((s) => s.key === 'initialized')) {
    crm_settings.push({ key: 'initialized', value: true, updatedAt: new Date().toISOString() });
  }

  const exportedAt =
    typeof parsed.exportedAt === 'string' && parsed.exportedAt
      ? parsed.exportedAt
      : new Date().toISOString();
  const schemaVersion =
    typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : BACKUP_SCHEMA_VERSION;

  const payload: CrmBackupPayload = {
    app: 'customer-relationship-manager',
    schemaVersion,
    exportedAt,
    data: {
      industries,
      customers,
      leads,
      deals,
      projects,
      tasks,
      activities,
      notifications,
      employees,
      user_roles,
      crm_settings,
    },
  };

  const summary: CrmBackupSummary = {
    exportedAt,
    schemaVersion,
    counts: {
      industries: industries.length,
      customers: customers.length,
      leads: leads.length,
      deals: deals.length,
      projects: projects.length,
      tasks: tasks.length,
      activities: activities.length,
      employees: employees.length,
    },
  };

  return { ok: true, payload, summary };
}

export async function restoreCrmBackupDb(
  payload: CrmBackupPayload,
  customFactory?: IDBFactory
): Promise<LoadedLocalCrmDataset> {
  const db = await openCrmDatabase(customFactory);
  try {
    await writeFullDataset(db, payload);
  } finally {
    db.close();
  }
  return initAndLoadCrmDb(customFactory);
}

export async function resetCrmDatabaseToSeedDb(
  customFactory?: IDBFactory
): Promise<LoadedLocalCrmDataset> {
  const seed = buildSeedPayload();
  return restoreCrmBackupDb(seed, customFactory);
}
