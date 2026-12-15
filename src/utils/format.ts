import { IndustryConfig, IndustryId, WorkspaceScope } from '../types/crm';
import { INDUSTRIES } from '../data/industries';

const DEFAULT_UNIFIED_STAGES = [
  'Discovery & Intake',
  'Technical / Compliance Review',
  'Proposal & Evaluation',
  'Commercial & Legal',
  'Closed Won',
];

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

export function getScopeLabel(
  scope: WorkspaceScope,
  industries: Record<string, IndustryConfig> = INDUSTRIES
): string {
  if (scope === 'all') return 'All Industries';
  return industries[scope]?.name ?? 'All Industries';
}

export function getIndustryPipelineStages(
  scope: WorkspaceScope,
  industries: Record<string, IndustryConfig> = INDUSTRIES
): string[] {
  if (scope !== 'all') {
    return industries[scope]?.pipelineStages ?? DEFAULT_UNIFIED_STAGES;
  }
  return DEFAULT_UNIFIED_STAGES;
}

export function mapIndustryStageToUnified(
  industry: IndustryId,
  stage: string,
  industries: Record<string, IndustryConfig> = INDUSTRIES
): string {
  const stages = industries[industry]?.pipelineStages ?? DEFAULT_UNIFIED_STAGES;
  const idx = stages.indexOf(stage);
  if (idx === -1) return DEFAULT_UNIFIED_STAGES[0];
  return DEFAULT_UNIFIED_STAGES[Math.min(idx, DEFAULT_UNIFIED_STAGES.length - 1)];
}

export function getDefaultProbabilityForStage(
  industry: IndustryId,
  stage: string,
  industries: Record<string, IndustryConfig> = INDUSTRIES
): number {
  const stages = industries[industry]?.pipelineStages ?? DEFAULT_UNIFIED_STAGES;
  const idx = stages.indexOf(stage);
  if (idx === -1) return 20;
  const map = [20, 40, 60, 80, 100];
  return map[Math.min(idx, map.length - 1)];
}
