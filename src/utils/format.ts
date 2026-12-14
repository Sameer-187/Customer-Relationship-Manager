import { IndustryId, WorkspaceScope } from '../types/crm';
import { INDUSTRIES } from '../data/industries';

/**
 * Formats amounts in Indian Rupees (INR) using en-IN digit grouping
 * (e.g., ₹4,85,000) and Lakh/Crore notation when compact is enabled.
 */
export function formatCurrency(amount: number, _currency: 'INR' = 'INR', compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (compact) {
    const abs = Math.abs(safe);
    const sign = safe < 0 ? '-' : '';
    if (abs >= 1_00_00_000) {
      return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
    }
    if (abs >= 1_00_000) {
      return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
    }
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function getScopeLabel(scope: WorkspaceScope): string {
  if (scope === 'all') return 'All Industries';
  return INDUSTRIES[scope].name;
}

export function getIndustryPipelineStages(scope: WorkspaceScope): string[] {
  if (scope !== 'all') {
    return INDUSTRIES[scope].pipelineStages;
  }
  return [
    'Discovery & Intake',
    'Technical / Compliance Review',
    'Proposal & Evaluation',
    'Commercial & Legal',
    'Closed Won',
  ];
}

export function mapIndustryStageToUnified(industry: IndustryId, stage: string): string {
  const stages = INDUSTRIES[industry].pipelineStages;
  const idx = stages.indexOf(stage);
  const unified = getIndustryPipelineStages('all');
  if (idx === -1) return unified[0];
  return unified[Math.min(idx, unified.length - 1)];
}

export function getDefaultProbabilityForStage(industry: IndustryId, stage: string): number {
  const stages = INDUSTRIES[industry].pipelineStages;
  const idx = stages.indexOf(stage);
  if (idx === -1) return 20;
  const map = [20, 40, 60, 80, 100];
  return map[Math.min(idx, map.length - 1)];
}
