import React from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Circle,
  FolderKanban,
  IndianRupee,
  Layers,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { formatCurrency, formatDate } from '../../utils/format';
import { KpiCard } from '../ui/KpiCard';
import { HorizontalBarBreakdown, VerticalBarChart } from '../ui/Charts';
import { StatusBadge } from '../ui/StatusBadge';

export const DashboardView: React.FC = () => {
  const {
    customers,
    leads,
    projects,
    deals,
    tasks,
    communications,
    industries,
    permissions,
    setActiveSection,
    toggleTaskStatus,
    resetDemoData,
    isSyncing,
  } = useCrmStore();

  const activeLeads = leads.filter(
    (l) => l.status !== 'Converted' && l.status !== 'Disqualified'
  );
  const activeProjects = projects.filter((p) => p.status !== 'Completed');
  const openDeals = deals.filter((d) => d.stage !== 'Closed Won');
  const wonDeals = deals.filter((d) => d.stage === 'Closed Won');
  const pendingTasks = tasks.filter((t) => t.status !== 'Done');

  const contractedRevenue = customers.reduce((sum, c) => sum + c.annualValue, 0);
  const wonDealRevenue = wonDeals.reduce((sum, d) => sum + d.value, 0);
  const totalRevenue = contractedRevenue + wonDealRevenue;
  const openPipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedPipeline = openDeals.reduce(
    (sum, d) => sum + Math.round((d.value * d.probability) / 100),
    0
  );

  // Lead conversion funnel from real records
  const totalLeads = leads.length;
  const newLeadsCount = leads.filter((l) => l.status === 'New').length;
  const contactedLeadsCount = leads.filter((l) => l.status === 'Contacted').length;
  const qualifiedLeadsCount = leads.filter(
    (l) => l.status === 'Qualified' || l.status === 'Proposal'
  ).length;
  const convertedLeadsCount = leads.filter((l) => l.status === 'Converted').length;
  const conversionRate =
    totalLeads > 0 ? Math.round((convertedLeadsCount / totalLeads) * 100) : 0;

  // Customer statistics from real customers & communications
  const activeCustomersCount = customers.filter((c) => c.status === 'Active').length;
  const onboardingCustomersCount = customers.filter((c) => c.status === 'Onboarding').length;
  const activeSharePct =
    customers.length > 0 ? Math.round((activeCustomersCount / customers.length) * 100) : 0;

  const avgProjectProgress =
    projects.length > 0
      ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length)
      : 0;

  const revenueBars = [
    {
      id: 'contracts',
      label: 'Contracted',
      value: contractedRevenue,
      color: '#415A77',
      formattedValue: formatCurrency(contractedRevenue, 'INR', true),
    },
    {
      id: 'open-pipeline',
      label: 'Open Pipeline',
      value: openPipelineValue,
      color: '#778D7A',
      formattedValue: formatCurrency(openPipelineValue, 'INR', true),
    },
    {
      id: 'weighted',
      label: 'Weighted',
      value: weightedPipeline,
      color: '#1B263B',
      formattedValue: formatCurrency(weightedPipeline, 'INR', true),
    },
    {
      id: 'won',
      label: 'Closed Won',
      value: wonDealRevenue,
      color: '#D4C4A8',
      formattedValue: formatCurrency(wonDealRevenue, 'INR', true),
    },
  ];

  const funnelItems = [
    {
      id: 'new',
      label: 'New Enquiries',
      value: newLeadsCount,
      formattedValue: `${newLeadsCount}`,
      percent: totalLeads > 0 ? Math.round((newLeadsCount / totalLeads) * 100) : 0,
      color: '#D4C4A8',
    },
    {
      id: 'contacted',
      label: 'Contacted',
      value: contactedLeadsCount,
      formattedValue: `${contactedLeadsCount}`,
      percent: totalLeads > 0 ? Math.round((contactedLeadsCount / totalLeads) * 100) : 0,
      color: '#415A77',
    },
    {
      id: 'qualified',
      label: 'Qualified & Proposal',
      value: qualifiedLeadsCount,
      formattedValue: `${qualifiedLeadsCount}`,
      percent: totalLeads > 0 ? Math.round((qualifiedLeadsCount / totalLeads) * 100) : 0,
      color: '#1B263B',
    },
    {
      id: 'converted',
      label: 'Converted to Customer',
      value: convertedLeadsCount,
      formattedValue: `${convertedLeadsCount}`,
      percent: conversionRate,
      color: '#778D7A',
    },
  ];

  const hasAnyRevenue = totalRevenue > 0 || openPipelineValue > 0;

  return (
    <div className="space-y-6">
      {/* Header + Quick-Action Buttons */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Dashboard</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Startup overview across revenue, lead conversions, customer activity, and project delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('customers')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#415A77] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Customer
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('leads')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#778D7A] px-3.5 py-2 text-xs font-semibold text-[#0D1B2A] shadow-xs transition-all hover:opacity-90 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Lead
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('pipeline')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B263B] px-3.5 py-2 text-xs font-semibold text-[#F4F1DE] shadow-xs transition-all hover:bg-[#0D1B2A] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Deal
          </button>
          {permissions.canManageIndustries && (
            <button
              type="button"
              onClick={() => setActiveSection('manage-industries')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4C4A8] bg-[#D4C4A8]/55 px-3.5 py-2 text-xs font-semibold text-[#0D1B2A] transition-all hover:bg-[#D4C4A8] active:scale-[0.98]"
            >
              <Layers className="h-3.5 w-3.5 text-[#1B263B]" aria-hidden="true" />
              Manage Industries ({Object.keys(industries).length})
            </button>
          )}
        </div>
      </div>

      {/* Empty Workspace Onboarding Banner (only shown when DB has zero records) */}
      {customers.length === 0 && leads.length === 0 && deals.length === 0 && projects.length === 0 && (
        <section className="crm-beige-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-[#0D1B2A]">Your local IndexedDB CRM workspace is ready</h2>
            <p className="mt-0.5 text-xs text-[#1B263B]">
              {permissions.isAdmin
                ? 'Start adding customers, leads, or deals above, or restore starter INR sample records.'
                : 'Start adding assigned customers, leads, or deals using the quick actions above.'}
            </p>
          </div>
          {permissions.isAdmin && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void resetDemoData()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0D1B2A] px-3.5 py-2 text-xs font-semibold text-[#F4F1DE] hover:bg-[#1B263B] disabled:opacity-60"
            >
              Load Starter Sample Data
            </button>
          )}
        </section>
      )}

      {/* 4 Colourful Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-stagger" style={{ animationDelay: '0ms' }}>
          <KpiCard
            label="Total Customers"
            value={String(customers.length)}
            numericValue={customers.length}
            formatAnimated={(n) => String(n)}
            subtitle={
              customers.length === 0
                ? 'No customer records yet'
                : `${activeCustomersCount} active · ${onboardingCustomersCount} onboarding`
            }
            icon={Building2}
            accent="blue"
            onClick={() => setActiveSection('customers')}
          />
        </div>
        <div className="card-stagger" style={{ animationDelay: '50ms' }}>
          <KpiCard
            label="Active Leads"
            value={String(activeLeads.length)}
            numericValue={activeLeads.length}
            formatAnimated={(n) => String(n)}
            subtitle={
              activeLeads.length === 0
                ? 'No active leads'
                : `${qualifiedLeadsCount} qualified or in proposal`
            }
            icon={UserPlus}
            accent="sage"
            onClick={() => setActiveSection('leads')}
          />
        </div>
        <div className="card-stagger" style={{ animationDelay: '100ms' }}>
          <KpiCard
            label="Active Projects"
            value={String(activeProjects.length)}
            numericValue={activeProjects.length}
            formatAnimated={(n) => String(n)}
            subtitle={
              activeProjects.length === 0
                ? 'No active projects'
                : `Avg. completion: ${avgProjectProgress}%`
            }
            icon={FolderKanban}
            accent="beige"
            onClick={() => setActiveSection('projects')}
          />
        </div>
        <div className="card-stagger" style={{ animationDelay: '150ms' }}>
          <KpiCard
            label="Total Revenue"
            value={formatCurrency(totalRevenue, 'INR', true)}
            numericValue={totalRevenue}
            formatAnimated={(n) => formatCurrency(n, 'INR', true)}
            subtitle={
              totalRevenue === 0
                ? 'No revenue recorded yet'
                : `${formatCurrency(totalRevenue, 'INR')} total value`
            }
            icon={IndianRupee}
            accent="navy"
            onClick={permissions.canViewAnalytics ? () => setActiveSection('analytics') : undefined}
          />
        </div>
      </div>

      {/* Revenue & Sales Charts + Lead Conversion Visualisation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="crm-card card-stagger rounded-2xl p-6 lg:col-span-7"
          style={{ animationDelay: '180ms' }}
        >
          <div className="mb-3 flex flex-col justify-between gap-2 border-b border-[#D4C4A8] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-[#0D1B2A]">Revenue &amp; Sales Overview</h2>
              <p className="mt-0.5 text-xs text-[#415A77]">
                Contracted revenue, open pipeline, weighted forecast, and closed-won deals in INR
              </p>
            </div>
            {permissions.canViewAnalytics && (
              <button
                type="button"
                onClick={() => setActiveSection('analytics')}
                className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[#415A77] hover:text-[#0D1B2A] hover:underline sm:self-auto"
              >
                Full Reports <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>

          {hasAnyRevenue ? (
            <VerticalBarChart bars={revenueBars} />
          ) : (
            <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-10 text-center">
              <p className="text-sm font-semibold text-[#0D1B2A]">No revenue records yet</p>
              <p className="mt-1 text-xs text-[#415A77]">
                Add a customer or deal to visualize sales and revenue performance.
              </p>
            </div>
          )}
        </section>

        <section
          className="crm-card card-stagger rounded-2xl p-6 lg:col-span-5"
          style={{ animationDelay: '220ms' }}
        >
          <div className="mb-5 flex items-center justify-between border-b border-[#D4C4A8] pb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0D1B2A]">Lead Conversion Funnel</h2>
              <p className="mt-0.5 text-xs text-[#415A77]">
                Stage progression across {totalLeads} {totalLeads === 1 ? 'lead' : 'leads'}
              </p>
            </div>
            <span className="rounded-full bg-[#778D7A]/25 px-2.5 py-1 text-xs font-bold text-[#0D1B2A] tabular-nums">
              {conversionRate}% converted
            </span>
          </div>

          {totalLeads === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-10 text-center">
              <p className="text-sm font-semibold text-[#0D1B2A]">No leads yet</p>
              <p className="mt-1 text-xs text-[#415A77]">Add leads to track funnel conversion.</p>
            </div>
          ) : (
            <HorizontalBarBreakdown items={funnelItems} />
          )}
        </section>
      </div>

      {/* Customer Statistics + Project Progress Indicators */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="crm-card card-stagger rounded-2xl p-6 lg:col-span-5"
          style={{ animationDelay: '250ms' }}
        >
          <div className="mb-4 flex items-center justify-between border-b border-[#D4C4A8] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0D1B2A]">Customer Statistics</h2>
              <p className="mt-0.5 text-xs text-[#415A77]">Account status &amp; engagement channels</p>
            </div>
            <Activity className="h-4 w-4 text-[#415A77]" aria-hidden="true" />
          </div>

          <div className="flex flex-col items-center gap-5 sm:flex-row">
            {/* SVG Circular Ring for Active Customer Share */}
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#EDE6D3"
                  strokeWidth="8"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#415A77"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round((activeSharePct / 100) * 201)} 201`}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-lg font-bold text-[#0D1B2A] tabular-nums">{activeSharePct}%</div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#415A77]">
                  Active
                </div>
              </div>
            </div>

            <div className="grid w-full flex-1 grid-cols-2 gap-2.5 text-xs">
              {(['Email', 'Call', 'Meeting', 'Note'] as const).map((channel, i) => {
                const count = communications.filter((c) => c.channel === channel).length;
                const colors = ['#415A77', '#778D7A', '#1B263B', '#D4C4A8'];
                return (
                  <div
                    key={channel}
                    className="rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/55 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-1.5 font-medium text-[#1B263B]">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: colors[i] }}
                      />
                      <span>{channel}s</span>
                    </div>
                    <div className="mt-1 text-base font-bold text-[#0D1B2A] tabular-nums">
                      {count}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section
          className="crm-card card-stagger rounded-2xl p-6 lg:col-span-7"
          style={{ animationDelay: '280ms' }}
        >
          <div className="mb-4 flex items-center justify-between border-b border-[#D4C4A8] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0D1B2A]">Project Progress Indicators</h2>
              <p className="mt-0.5 text-xs text-[#415A77]">Delivery milestones across accounts</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('projects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#415A77] hover:text-[#0D1B2A] hover:underline"
            >
              All Projects <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#0D1B2A]">No projects yet</p>
              <p className="mt-1 text-xs text-[#415A77]">Create a project to track milestones.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {projects.slice(0, 4).map((proj, idx) => {
                const barColor = idx % 2 === 0 ? '#415A77' : '#778D7A';
                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/45 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#0D1B2A]">{proj.name}</span>
                      <span className="shrink-0 text-xs font-bold text-[#415A77] tabular-nums">
                        {proj.progress}%
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#415A77]">
                      {proj.customerName}
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#D4C4A8]/65">
                      <div
                        className="h-full rounded-full transition-all duration-700 motion-reduce:transition-none"
                        style={{ width: `${proj.progress}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#1B263B]">
                      <StatusBadge label={proj.status} />
                      <span>Due {formatDate(proj.dueDate)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activities & Pending Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="crm-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#D4C4A8] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0D1B2A]">Recent Activities</h2>
              <p className="mt-0.5 text-xs text-[#415A77]">Latest logged calls, emails, and meetings</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('communication')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#415A77] hover:text-[#0D1B2A] hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {communications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#0D1B2A]">No recent activities</p>
              <p className="mt-1 text-xs text-[#415A77]">
                Log a customer call, email, or meeting in Communication.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#D4C4A8]/70">
              {communications.slice(0, 5).map((c) => (
                <li key={c.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#415A77]">
                      {c.channel} · <span className="text-[#0D1B2A]">{c.customerName}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-[#415A77] tabular-nums">
                      {c.timestamp}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#0D1B2A]">{c.subject}</div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#1B263B]">{c.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="crm-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#D4C4A8] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0D1B2A]">Pending Tasks</h2>
              <p className="mt-0.5 text-xs text-[#415A77]">Open action items across projects</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('tasks')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#415A77] hover:text-[#0D1B2A] hover:underline"
            >
              All tasks <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#0D1B2A]">No pending tasks</p>
              <p className="mt-1 text-xs text-[#415A77]">
                All tasks are complete or none have been added yet.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#D4C4A8]/70">
              {pendingTasks.slice(0, 5).map((task) => (
                <li
                  key={task.id}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskStatus(task.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#415A77]"
                  >
                    {task.status === 'Done' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#778D7A]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#415A77] transition-colors hover:text-[#0D1B2A]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#0D1B2A]">{task.title}</div>
                      <div className="mt-0.5 text-xs text-[#415A77]">
                        {industries[task.industry]?.shortName ?? task.industry} · {task.relatedProject} · Due{' '}
                        {formatDate(task.dueDate)}
                      </div>
                    </div>
                  </button>
                  <StatusBadge label={task.priority} showDot={false} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
