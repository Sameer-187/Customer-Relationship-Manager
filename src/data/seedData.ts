import {
  CommunicationRecord,
  Customer,
  Deal,
  Lead,
  NotificationItem,
  Project,
  TaskItem,
  UserProfile,
} from '../types/crm';

export const SEED_USER_PROFILE: UserProfile = {
  name: 'Aarav Sharma',
  role: 'Sales Director',
  email: 'aarav.sharma@enterprise-crm.in',
  region: 'India (IST)',
  currency: 'INR',
  emailDigest: true,
};

/**
 * Minimal initial dataset to showcase multi-industry CRM workflows in INR.
 */
export const SEED_CUSTOMERS: Customer[] = [
  {
    id: 'cust-demo-1',
    name: 'Pragati FinServe Tech',
    industry: 'it-software',
    tier: 'Mid-Market',
    status: 'Active',
    primaryContact: 'Rohan Kulkarni',
    email: 'rohan@pragatifinserve.in',
    phone: '+91 98204 11230',
    location: 'Bengaluru, KA',
    annualValue: 485000,
    owner: 'Aarav Sharma',
    createdAt: '2026-11-12',
    customFields: {
      cloudStack: 'React / Node.js / AWS Mumbai',
      licensedSeats: 65,
      deploymentModel: 'Cloud SaaS',
    },
  },
  {
    id: 'cust-demo-2',
    name: 'SuryaGrid Renewables Pvt Ltd',
    industry: 'solar',
    tier: 'Enterprise',
    status: 'Onboarding',
    primaryContact: 'Meera Patel',
    email: 'meera.patel@suryagrid.in',
    phone: '+91 98250 44190',
    location: 'Ahmedabad, GJ',
    annualValue: 800000,
    owner: 'Aarav Sharma',
    createdAt: '2026-12-02',
    customFields: {
      installedCapacityMw: 850,
      utilityTerritory: 'UGVCL / GUVNL',
      inverterVendor: 'Commercial Rooftop',
      permitStatus: 'Approved',
    },
  },
];

export const SEED_LEADS: Lead[] = [
  {
    id: 'lead-demo-1',
    company: 'Navkar Precision Works',
    contactName: 'Vikram Desai',
    email: 'vikram@navkarprecision.in',
    phone: '+91 98230 77412',
    industry: 'manufacturing',
    source: 'Website',
    status: 'Qualified',
    estimatedValue: 350000,
    owner: 'Aarav Sharma',
    createdAt: '2026-12-10',
    notes: 'Seeking order tracking and plant CRM setup for 2 Pune units.',
    customFields: {
      plantCount: 2,
      erpSystem: 'TallyPrime',
      isoCert: 'ISO 9001:2015',
    },
  },
  {
    id: 'lead-demo-2',
    company: 'SenseEdge IoT Labs',
    contactName: 'Ananya Iyer',
    email: 'ananya@senseedge.in',
    phone: '+91 98450 61820',
    industry: 'iot',
    source: 'Referral',
    status: 'New',
    estimatedValue: 220000,
    owner: 'Aarav Sharma',
    createdAt: '2026-12-13',
    notes: 'Managing 400 smart cold-storage sensors across Maharashtra.',
    customFields: {
      connectedDevices: 400,
      connectivityType: '4G LTE / NB-IoT',
      firmwareBranch: 'v1.4.0',
      ingestionTier: 'Starter (< 500)',
    },
  },
];

export const SEED_DEALS: Deal[] = [
  {
    id: 'deal-demo-1',
    title: 'Annual CRM & Portal License',
    customerId: 'cust-demo-1',
    customerName: 'Pragati FinServe Tech',
    industry: 'it-software',
    stage: 'Proposal & SOW',
    value: 485000,
    probability: 60,
    closeDate: '2026-12-29',
    owner: 'Aarav Sharma',
    nextStep: 'Share finalized annual agreement for sign-off',
    updatedAt: '2026-12-14',
  },
  {
    id: 'deal-demo-2',
    title: 'Rooftop Fleet Tracking Suite',
    customerId: 'cust-demo-2',
    customerName: 'SuryaGrid Renewables Pvt Ltd',
    industry: 'solar',
    stage: 'PPA / Contract Review',
    value: 800000,
    probability: 80,
    closeDate: '2027-01-15',
    owner: 'Aarav Sharma',
    nextStep: 'Confirm Phase 1 onboarding schedule with operations lead',
    updatedAt: '2026-12-13',
  },
];

export const SEED_PROJECTS: Project[] = [
  {
    id: 'proj-demo-1',
    name: 'Client Portal Onboarding',
    customerId: 'cust-demo-1',
    customerName: 'Pragati FinServe Tech',
    industry: 'it-software',
    status: 'In Progress',
    health: 'On Track',
    progress: 65,
    budget: 250000,
    startDate: '2026-11-20',
    dueDate: '2027-01-10',
    leadEngineer: 'Karan Verma',
    deliverableSummary: 'Core workspace setup, role permissions, and user training.',
  },
  {
    id: 'proj-demo-2',
    name: 'Solar Site Workflow Setup',
    customerId: 'cust-demo-2',
    customerName: 'SuryaGrid Renewables Pvt Ltd',
    industry: 'solar',
    status: 'Planning',
    health: 'On Track',
    progress: 20,
    budget: 420000,
    startDate: '2026-12-05',
    dueDate: '2027-02-01',
    leadEngineer: 'Neha Joshi',
    deliverableSummary: 'Discom approval checklist configuration and customer data import.',
  },
];

export const SEED_TASKS: TaskItem[] = [
  {
    id: 'task-demo-1',
    title: 'Send finalized commercial proposal to Pragati FinServe',
    industry: 'it-software',
    relatedProject: 'Client Portal Onboarding',
    priority: 'High',
    status: 'Todo',
    dueDate: '2026-12-18',
    assignee: 'Aarav Sharma',
  },
  {
    id: 'task-demo-2',
    title: 'Collect Discom approval documents from SuryaGrid',
    industry: 'solar',
    relatedProject: 'Solar Site Workflow Setup',
    priority: 'Medium',
    status: 'In Progress',
    dueDate: '2026-12-22',
    assignee: 'Neha Joshi',
  },
];

export const SEED_COMMUNICATIONS: CommunicationRecord[] = [
  {
    id: 'comm-demo-1',
    channel: 'Meeting',
    subject: 'Product Walkthrough & Pricing Review',
    customerId: 'cust-demo-1',
    customerName: 'Pragati FinServe Tech',
    contactName: 'Rohan Kulkarni',
    industry: 'it-software',
    timestamp: '2026-12-14 15:30',
    summary: 'Reviewed multi-industry CRM scope; agreed on ₹4,85,000 annual subscription.',
    author: 'Aarav Sharma',
  },
  {
    id: 'comm-demo-2',
    channel: 'Call',
    subject: 'Onboarding Kickoff Call',
    customerId: 'cust-demo-2',
    customerName: 'SuryaGrid Renewables Pvt Ltd',
    contactName: 'Meera Patel',
    industry: 'solar',
    timestamp: '2026-12-12 11:15',
    summary: 'Confirmed Ahmedabad rooftop site list and scheduled data import for next week.',
    author: 'Aarav Sharma',
  },
];

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-demo-1',
    title: 'Proposal Follow-up Due',
    message: 'Pragati FinServe Tech commercial agreement is scheduled for review this week.',
    industry: 'it-software',
    category: 'Deal',
    timestamp: 'Today',
    read: false,
    targetSection: 'pipeline',
  },
];
