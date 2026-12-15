import { SupabaseClient } from '@supabase/supabase-js';
import { INDUSTRIES, createIndustrySlug } from '../data/industries';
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
import {
  CommunicationRecord,
  Customer,
  CustomFieldDef,
  Deal,
  IndustryConfig,
  IndustryIconName,
  IndustryId,
  IndustryModuleItem,
  IndustryWorkflow,
  Lead,
  NavSection,
  NotificationItem,
  Project,
  TaskItem,
  TaskStatus,
  UserProfile,
} from '../types/crm';

export interface LoadedCrmDataset {
  industries: Record<IndustryId, IndustryConfig>;
  customers: Customer[];
  leads: Lead[];
  deals: Deal[];
  projects: Project[];
  tasks: TaskItem[];
  communications: CommunicationRecord[];
  notifications: NotificationItem[];
  userProfile: UserProfile;
}

interface DbIndustryRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  short_name: string;
  description: string;
  icon: string;
  accent_hex: string;
  pipeline_stages: string[];
  custom_fields: CustomFieldDef[];
  module_title: string;
  module_subtitle: string;
  module_columns: [string, string, string, string];
  workflows: IndustryWorkflow[];
}

interface DbModuleItemRow {
  id: string;
  industry_id: string;
  name: string;
  code: string;
  customer_name: string;
  primary_metric_label: string;
  primary_metric_value: string;
  secondary_metric_label: string;
  secondary_metric_value: string;
  status: 'Operational' | 'Review' | 'Alert';
  updated_at: string;
}

function mapModuleItem(row: DbModuleItemRow): IndustryModuleItem {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    customerName: row.customer_name,
    primaryMetricLabel: row.primary_metric_label,
    primaryMetricValue: row.primary_metric_value,
    secondaryMetricLabel: row.secondary_metric_label,
    secondaryMetricValue: row.secondary_metric_value,
    status: row.status,
    updatedAt: row.updated_at.slice(0, 10),
  };
}

function mapIndustry(row: DbIndustryRow, moduleItems: IndustryModuleItem[]): IndustryConfig {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    description: row.description,
    icon: (row.icon || 'briefcase') as IndustryIconName,
    accentHex: row.accent_hex || '#415A77',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: Array.isArray(row.pipeline_stages)
      ? row.pipeline_stages
      : ['Lead Intake', 'Discovery', 'Proposal', 'Negotiation', 'Closed Won'],
    customFields: Array.isArray(row.custom_fields) ? row.custom_fields : [],
    moduleTitle: row.module_title,
    moduleSubtitle: row.module_subtitle,
    moduleColumns: Array.isArray(row.module_columns) && row.module_columns.length === 4
      ? (row.module_columns as [string, string, string, string])
      : ['Record / Item', 'Customer', 'Primary Metric', 'Notes'],
    moduleItems,
    workflows: Array.isArray(row.workflows) ? row.workflows : [],
  };
}

function assertNoError(error: { message: string } | null, context: string) {
  if (error) {
    throw new Error(`${context}: ${error.message}`);
  }
}

export async function seedDefaultIndustriesDb(
  client: SupabaseClient,
  userId: string
): Promise<DbIndustryRow[]> {
  const templates = Object.values(INDUSTRIES);
  const payload = templates.map((ind) => ({
    user_id: userId,
    slug: ind.id,
    name: ind.name,
    short_name: ind.shortName,
    description: ind.description,
    icon: ind.icon,
    accent_hex: ind.accentHex,
    pipeline_stages: ind.pipelineStages,
    custom_fields: ind.customFields,
    module_title: ind.moduleTitle,
    module_subtitle: ind.moduleSubtitle,
    module_columns: ind.moduleColumns,
    workflows: ind.workflows,
  }));

  const { data, error } = await client
    .from('industries')
    .insert(payload)
    .select('*');
  assertNoError(error, 'Failed to initialize default industries');
  return (data ?? []) as DbIndustryRow[];
}

export async function fetchAllCrmData(
  client: SupabaseClient,
  userId: string,
  fallbackEmail: string,
  fallbackName?: string
): Promise<LoadedCrmDataset> {
  const [
    profileRes,
    industriesRes,
    moduleItemsRes,
    customersRes,
    leadsRes,
    dealsRes,
    projectsRes,
    tasksRes,
    commsRes,
    notificationsRes,
  ] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client.from('industries').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    client.from('industry_module_items').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
    client.from('customers').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('leads').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('deals').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
    client.from('projects').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
    client.from('tasks').select('*').eq('user_id', userId).order('due_date', { ascending: true }),
    client.from('communications').select('*').eq('user_id', userId).order('logged_at', { ascending: false }),
    client.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  assertNoError(profileRes.error, 'Failed to load profile');
  assertNoError(industriesRes.error, 'Failed to load industries');
  assertNoError(moduleItemsRes.error, 'Failed to load industry module records');
  assertNoError(customersRes.error, 'Failed to load customers');
  assertNoError(leadsRes.error, 'Failed to load leads');
  assertNoError(dealsRes.error, 'Failed to load deals');
  assertNoError(projectsRes.error, 'Failed to load projects');
  assertNoError(tasksRes.error, 'Failed to load tasks');
  assertNoError(commsRes.error, 'Failed to load communications');
  assertNoError(notificationsRes.error, 'Failed to load notifications');

  let profileRow = profileRes.data;
  if (!profileRow) {
    const newProfile = {
      id: userId,
      name: fallbackName || fallbackEmail.split('@')[0] || SEED_USER_PROFILE.name,
      role: SEED_USER_PROFILE.role,
      email: fallbackEmail,
      region: SEED_USER_PROFILE.region,
      currency: 'INR',
      email_digest: true,
    };
    const { data: insertedProfile, error: profInsertErr } = await client
      .from('profiles')
      .upsert(newProfile)
      .select('*')
      .single();
    assertNoError(profInsertErr, 'Failed to create user profile');
    profileRow = insertedProfile;
  }

  let industryRows = (industriesRes.data ?? []) as DbIndustryRow[];
  if (industryRows.length === 0) {
    industryRows = await seedDefaultIndustriesDb(client, userId);
  }

  const moduleItemsByIndustry = new Map<string, IndustryModuleItem[]>();
  ((moduleItemsRes.data ?? []) as DbModuleItemRow[]).forEach((row) => {
    const list = moduleItemsByIndustry.get(row.industry_id) ?? [];
    list.push(mapModuleItem(row));
    moduleItemsByIndustry.set(row.industry_id, list);
  });

  const industriesMap: Record<IndustryId, IndustryConfig> = {};
  industryRows.forEach((row) => {
    industriesMap[row.id] = mapIndustry(row, moduleItemsByIndustry.get(row.id) ?? []);
  });

  return {
    industries: industriesMap,
    customers: (customersRes.data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      industry: r.industry_id,
      tier: r.tier,
      status: r.status,
      primaryContact: r.primary_contact,
      email: r.email,
      phone: r.phone,
      location: r.location,
      annualValue: Number(r.annual_value) || 0,
      owner: r.owner,
      createdAt: String(r.created_at).slice(0, 10),
      customFields: (r.custom_fields as Record<string, string | number>) ?? {},
    })),
    leads: (leadsRes.data ?? []).map((r) => ({
      id: r.id,
      company: r.company,
      contactName: r.contact_name,
      email: r.email,
      phone: r.phone,
      industry: r.industry_id,
      source: r.source,
      status: r.status,
      estimatedValue: Number(r.estimated_value) || 0,
      owner: r.owner,
      createdAt: String(r.created_at).slice(0, 10),
      notes: r.notes,
      customFields: (r.custom_fields as Record<string, string | number>) ?? {},
    })),
    deals: (dealsRes.data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      customerId: r.customer_id ?? '',
      customerName: r.customer_name,
      industry: r.industry_id,
      stage: r.stage,
      value: Number(r.value) || 0,
      probability: Number(r.probability) || 0,
      closeDate: String(r.close_date).slice(0, 10),
      owner: r.owner,
      nextStep: r.next_step,
      updatedAt: String(r.updated_at).slice(0, 10),
    })),
    projects: (projectsRes.data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      customerId: r.customer_id ?? '',
      customerName: r.customer_name,
      industry: r.industry_id,
      status: r.status,
      health: r.health,
      progress: Number(r.progress) || 0,
      budget: Number(r.budget) || 0,
      startDate: String(r.start_date).slice(0, 10),
      dueDate: String(r.due_date).slice(0, 10),
      leadEngineer: r.lead_engineer,
      deliverableSummary: r.deliverable_summary,
    })),
    tasks: (tasksRes.data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      industry: r.industry_id,
      relatedProject: r.related_project,
      priority: r.priority,
      status: r.status,
      dueDate: String(r.due_date).slice(0, 10),
      assignee: r.assignee,
    })),
    communications: (commsRes.data ?? []).map((r) => ({
      id: r.id,
      channel: r.channel,
      subject: r.subject,
      customerId: r.customer_id ?? '',
      customerName: r.customer_name,
      contactName: r.contact_name,
      industry: r.industry_id,
      timestamp: `${String(r.logged_at).slice(0, 10)} ${String(r.logged_at).slice(11, 16)}`,
      summary: r.summary,
      author: r.author,
    })),
    notifications: (notificationsRes.data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      message: r.message,
      industry: r.industry_id ?? 'system',
      category: r.category,
      timestamp: String(r.created_at).slice(0, 10),
      read: Boolean(r.read),
      targetSection: (r.target_section || 'dashboard') as NavSection,
    })),
    userProfile: {
      name: profileRow.name,
      role: profileRow.role,
      email: profileRow.email || fallbackEmail,
      region: profileRow.region,
      currency: 'INR',
      emailDigest: Boolean(profileRow.email_digest),
    },
  };
}

export async function createIndustryDb(
  client: SupabaseClient,
  userId: string,
  config: IndustryConfig,
  existingNames: string[]
): Promise<IndustryConfig> {
  const existingSlugs = existingNames.map((n) =>
    n.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  );
  const slug = createIndustrySlug(config.name, existingSlugs);

  const { data, error } = await client
    .from('industries')
    .insert({
      user_id: userId,
      slug,
      name: config.name,
      short_name: config.shortName,
      description: config.description,
      icon: config.icon,
      accent_hex: config.accentHex,
      pipeline_stages: config.pipelineStages,
      custom_fields: config.customFields,
      module_title: config.moduleTitle,
      module_subtitle: config.moduleSubtitle,
      module_columns: config.moduleColumns,
      workflows: config.workflows,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create industry');
  return mapIndustry(data as DbIndustryRow, []);
}

export async function updateIndustryDb(
  client: SupabaseClient,
  industryId: string,
  patch: Partial<Pick<IndustryConfig, 'name' | 'shortName' | 'description' | 'icon' | 'accentHex'>>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.shortName !== undefined) dbPatch.short_name = patch.shortName;
  if (patch.description !== undefined) dbPatch.description = patch.description;
  if (patch.icon !== undefined) dbPatch.icon = patch.icon;
  if (patch.accentHex !== undefined) dbPatch.accent_hex = patch.accentHex;

  const { error } = await client.from('industries').update(dbPatch).eq('id', industryId);
  assertNoError(error, 'Failed to update industry');
}

export async function deleteIndustryDb(client: SupabaseClient, industryId: string): Promise<void> {
  const { error } = await client.from('industries').delete().eq('id', industryId);
  assertNoError(error, 'Failed to delete industry');
}

export async function updateIndustryWorkflowsDb(
  client: SupabaseClient,
  industryId: string,
  workflows: IndustryWorkflow[]
): Promise<void> {
  const { error } = await client.from('industries').update({ workflows }).eq('id', industryId);
  assertNoError(error, 'Failed to update industry workflows');
}

export async function addIndustryModuleItemDb(
  client: SupabaseClient,
  userId: string,
  industryId: string,
  item: Omit<IndustryModuleItem, 'id' | 'updatedAt'>
): Promise<IndustryModuleItem> {
  const { data, error } = await client
    .from('industry_module_items')
    .insert({
      user_id: userId,
      industry_id: industryId,
      name: item.name,
      code: item.code,
      customer_name: item.customerName,
      primary_metric_label: item.primaryMetricLabel,
      primary_metric_value: item.primaryMetricValue,
      secondary_metric_label: item.secondaryMetricLabel,
      secondary_metric_value: item.secondaryMetricValue,
      status: item.status,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to add industry operational entry');
  return mapModuleItem(data as DbModuleItemRow);
}

export async function updateIndustryModuleItemStatusDb(
  client: SupabaseClient,
  itemId: string,
  status: IndustryModuleItem['status']
): Promise<void> {
  const { error } = await client
    .from('industry_module_items')
    .update({ status })
    .eq('id', itemId);
  assertNoError(error, 'Failed to update operational record status');
}

export async function createCustomerDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<Customer, 'id' | 'createdAt'>
): Promise<Customer> {
  const { data, error } = await client
    .from('customers')
    .insert({
      user_id: userId,
      industry_id: input.industry,
      name: input.name,
      tier: input.tier,
      status: input.status,
      primary_contact: input.primaryContact,
      email: input.email,
      phone: input.phone,
      location: input.location,
      annual_value: input.annualValue,
      owner: input.owner,
      custom_fields: input.customFields,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create customer');
  return {
    id: data.id,
    name: data.name,
    industry: data.industry_id,
    tier: data.tier,
    status: data.status,
    primaryContact: data.primary_contact,
    email: data.email,
    phone: data.phone,
    location: data.location,
    annualValue: Number(data.annual_value) || 0,
    owner: data.owner,
    createdAt: String(data.created_at).slice(0, 10),
    customFields: (data.custom_fields as Record<string, string | number>) ?? {},
  };
}

export async function updateCustomerDb(
  client: SupabaseClient,
  id: string,
  patch: Partial<Customer>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.industry !== undefined) dbPatch.industry_id = patch.industry;
  if (patch.tier !== undefined) dbPatch.tier = patch.tier;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.primaryContact !== undefined) dbPatch.primary_contact = patch.primaryContact;
  if (patch.email !== undefined) dbPatch.email = patch.email;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.location !== undefined) dbPatch.location = patch.location;
  if (patch.annualValue !== undefined) dbPatch.annual_value = patch.annualValue;
  if (patch.owner !== undefined) dbPatch.owner = patch.owner;
  if (patch.customFields !== undefined) dbPatch.custom_fields = patch.customFields;

  const { error } = await client.from('customers').update(dbPatch).eq('id', id);
  assertNoError(error, 'Failed to update customer');
}

export async function deleteCustomerDb(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from('customers').delete().eq('id', id);
  assertNoError(error, 'Failed to delete customer');
}

export async function createLeadDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<Lead, 'id' | 'createdAt'>
): Promise<Lead> {
  const { data, error } = await client
    .from('leads')
    .insert({
      user_id: userId,
      industry_id: input.industry,
      company: input.company,
      contact_name: input.contactName,
      email: input.email,
      phone: input.phone,
      source: input.source,
      status: input.status,
      estimated_value: input.estimatedValue,
      owner: input.owner,
      notes: input.notes,
      custom_fields: input.customFields,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create lead');
  return {
    id: data.id,
    company: data.company,
    contactName: data.contact_name,
    email: data.email,
    phone: data.phone,
    industry: data.industry_id,
    source: data.source,
    status: data.status,
    estimatedValue: Number(data.estimated_value) || 0,
    owner: data.owner,
    createdAt: String(data.created_at).slice(0, 10),
    notes: data.notes,
    customFields: (data.custom_fields as Record<string, string | number>) ?? {},
  };
}

export async function updateLeadDb(
  client: SupabaseClient,
  id: string,
  patch: Partial<Lead>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.company !== undefined) dbPatch.company = patch.company;
  if (patch.contactName !== undefined) dbPatch.contact_name = patch.contactName;
  if (patch.email !== undefined) dbPatch.email = patch.email;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.industry !== undefined) dbPatch.industry_id = patch.industry;
  if (patch.source !== undefined) dbPatch.source = patch.source;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.estimatedValue !== undefined) dbPatch.estimated_value = patch.estimatedValue;
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;
  if (patch.customFields !== undefined) dbPatch.custom_fields = patch.customFields;

  const { error } = await client.from('leads').update(dbPatch).eq('id', id);
  assertNoError(error, 'Failed to update lead');
}

export async function createDealDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<Deal, 'id' | 'updatedAt'>
): Promise<Deal> {
  const { data, error } = await client
    .from('deals')
    .insert({
      user_id: userId,
      industry_id: input.industry,
      customer_id: input.customerId && input.customerId !== 'cust-custom' ? input.customerId : null,
      customer_name: input.customerName,
      title: input.title,
      stage: input.stage,
      value: input.value,
      probability: input.probability,
      close_date: input.closeDate,
      owner: input.owner,
      next_step: input.nextStep,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create deal');
  return {
    id: data.id,
    title: data.title,
    customerId: data.customer_id ?? '',
    customerName: data.customer_name,
    industry: data.industry_id,
    stage: data.stage,
    value: Number(data.value) || 0,
    probability: Number(data.probability) || 0,
    closeDate: String(data.close_date).slice(0, 10),
    owner: data.owner,
    nextStep: data.next_step,
    updatedAt: String(data.updated_at).slice(0, 10),
  };
}

export async function updateDealDb(
  client: SupabaseClient,
  id: string,
  patch: Partial<Deal>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.title !== undefined) dbPatch.title = patch.title;
  if (patch.stage !== undefined) dbPatch.stage = patch.stage;
  if (patch.value !== undefined) dbPatch.value = patch.value;
  if (patch.probability !== undefined) dbPatch.probability = patch.probability;
  if (patch.closeDate !== undefined) dbPatch.close_date = patch.closeDate;
  if (patch.nextStep !== undefined) dbPatch.next_step = patch.nextStep;

  const { error } = await client.from('deals').update(dbPatch).eq('id', id);
  assertNoError(error, 'Failed to update deal');
}

export async function createProjectDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<Project, 'id'>
): Promise<Project> {
  const { data, error } = await client
    .from('projects')
    .insert({
      user_id: userId,
      industry_id: input.industry,
      customer_id: input.customerId && input.customerId !== 'cust-custom' ? input.customerId : null,
      customer_name: input.customerName,
      name: input.name,
      status: input.status,
      health: input.health,
      progress: input.progress,
      budget: input.budget,
      start_date: input.startDate,
      due_date: input.dueDate,
      lead_engineer: input.leadEngineer,
      deliverable_summary: input.deliverableSummary,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create project');
  return {
    id: data.id,
    name: data.name,
    customerId: data.customer_id ?? '',
    customerName: data.customer_name,
    industry: data.industry_id,
    status: data.status,
    health: data.health,
    progress: Number(data.progress) || 0,
    budget: Number(data.budget) || 0,
    startDate: String(data.start_date).slice(0, 10),
    dueDate: String(data.due_date).slice(0, 10),
    leadEngineer: data.lead_engineer,
    deliverableSummary: data.deliverable_summary,
  };
}

export async function updateProjectDb(
  client: SupabaseClient,
  id: string,
  patch: Partial<Project>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.health !== undefined) dbPatch.health = patch.health;
  if (patch.progress !== undefined) dbPatch.progress = patch.progress;
  if (patch.budget !== undefined) dbPatch.budget = patch.budget;
  if (patch.dueDate !== undefined) dbPatch.due_date = patch.dueDate;
  if (patch.deliverableSummary !== undefined) dbPatch.deliverable_summary = patch.deliverableSummary;

  const { error } = await client.from('projects').update(dbPatch).eq('id', id);
  assertNoError(error, 'Failed to update project');
}

export async function createTaskDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<TaskItem, 'id'>
): Promise<TaskItem> {
  const { data, error } = await client
    .from('tasks')
    .insert({
      user_id: userId,
      industry_id: input.industry,
      title: input.title,
      related_project: input.relatedProject,
      priority: input.priority,
      status: input.status,
      due_date: input.dueDate,
      assignee: input.assignee,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create task');
  return {
    id: data.id,
    title: data.title,
    industry: data.industry_id,
    relatedProject: data.related_project,
    priority: data.priority,
    status: data.status,
    dueDate: String(data.due_date).slice(0, 10),
    assignee: data.assignee,
  };
}

export async function updateTaskStatusDb(
  client: SupabaseClient,
  id: string,
  status: TaskStatus
): Promise<void> {
  const { error } = await client.from('tasks').update({ status }).eq('id', id);
  assertNoError(error, 'Failed to update task');
}

export async function createCommunicationDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<CommunicationRecord, 'id' | 'timestamp'>
): Promise<CommunicationRecord> {
  const { data, error } = await client
    .from('communications')
    .insert({
      user_id: userId,
      industry_id: input.industry,
      customer_id: input.customerId || null,
      channel: input.channel,
      subject: input.subject,
      customer_name: input.customerName,
      contact_name: input.contactName,
      summary: input.summary,
      author: input.author,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to log communication');
  return {
    id: data.id,
    channel: data.channel,
    subject: data.subject,
    customerId: data.customer_id ?? '',
    customerName: data.customer_name,
    contactName: data.contact_name,
    industry: data.industry_id,
    timestamp: `${String(data.logged_at).slice(0, 10)} ${String(data.logged_at).slice(11, 16)}`,
    summary: data.summary,
    author: data.author,
  };
}

export async function createNotificationDb(
  client: SupabaseClient,
  userId: string,
  input: Omit<NotificationItem, 'id' | 'timestamp'>
): Promise<NotificationItem> {
  const { data, error } = await client
    .from('notifications')
    .insert({
      user_id: userId,
      industry_id: input.industry === 'system' ? null : input.industry,
      title: input.title,
      message: input.message,
      category: input.category,
      read: input.read,
      target_section: input.targetSection,
    })
    .select('*')
    .single();
  assertNoError(error, 'Failed to create notification');
  return {
    id: data.id,
    title: data.title,
    message: data.message,
    industry: data.industry_id ?? 'system',
    category: data.category,
    timestamp: String(data.created_at).slice(0, 10),
    read: Boolean(data.read),
    targetSection: (data.target_section || 'dashboard') as NavSection,
  };
}

export async function markNotificationReadDb(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from('notifications').update({ read: true }).eq('id', id);
  assertNoError(error, 'Failed to mark notification read');
}

export async function markAllNotificationsReadDb(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const { error } = await client
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  assertNoError(error, 'Failed to mark notifications read');
}

export async function upsertUserProfileDb(
  client: SupabaseClient,
  userId: string,
  profile: UserProfile
): Promise<void> {
  const { error } = await client.from('profiles').upsert({
    id: userId,
    name: profile.name,
    role: profile.role,
    email: profile.email,
    region: profile.region,
    currency: profile.currency,
    email_digest: profile.emailDigest,
  });
  assertNoError(error, 'Failed to save user profile');
}

export async function loadStarterSampleDataDb(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const { data: indRows, error: indErr } = await client
    .from('industries')
    .select('id, slug')
    .eq('user_id', userId);
  assertNoError(indErr, 'Failed to read industries before seeding sample records');

  let rows = (indRows ?? []) as Array<{ id: string; slug: string }>;
  if (rows.length === 0) {
    const seeded = await seedDefaultIndustriesDb(client, userId);
    rows = seeded.map((r) => ({ id: r.id, slug: r.slug }));
  }

  const slugToId = new Map(rows.map((r) => [r.slug, r.id]));
  const fallbackIndustryId = rows[0]?.id;
  if (!fallbackIndustryId) return;

  const resolveInd = (slug: string) => slugToId.get(slug) ?? fallbackIndustryId;

  const customerIdMap = new Map<string, string>();
  for (const sc of SEED_CUSTOMERS) {
    const created = await createCustomerDb(client, userId, {
      name: sc.name,
      industry: resolveInd(sc.industry),
      tier: sc.tier,
      status: sc.status,
      primaryContact: sc.primaryContact,
      email: sc.email,
      phone: sc.phone,
      location: sc.location,
      annualValue: sc.annualValue,
      owner: sc.owner,
      customFields: sc.customFields,
    });
    customerIdMap.set(sc.id, created.id);
  }

  for (const sl of SEED_LEADS) {
    await createLeadDb(client, userId, {
      company: sl.company,
      contactName: sl.contactName,
      email: sl.email,
      phone: sl.phone,
      industry: resolveInd(sl.industry),
      source: sl.source,
      status: sl.status,
      estimatedValue: sl.estimatedValue,
      owner: sl.owner,
      notes: sl.notes,
      customFields: sl.customFields,
    });
  }

  for (const sd of SEED_DEALS) {
    await createDealDb(client, userId, {
      title: sd.title,
      customerId: customerIdMap.get(sd.customerId) ?? '',
      customerName: sd.customerName,
      industry: resolveInd(sd.industry),
      stage: sd.stage,
      value: sd.value,
      probability: sd.probability,
      closeDate: sd.closeDate,
      owner: sd.owner,
      nextStep: sd.nextStep,
    });
  }

  for (const sp of SEED_PROJECTS) {
    await createProjectDb(client, userId, {
      name: sp.name,
      customerId: customerIdMap.get(sp.customerId) ?? '',
      customerName: sp.customerName,
      industry: resolveInd(sp.industry),
      status: sp.status,
      health: sp.health,
      progress: sp.progress,
      budget: sp.budget,
      startDate: sp.startDate,
      dueDate: sp.dueDate,
      leadEngineer: sp.leadEngineer,
      deliverableSummary: sp.deliverableSummary,
    });
  }

  for (const st of SEED_TASKS) {
    await createTaskDb(client, userId, {
      title: st.title,
      industry: resolveInd(st.industry),
      relatedProject: st.relatedProject,
      priority: st.priority,
      status: st.status,
      dueDate: st.dueDate,
      assignee: st.assignee,
    });
  }

  for (const sc of SEED_COMMUNICATIONS) {
    await createCommunicationDb(client, userId, {
      channel: sc.channel,
      subject: sc.subject,
      customerId: customerIdMap.get(sc.customerId) ?? '',
      customerName: sc.customerName,
      contactName: sc.contactName,
      industry: resolveInd(sc.industry),
      summary: sc.summary,
      author: sc.author,
    });
  }

  for (const sn of SEED_NOTIFICATIONS) {
    await createNotificationDb(client, userId, {
      title: sn.title,
      message: sn.message,
      industry: sn.industry === 'system' ? 'system' : resolveInd(sn.industry),
      category: sn.category,
      read: sn.read,
      targetSection: sn.targetSection,
    });
  }
}

export async function resetUserCrmDataDb(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  // Delete in dependency order; industries deletion cascades children, then re-seed cleanly
  await client.from('notifications').delete().eq('user_id', userId);
  await client.from('communications').delete().eq('user_id', userId);
  await client.from('tasks').delete().eq('user_id', userId);
  await client.from('projects').delete().eq('user_id', userId);
  await client.from('deals').delete().eq('user_id', userId);
  await client.from('leads').delete().eq('user_id', userId);
  await client.from('customers').delete().eq('user_id', userId);
  await client.from('industry_module_items').delete().eq('user_id', userId);
  await client.from('industries').delete().eq('user_id', userId);
  await loadStarterSampleDataDb(client, userId);
}
