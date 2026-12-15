import type { IndustryConfig, IndustryIconName, IndustryId } from '../types/crm.ts';

export const INDUSTRY_ICON_OPTIONS: Array<{ id: IndustryIconName; label: string }> = [
  { id: 'briefcase', label: 'Business' },
  { id: 'server', label: 'Software / Tech' },
  { id: 'sun', label: 'Solar / Energy' },
  { id: 'cpu', label: 'IoT / Electronics' },
  { id: 'factory', label: 'Manufacturing' },
  { id: 'hard-hat', label: 'Construction' },
  { id: 'flame', label: 'Oil & Gas' },
  { id: 'heart-pulse', label: 'Healthcare' },
  { id: 'shopping-bag', label: 'Retail / E-Commerce' },
  { id: 'truck', label: 'Logistics' },
  { id: 'landmark', label: 'Finance' },
  { id: 'graduation-cap', label: 'Education' },
  { id: 'leaf', label: 'Sustainability' },
  { id: 'building', label: 'Real Estate' },
  { id: 'wrench', label: 'Field Services' },
  { id: 'globe', label: 'Global / Other' },
];

export const INDUSTRY_COLOR_OPTIONS: Array<{ hex: string; label: string }> = [
  { hex: '#415A77', label: 'Muted Blue' },
  { hex: '#778D7A', label: 'Muted Sage' },
  { hex: '#1B263B', label: 'Dark Slate' },
  { hex: '#D4C4A8', label: 'Warm Beige' },
  { hex: '#0D1B2A', label: 'Deep Navy' },
  { hex: '#5C748C', label: 'Steel Slate' },
  { hex: '#5D7368', label: 'Deep Sage' },
];

export const INDUSTRIES: Record<IndustryId, IndustryConfig> = {
  'oil-gas': {
    id: 'oil-gas',
    name: 'Oil & Gas',
    shortName: 'Oil & Gas',
    description: 'Site operations, safety compliance tracking, and industrial account workflows.',
    icon: 'flame',
    accentHex: '#415A77',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'RFP / Tender',
      'HSE & Technical Review',
      'Field Pilot',
      'Procurement Review',
      'Closed Won',
    ],
    customFields: [
      { key: 'basinRegion', label: 'Basin / Site Region', type: 'text', placeholder: 'e.g., KG Basin / Jamnagar' },
      { key: 'wellCount', label: 'Active Sites / Units', type: 'number', unit: 'sites', placeholder: '5' },
      {
        key: 'hseTier',
        label: 'Safety Compliance',
        type: 'select',
        options: ['OISD Compliant', 'ISO 45001', 'Pending Review'],
      },
      {
        key: 'scadaProtocol',
        label: 'Protocol / Integration',
        type: 'select',
        options: ['OPC-UA', 'Modbus TCP', 'MQTT', 'Manual CSV'],
      },
    ],
    moduleTitle: 'Field Sites & Safety Registry',
    moduleSubtitle: 'Track site locations, equipment endpoints, and scheduled safety inspections.',
    moduleColumns: ['Site / Facility', 'Customer', 'Units / Endpoints', 'Inspection Status'],
    moduleItems: [],
    workflows: [
      {
        id: 'wf-og-1',
        name: 'Safety Certificate Renewal Reminder',
        trigger: '30 days before certificate expiry',
        action: 'Create compliance follow-up task for account owner',
        enabled: true,
      },
      {
        id: 'wf-og-2',
        name: 'Pilot Completion Handoff',
        trigger: 'Deal enters Procurement Review',
        action: 'Notify onboarding lead to prepare rollout checklist',
        enabled: false,
      },
    ],
  },

  solar: {
    id: 'solar',
    name: 'Solar Energy',
    shortName: 'Solar Energy',
    description: 'Solar installation tracking, capacity records, net-metering approvals, and AMC schedules.',
    icon: 'sun',
    accentHex: '#D4C4A8',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Site Assessment',
      'Discom & Permitting',
      'Engineering Design',
      'PPA / Contract Review',
      'Closed Won',
    ],
    customFields: [
      { key: 'installedCapacityMw', label: 'Installed Capacity (kW / MW)', type: 'number', unit: 'kW', placeholder: '500' },
      { key: 'utilityTerritory', label: 'Discom / Utility', type: 'text', placeholder: 'e.g., MSEDCL / BESCOM' },
      {
        key: 'inverterVendor',
        label: 'System Type',
        type: 'select',
        options: ['Commercial Rooftop', 'Ground Mount Utility', 'Hybrid + Battery'],
      },
      {
        key: 'permitStatus',
        label: 'Net Metering Status',
        type: 'select',
        options: ['Approved', 'Discom Review', 'Application Drafted'],
      },
    ],
    moduleTitle: 'Solar Installations & Approvals',
    moduleSubtitle: 'Manage commissioned arrays, rated capacity, and utility net-metering milestones.',
    moduleColumns: ['Project / Array', 'Customer', 'Capacity', 'Approval Status'],
    moduleItems: [
      {
        id: 'sol-demo-1',
        name: 'Sanand Industrial Rooftop',
        code: 'SOL-101',
        customerName: 'SuryaGrid Renewables Pvt Ltd',
        primaryMetricLabel: 'Capacity',
        primaryMetricValue: '850 kWp',
        secondaryMetricLabel: 'Discom',
        secondaryMetricValue: 'Net-metering approved',
        status: 'Operational',
        updatedAt: '2026-12-05',
      },
    ],
    workflows: [
      {
        id: 'wf-sol-1',
        name: 'Discom Approval Follow-Up',
        trigger: 'Net-metering review open > 14 days',
        action: 'Assign follow-up task to project coordinator',
        enabled: true,
      },
    ],
  },

  iot: {
    id: 'iot',
    name: 'Internet of Things (IoT)',
    shortName: 'IoT',
    description: 'Connected device inventories, gateway provisioning, firmware versions, and support SLAs.',
    icon: 'cpu',
    accentHex: '#1B263B',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Requirement Discovery',
      'Hardware / PoC Trial',
      'Security Review',
      'Commercial Proposal',
      'Closed Won',
    ],
    customFields: [
      { key: 'connectedDevices', label: 'Device Count', type: 'number', unit: 'devices', placeholder: '250' },
      {
        key: 'connectivityType',
        label: 'Connectivity Type',
        type: 'select',
        options: ['4G LTE / NB-IoT', 'LoRaWAN', 'Wi-Fi / BLE', 'Ethernet'],
      },
      { key: 'firmwareBranch', label: 'Firmware Version', type: 'text', placeholder: 'e.g., v1.4.0' },
      {
        key: 'ingestionTier',
        label: 'Plan Tier',
        type: 'select',
        options: ['Starter (< 500)', 'Growth (500 - 5,000)', 'Scale (5,000+)'],
      },
    ],
    moduleTitle: 'Device Fleet & Firmware Registry',
    moduleSubtitle: 'Track deployed hardware batches, active device counts, and firmware releases.',
    moduleColumns: ['Fleet / Batch', 'Customer', 'Device Count', 'Firmware Version'],
    moduleItems: [],
    workflows: [
      {
        id: 'wf-iot-1',
        name: 'Device Quota Expansion Check',
        trigger: 'Customer nears licensed device limit',
        action: 'Notify sales owner to prepare upgrade quote',
        enabled: true,
      },
    ],
  },

  manufacturing: {
    id: 'manufacturing',
    name: 'Manufacturing',
    shortName: 'Manufacturing',
    description: 'Factory deployments, ERP integration tracking, quality standards, and AMC renewals.',
    icon: 'factory',
    accentHex: '#778D7A',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Plant Discovery',
      'ERP / Workflow Fit',
      'Line Pilot',
      'Commercial Approval',
      'Closed Won',
    ],
    customFields: [
      { key: 'plantCount', label: 'Factory / Plant Count', type: 'number', unit: 'plants', placeholder: '2' },
      { key: 'erpSystem', label: 'Existing ERP / Tally', type: 'text', placeholder: 'e.g., TallyPrime / SAP' },
      {
        key: 'isoCert',
        label: 'Quality Certification',
        type: 'select',
        options: ['ISO 9001:2015', 'IATF 16949', 'None / In Progress'],
      },
    ],
    moduleTitle: 'Plant Deployments & Quality Audits',
    moduleSubtitle: 'Monitor customer manufacturing units, ERP connectors, and audit readiness.',
    moduleColumns: ['Plant / Line', 'Customer', 'ERP / Connector', 'Audit Status'],
    moduleItems: [],
    workflows: [
      {
        id: 'wf-mfg-1',
        name: 'Annual Maintenance Renewal Alert',
        trigger: '30 days before AMC end date',
        action: 'Generate renewal task for account manager',
        enabled: true,
      },
    ],
  },

  construction: {
    id: 'construction',
    name: 'Construction',
    shortName: 'Construction',
    description: 'Site progress tracking, contractor details, change orders, and billing milestones.',
    icon: 'hard-hat',
    accentHex: '#5C748C',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Tender / Enquiry',
      'Estimation & BOQ',
      'Technical Qualification',
      'Contract Award',
      'Closed Won',
    ],
    customFields: [
      { key: 'gcLicense', label: 'Contractor Registration', type: 'text', placeholder: 'e.g., GST / Class-A Reg' },
      { key: 'activeSites', label: 'Active Job Sites', type: 'number', unit: 'sites', placeholder: '3' },
      {
        key: 'projectDelivery',
        label: 'Contract Type',
        type: 'select',
        options: ['Turnkey EPC', 'Item Rate', 'Lump Sum'],
      },
    ],
    moduleTitle: 'Job Sites & Change Orders',
    moduleSubtitle: 'Organize active construction sites, billing milestones, and compliance documents.',
    moduleColumns: ['Job Site', 'Customer', 'Contract Scope', 'Milestone Status'],
    moduleItems: [],
    workflows: [
      {
        id: 'wf-con-1',
        name: 'High-Value Change Order Review',
        trigger: 'Change order exceeds ₹2,50,000',
        action: 'Flag for project lead approval',
        enabled: true,
      },
    ],
  },

  'it-software': {
    id: 'it-software',
    name: 'IT & Software Services',
    shortName: 'IT & Software',
    description: 'Client software implementations, sprint delivery, support plans, and subscription renewals.',
    icon: 'server',
    accentHex: '#0D1B2A',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Discovery Call',
      'Solution Demo',
      'Proposal & SOW',
      'Contract Sign-off',
      'Closed Won',
    ],
    customFields: [
      { key: 'cloudStack', label: 'Tech / Deployment Stack', type: 'text', placeholder: 'e.g., React / Node / AWS' },
      { key: 'licensedSeats', label: 'User Seats', type: 'number', unit: 'seats', placeholder: '50' },
      {
        key: 'deploymentModel',
        label: 'Hosting Model',
        type: 'select',
        options: ['Cloud SaaS', 'Dedicated VPC', 'On-Premise'],
      },
    ],
    moduleTitle: 'Client Environments & Releases',
    moduleSubtitle: 'Track client software deployments, active seat counts, and release milestones.',
    moduleColumns: ['Environment / App', 'Customer', 'Licensed Seats', 'Release Status'],
    moduleItems: [
      {
        id: 'it-demo-1',
        name: 'Core Portal Deployment',
        code: 'APP-01',
        customerName: 'Pragati FinServe Tech',
        primaryMetricLabel: 'Seats',
        primaryMetricValue: '65 users',
        secondaryMetricLabel: 'Hosting',
        secondaryMetricValue: 'Cloud SaaS',
        status: 'Operational',
        updatedAt: '2026-11-20',
      },
    ],
    workflows: [
      {
        id: 'wf-it-1',
        name: 'Onboarding Kickoff Task Creation',
        trigger: 'Deal moves to Closed Won',
        action: 'Create implementation kickoff project & welcome email',
        enabled: true,
      },
    ],
  },

  general: {
    id: 'general',
    name: 'General Business',
    shortName: 'General Business',
    description: 'Standard B2B customer accounts, sales follow-ups, retainers, and annual renewals.',
    icon: 'briefcase',
    accentHex: '#5D7368',
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Lead Qualification',
      'Requirement Discussion',
      'Commercial Quote',
      'Negotiation',
      'Closed Won',
    ],
    customFields: [
      {
        key: 'segment',
        label: 'Business Segment',
        type: 'select',
        options: ['Enterprise', 'Mid-Market', 'SME / Startup'],
      },
      { key: 'renewalMonth', label: 'Renewal Period', type: 'text', placeholder: 'e.g., March 2027' },
      {
        key: 'billingCycle',
        label: 'Billing Cycle',
        type: 'select',
        options: ['Annual', 'Quarterly', 'Monthly Retainer'],
      },
    ],
    moduleTitle: 'Account Check-ins & Renewals',
    moduleSubtitle: 'Track upcoming contract renewals and scheduled account review calls.',
    moduleColumns: ['Review / Account', 'Contact', 'Billing Terms', 'Renewal Status'],
    moduleItems: [],
    workflows: [
      {
        id: 'wf-gen-1',
        name: 'Renewal Check-in Reminder',
        trigger: '45 days before contract renewal date',
        action: 'Create renewal review task for account owner',
        enabled: true,
      },
    ],
  },
};

export const INDUSTRY_LIST: IndustryConfig[] = Object.values(INDUSTRIES);

export function createIndustrySlug(name: string, existingIds: string[]): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'custom-industry';
  if (!existingIds.includes(base)) return base;
  let counter = 2;
  while (existingIds.includes(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export function buildDefaultIndustryConfig(input: {
  id: string;
  name: string;
  description: string;
  icon: IndustryIconName;
  accentHex: string;
}): IndustryConfig {
  const cleanName = input.name.trim();
  const shortName = cleanName.length > 22 ? `${cleanName.slice(0, 20).trim()}…` : cleanName;
  return {
    id: input.id,
    name: cleanName,
    shortName,
    description:
      input.description.trim() ||
      `Dedicated CRM workspace for ${cleanName} customers, deals, projects, and tasks.`,
    icon: input.icon,
    accentHex: input.accentHex,
    badgeBg: 'bg-[#EDE6D3] border-[#D4C4A8]',
    badgeText: 'text-[#0D1B2A]',
    pipelineStages: [
      'Lead Intake',
      'Discovery',
      'Proposal',
      'Negotiation',
      'Closed Won',
    ],
    customFields: [
      {
        key: 'accountTier',
        label: 'Account Category',
        type: 'select',
        options: ['Key Account', 'Growth', 'Standard'],
      },
      {
        key: 'primaryRegion',
        label: 'Operating Region',
        type: 'text',
        placeholder: 'e.g., West India',
      },
      {
        key: 'renewalPeriod',
        label: 'Renewal Period',
        type: 'text',
        placeholder: 'e.g., Q4 2027',
      },
    ],
    moduleTitle: `${shortName} Operations Registry`,
    moduleSubtitle: `Track key ${cleanName.toLowerCase()} deliverables, accounts, and milestones.`,
    moduleColumns: ['Record / Item', 'Customer', 'Primary Metric', 'Notes'],
    moduleItems: [],
    workflows: [
      {
        id: `wf-${input.id}-1`,
        name: 'Renewal Check-in Reminder',
        trigger: '30 days before renewal date',
        action: 'Create follow-up task for account owner',
        enabled: true,
      },
    ],
  };
}
