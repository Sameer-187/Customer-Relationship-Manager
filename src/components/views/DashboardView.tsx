import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Circle,
  FolderKanban,
  IndianRupee,
  Kanban,
  Layers,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_LIST } from '../../data/industries';
import { formatCurrency, formatDate, getScopeLabel } from '../../utils/format';
import { KpiCard } from '../ui/KpiCard';
import { HorizontalBarBreakdown } from '../ui/Charts';
import { IndustryBadge } from '../ui/IndustryBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { IndustryId } from '../../types/crm';

export const DashboardView: React.FC = () => {
  const {
    customers,
    leads,
    projects,
    deals,
    tasks,
    communications,
    workspaceScope,
    setWorkspaceScope,
    setFocusedIndustry,
    setActiveSection,
    toggleTaskStatus,
  } = useCrmStore();

  const scopedCustomers =
    workspaceScope === 'all' ? customers : customers.filter((c) => c.industry === workspaceScope);
  const scopedLeads =
    workspaceScope === 'all'
      ? leads.filter((l) => l.status !== 'Converted' && l.status !== 'Disqualified')
      : leads.filter(
          (l) => l.industry === workspaceScope && l.status !== 'Converted' && l.status !== 'Disqualified'
        );
  const scopedProjects =
    workspaceScope === 'all'
      ? projects.filter((p) => p.status !== 'Completed')
      : projects.filter((p) => p.industry === workspaceScope && p.status !== 'Completed');
  const scopedOpenDeals =
    workspaceScope === 'all'
      ? deals.filter((d) => d.stage !== 'Closed Won')
      : deals.filter((d) => d.industry === workspaceScope && d.stage !== 'Closed Won');
  const scopedWonDeals =
    workspaceScope === 'all'
      ? deals.filter((d) => d.stage === 'Closed Won')
      : deals.filter((d) => d.industry === workspaceScope && d.stage === 'Closed Won');
  const scopedComms =
    workspaceScope === 'all'
      ? communications
      : communications.filter((c) => c.industry === workspaceScope);
  const pendingTasks = (
    workspaceScope === 'all' ? tasks : tasks.filter((t) => t.industry === workspaceScope)
  ).filter((t) => t.status !== 'Done');

  const contractedRevenue = scopedCustomers.reduce((sum, c) => sum + c.annualValue, 0);
  const wonDealRevenue = scopedWonDeals.reduce((sum, d) => sum + d.value, 0);
  const totalRevenue = contractedRevenue + wonDealRevenue;
  const openPipelineValue = scopedOpenDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedPipeline = scopedOpenDeals.reduce(
    (sum, d) => sum + Math.round((d.value * d.probability) / 100),
    0
  );

  const revenueSummaryItems = [
    {
      id: 'contracts',
      label: `Customer Contracts (${scopedCustomers.length})`,
      value: contractedRevenue,
      color: '#172554',
    },
    {
      id: 'open-pipeline',
      label: `Open Pipeline (${scopedOpenDeals.length} deals)`,
      value: openPipelineValue,
      color: '#2563EB',
    },
    {
      id: 'weighted',
      label: 'Weighted Deal Forecast',
      value: weightedPipeline,
      color: '#0284C7',
    },
    {
      id: 'won',
      label: `Closed Won Deals (${scopedWonDeals.length})`,
      value: wonDealRevenue,
      color: '#059669',
    },
  ];

  const industryRevenueItems = INDUSTRY_LIST.map((ind) => {
    const indCusts = customers.filter((c) => c.industry === ind.id);
    const rev = indCusts.reduce((acc, c) => acc + c.annualValue, 0);
    const dealCount = deals.filter((d) => d.industry === ind.id && d.stage !== 'Closed Won').length;
    return {
      id: ind.id,
      label: ind.name,
      value: rev,
      color: ind.accentHex,
      sublabel: `${indCusts.length} ${indCusts.length === 1 ? 'customer' : 'customers'}, ${dealCount} ${
        dealCount === 1 ? 'deal' : 'deals'
      }`,
    };
  });

  const hasAnyRevenue = totalRevenue > 0 || openPipelineValue > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
              Customer Relationship Manager
            </h1>
            <span className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-xs font-medium text-[#172554]">
              {getScopeLabel(workspaceScope)}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            Overview of prototype customers, leads, projects, deals, and revenue in INR (₹).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspaceScope !== 'all' && (
            <button
              type="button"
              onClick={() => setWorkspaceScope('all')}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Show All Industries
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveSection('workspaces')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#172554] px-3.5 py-2 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#1E3A8A]"
          >
            <Layers className="h-3.5 w-3.5" />
            Industry Workspaces
          </button>
        </div>
      </div>

      {/* 5 Required Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          label="Total Customers"
          value={String(scopedCustomers.length)}
          subtitle={
            scopedCustomers.length === 0
              ? 'No customer records yet'
              : `${scopedCustomers.filter((c) => c.status === 'Active').length} active`
          }
          icon={Building2}
          onClick={() => setActiveSection('customers')}
        />
        <KpiCard
          label="Active Leads"
          value={String(scopedLeads.length)}
          subtitle={
            scopedLeads.length === 0
              ? 'No active leads'
              : `${scopedLeads.filter((l) => l.status === 'Qualified').length} qualified`
          }
          icon={UserPlus}
          onClick={() => setActiveSection('leads')}
        />
        <KpiCard
          label="Active Projects"
          value={String(scopedProjects.length)}
          subtitle={scopedProjects.length === 0 ? 'No active projects' : 'In planning or delivery'}
          icon={FolderKanban}
          onClick={() => setActiveSection('projects')}
        />
        <KpiCard
          label="Active Deals"
          value={String(scopedOpenDeals.length)}
          subtitle={
            scopedOpenDeals.length === 0
              ? 'No open deals'
              : `Pipeline: ${formatCurrency(openPipelineValue, 'INR', true)}`
          }
          icon={Kanban}
          onClick={() => setActiveSection('pipeline')}
        />
        <KpiCard
          label="Total Revenue"
          value={formatCurrency(totalRevenue, 'INR', true)}
          subtitle={
            totalRevenue === 0
              ? 'No revenue recorded yet'
              : `${formatCurrency(totalRevenue, 'INR')} total value`
          }
          icon={IndianRupee}
          onClick={() => setActiveSection('analytics')}
        />
      </div>

      {/* Revenue Overview & Industry-wise Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Revenue Overview</h2>
              <p className="text-xs text-[#64748B]">
                Calculated directly from active contracts and pipeline deals
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('analytics')}
              className="text-xs font-medium text-[#2563EB] hover:underline"
            >
              View reports
            </button>
          </div>

          {hasAnyRevenue ? (
            <HorizontalBarBreakdown items={revenueSummaryItems} />
          ) : (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-10 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No revenue records yet.</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add your first customer or deal to track revenue in INR.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Industry-wise Overview</h2>
              <p className="text-xs text-[#64748B]">Select any industry to open its workspace</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('workspaces')}
              className="text-xs font-medium text-[#2563EB] hover:underline"
            >
              All 7 workspaces
            </button>
          </div>
          <HorizontalBarBreakdown
            items={industryRevenueItems}
            onSelect={(id) => {
              const indId = id as IndustryId;
              setFocusedIndustry(indId);
              setWorkspaceScope(indId);
              setActiveSection('workspaces');
            }}
          />
        </section>
      </div>

      {/* Pending Tasks & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Pending Tasks</h2>
              <p className="text-xs text-[#64748B]">Open action items assigned across projects</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
            >
              All tasks <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No pending tasks.</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add a task in the Tasks module to track follow-ups.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {pendingTasks.slice(0, 5).map((task) => (
                <li key={task.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => toggleTaskStatus(task.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    {task.status === 'Done' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8] hover:text-[#2563EB]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#0F172A]">{task.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <IndustryBadge industry={task.industry} compact />
                        <span>{task.relatedProject}</span>
                        <span>• Due {formatDate(task.dueDate)}</span>
                      </div>
                    </div>
                  </button>
                  <StatusBadge label={task.priority} showDot={false} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Recent Activities</h2>
              <p className="text-xs text-[#64748B]">Logged calls, meetings, and client emails</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('communication')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {scopedComms.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[#0F172A]">No recent activities yet.</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Log a call, email, or meeting in Communication to see updates here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {scopedComms.slice(0, 5).map((c) => (
                <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#172554]">
                      <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" />
                      <span>{c.channel}</span>
                      <span className="text-[#94A3B8]">•</span>
                      <span className="text-[#0F172A]">{c.customerName}</span>
                    </div>
                    <span className="text-[11px] text-[#94A3B8] tabular-nums">{c.timestamp}</span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-[#0F172A]">{c.subject}</div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#64748B]">{c.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
