export type IndustryId = string;

export type IndustryIconName =
  | 'flame'
  | 'sun'
  | 'cpu'
  | 'factory'
  | 'hard-hat'
  | 'server'
  | 'briefcase'
  | 'heart-pulse'
  | 'shopping-bag'
  | 'truck'
  | 'landmark'
  | 'graduation-cap'
  | 'leaf'
  | 'building'
  | 'wrench'
  | 'globe';

export type WorkspaceScope = 'all' | IndustryId;

export type UserRole = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

export type AccountStatus = 'Active' | 'Pending Registration' | 'Disabled';

export type NavSection =
  | 'dashboard'
  | 'workspaces'
  | 'manage-industries'
  | 'customers'
  | 'leads'
  | 'pipeline'
  | 'projects'
  | 'tasks'
  | 'communication'
  | 'analytics'
  | 'notifications'
  | 'user-management'
  | 'settings';

export type CustomerStatus = 'Active' | 'Onboarding' | 'Inactive';
export type AccountTier = 'Enterprise' | 'Mid-Market' | 'Small Business';

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Converted' | 'Disqualified';

export type ProjectStatus = 'Planning' | 'In Progress' | 'On Hold' | 'Completed';
export type HealthStatus = 'On Track' | 'Needs Attention' | 'Critical';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'Todo' | 'In Progress' | 'Done';

export type CommChannel = 'Email' | 'Call' | 'Meeting' | 'Note';

export interface CustomFieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select';
  options?: string[];
  unit?: string;
  placeholder?: string;
}

export interface IndustryModuleItem {
  id: string;
  name: string;
  code: string;
  customerName: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  status: 'Operational' | 'Review' | 'Alert';
  updatedAt: string;
}

export interface IndustryWorkflow {
  id: string;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
}

export interface IndustryConfig {
  id: IndustryId;
  name: string;
  shortName: string;
  description: string;
  icon: IndustryIconName;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
  pipelineStages: string[];
  customFields: CustomFieldDef[];
  moduleTitle: string;
  moduleSubtitle: string;
  moduleColumns: [string, string, string, string];
  moduleItems: IndustryModuleItem[];
  workflows: IndustryWorkflow[];
}

export interface Customer {
  id: string;
  userId?: string;
  assignedTo?: string | null;
  name: string;
  industry: IndustryId;
  tier: AccountTier;
  status: CustomerStatus;
  primaryContact: string;
  email: string;
  phone: string;
  location: string;
  annualValue: number;
  owner: string;
  createdAt: string;
  customFields: Record<string, string | number>;
}

export interface Lead {
  id: string;
  userId?: string;
  assignedTo?: string | null;
  customerId?: string;
  customerName?: string;
  convertedCustomerId?: string;
  company: string;
  contactName: string;
  email: string;
  phone: string;
  industry: IndustryId;
  source: 'Website' | 'Referral' | 'Event' | 'Outbound' | 'Partner';
  status: LeadStatus;
  estimatedValue: number;
  owner: string;
  createdAt: string;
  notes: string;
  customFields: Record<string, string | number>;
}

export interface Deal {
  id: string;
  userId?: string;
  assignedTo?: string | null;
  title: string;
  customerId: string;
  customerName: string;
  industry: IndustryId;
  stage: string;
  value: number;
  probability: number;
  closeDate: string;
  owner: string;
  nextStep: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  userId?: string;
  assignedTo?: string | null;
  name: string;
  customerId: string;
  customerName: string;
  industry: IndustryId;
  status: ProjectStatus;
  health: HealthStatus;
  progress: number;
  budget: number;
  startDate: string;
  dueDate: string;
  leadEngineer: string;
  deliverableSummary: string;
}

export interface TaskItem {
  id: string;
  userId?: string;
  assignedTo?: string | null;
  title: string;
  industry: IndustryId;
  relatedProject: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assignee: string;
}

export interface CommunicationRecord {
  id: string;
  userId?: string;
  channel: CommChannel;
  subject: string;
  customerId: string;
  customerName: string;
  contactName: string;
  industry: IndustryId;
  timestamp: string;
  summary: string;
  author: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  industry: IndustryId | 'system';
  category: 'Deal' | 'Task' | 'System';
  timestamp: string;
  read: boolean;
  targetSection: NavSection;
}

export interface UserProfile {
  id?: string;
  name: string;
  role: UserRole;
  email: string;
  region: string;
  currency: 'INR';
  emailDigest: boolean;
  status?: 'Active' | 'Disabled';
}

export interface ManagedUserRecord {
  id: string;
  userId?: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  isCurrentUser: boolean;
  isPendingRegistration: boolean;
}

export interface LocalEmployee {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'Active' | 'Disabled';
  region: string;
  emailDigest: boolean;
  createdAt: string;
}

export interface UserRoleRecord {
  role: UserRole;
  label: string;
  description: string;
  capabilities: string[];
  updatedAt: string;
}

export interface CrmSettingsRecord {
  key: string;
  value: unknown;
  updatedAt: string;
}

export interface CrmBackupPayload {
  app: 'customer-relationship-manager';
  schemaVersion: number;
  exportedAt: string;
  data: {
    industries: IndustryConfig[];
    customers: Customer[];
    leads: Lead[];
    deals: Deal[];
    projects: Project[];
    tasks: TaskItem[];
    activities: CommunicationRecord[];
    notifications: NotificationItem[];
    employees: LocalEmployee[];
    user_roles: UserRoleRecord[];
    crm_settings: CrmSettingsRecord[];
  };
}

export interface CrmBackupSummary {
  exportedAt: string;
  schemaVersion: number;
  counts: {
    industries: number;
    customers: number;
    leads: number;
    deals: number;
    projects: number;
    tasks: number;
    activities: number;
    employees: number;
  };
}

export interface TeamMemberSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
