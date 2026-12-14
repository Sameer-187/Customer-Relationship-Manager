import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Database,
  GitBranch,
  Plus,
  RefreshCw,
  Sliders,
  Zap,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_LIST } from '../../data/industries';
import { IndustryId, IndustryModuleItem } from '../../types/crm';
import { IndustryIcon } from '../ui/IndustryBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { formatCurrency } from '../../utils/format';
import { ModalDialog } from '../ui/ModalDialog';

export const IndustryWorkspacesView: React.FC = () => {
  const {
    industries,
    focusedIndustry,
    setFocusedIndustry,
    setWorkspaceScope,
    setActiveSection,
    customers,
    leads,
    deals,
    projects,
    toggleIndustryWorkflow,
    addIndustryModuleItem,
    cycleModuleItemStatus,
  } = useCrmStore();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newAccount, setNewAccount] = useState('');
  const [newMetric, setNewMetric] = useState('');
  const [newSecondary, setNewSecondary] = useState('');
  const [newStatus, setNewStatus] = useState<IndustryModuleItem['status']>('Operational');

  const config = industries[focusedIndustry];
  const industryCustomers = customers.filter((c) => c.industry === focusedIndustry);
  const industryLeads = leads.filter(
    (l) => l.industry === focusedIndustry && l.status !== 'Converted' && l.status !== 'Disqualified'
  );
  const industryDeals = deals.filter((d) => d.industry === focusedIndustry);
  const industryOpenDeals = industryDeals.filter((d) => d.stage !== 'Closed Won');
  const industryProjects = projects.filter((p) => p.industry === focusedIndustry);
  const totalIndustryRevenue = industryCustomers.reduce((sum, c) => sum + c.annualValue, 0);
  const totalIndustryPipeline = industryOpenDeals.reduce((sum, d) => sum + d.value, 0);

  const handleSelectIndustry = (id: IndustryId) => {
    setFocusedIndustry(id);
    setWorkspaceScope(id);
  };

  const handleCreateModuleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newAccount.trim()) return;
    addIndustryModuleItem(focusedIndustry, {
      name: newName.trim(),
      code: newCode.trim() || `REC-${Math.floor(100 + Math.random() * 899)}`,
      customerName: newAccount.trim(),
      primaryMetricLabel: config.moduleColumns[2],
      primaryMetricValue: newMetric.trim() || 'Active',
      secondaryMetricLabel: config.moduleColumns[3],
      secondaryMetricValue: newSecondary.trim() || 'Verified',
      status: newStatus,
    });
    setNewName('');
    setNewCode('');
    setNewAccount('');
    setNewMetric('');
    setNewSecondary('');
    setAddModalOpen(false);
  };

  const industryMetrics = [
    { label: 'Customers', value: String(industryCustomers.length) },
    { label: 'Active Leads', value: String(industryLeads.length) },
    { label: 'Active Projects', value: String(industryProjects.length) },
    { label: 'Total Revenue (INR)', value: formatCurrency(totalIndustryRevenue, 'INR', true) },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            Industry Workspaces
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Switch between all 7 industry workspaces with tailored modules, custom fields, and pipeline stages.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setWorkspaceScope(focusedIndustry);
              setActiveSection('pipeline');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Open Sector Pipeline
            <ArrowUpRight className="h-3.5 w-3.5 text-[#64748B]" />
          </button>
          <button
            type="button"
            onClick={() => {
              setWorkspaceScope(focusedIndustry);
              setActiveSection('customers');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
          >
            View {config.shortName} Customers ({industryCustomers.length})
          </button>
        </div>
      </div>

      {/* 7-Industry Tab Strip */}
      <div
        role="tablist"
        aria-label="Industry workspaces"
        className="flex flex-wrap gap-2"
      >
        {INDUSTRY_LIST.map((ind) => {
          const active = ind.id === focusedIndustry;
          const count = customers.filter((c) => c.industry === ind.id).length;
          return (
            <button
              key={ind.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => handleSelectIndustry(ind.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'border-[#172554] bg-[#172554] text-white shadow-2xs'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              <IndustryIcon industry={ind.id} className="h-3.5 w-3.5" />
              <span>{ind.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Industry Header Banner */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: config.accentHex }}
            >
              <IndustryIcon industry={config.id} className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-[#0F172A]">{config.name} Workspace</h2>
                <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-[#172554] tabular-nums">
                  Pipeline: {formatCurrency(totalIndustryPipeline, 'INR')}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#64748B]">{config.description}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Computed Industry Metrics (No fabricated stats) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {industryMetrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
              {m.label}
            </div>
            <div className="mt-2 text-2xl font-semibold text-[#0F172A] tabular-nums">{m.value}</div>
          </div>
        ))}
      </div>

      {/* Specialized Industry Module + Workflows Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Specialized Operational Module */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#2563EB]" />
                <h3 className="text-sm font-semibold text-[#0F172A]">{config.moduleTitle}</h3>
              </div>
              <p className="mt-0.5 text-xs text-[#64748B]">{config.moduleSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewAccount(industryCustomers[0]?.name ?? '');
                setAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Entry
            </button>
          </div>

          {config.moduleItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-10 text-center">
              <p className="text-sm font-medium text-[#0F172A]">
                No {config.shortName} operational records yet.
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add your first entry to track {config.moduleTitle.toLowerCase()} for this industry.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNewAccount(industryCustomers[0]?.name ?? '');
                  setAddModalOpen(true);
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add First Entry
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="border-b border-[#E2E8F0] px-3.5 py-2.5">{config.moduleColumns[0]}</th>
                    <th className="border-b border-[#E2E8F0] px-3.5 py-2.5">{config.moduleColumns[1]}</th>
                    <th className="border-b border-[#E2E8F0] px-3.5 py-2.5">{config.moduleColumns[2]}</th>
                    <th className="border-b border-[#E2E8F0] px-3.5 py-2.5">{config.moduleColumns[3]}</th>
                    <th className="border-b border-[#E2E8F0] px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {config.moduleItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3.5 py-3">
                        <div className="font-medium text-[#0F172A]">{item.name}</div>
                        <div className="text-[11px] text-[#64748B] tabular-nums">{item.code}</div>
                      </td>
                      <td className="px-3.5 py-3 text-[#0F172A]">{item.customerName}</td>
                      <td className="px-3.5 py-3">
                        <div className="font-medium text-[#0F172A] tabular-nums">{item.primaryMetricValue}</div>
                      </td>
                      <td className="px-3.5 py-3 text-[#0F172A]">{item.secondaryMetricValue}</td>
                      <td className="px-3.5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => cycleModuleItemStatus(focusedIndustry, item.id)}
                          title="Click to cycle status"
                          className="inline-flex items-center gap-1 rounded-full focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                        >
                          <StatusBadge label={item.status} />
                          <RefreshCw className="h-3 w-3 text-[#94A3B8]" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Industry Workflows & Custom Data Schema */}
        <div className="space-y-6 xl:col-span-5">
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#2563EB]" />
                <h3 className="text-sm font-semibold text-[#0F172A]">Industry Workflows</h3>
              </div>
              <span className="text-xs text-[#64748B]">
                {config.workflows.filter((w) => w.enabled).length}/{config.workflows.length} active
              </span>
            </div>
            <div className="space-y-3">
              {config.workflows.map((wf) => (
                <div
                  key={wf.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A]">{wf.name}</div>
                    <div className="mt-1 text-[11px] text-[#64748B]">
                      <span className="font-medium text-[#0F172A]">Trigger:</span> {wf.trigger}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      <span className="font-medium text-[#0F172A]">Action:</span> {wf.action}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={wf.enabled}
                    aria-label={`Toggle ${wf.name}`}
                    onClick={() => toggleIndustryWorkflow(focusedIndustry, wf.id)}
                    className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      wf.enabled ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        wf.enabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="mb-3 flex items-center gap-2">
              <Database className="h-4 w-4 text-[#172554]" />
              <h3 className="text-sm font-semibold text-[#0F172A]">Industry-Specific Data Fields</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {config.customFields.map((f) => (
                <div key={f.key} className="rounded-lg border border-[#E2E8F0] px-3 py-2">
                  <div className="text-xs font-medium text-[#0F172A]">{f.label}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <Sliders className="h-3 w-3" />
                    <span className="capitalize">{f.type}</span>
                    {f.unit && <span>({f.unit})</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Industry Pipeline Stages Strip */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-semibold text-[#0F172A]">
              {config.name} Pipeline Stages
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setWorkspaceScope(focusedIndustry);
              setActiveSection('pipeline');
            }}
            className="text-xs font-medium text-[#2563EB] hover:underline"
          >
            Manage deals in pipeline →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {config.pipelineStages.map((stage, idx) => {
            const stageDeals = industryDeals.filter((d) => d.stage === stage);
            const stageVal = stageDeals.reduce((s, d) => s + d.value, 0);
            return (
              <div key={stage} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                  <span>STAGE {idx + 1}</span>
                  <span className="tabular-nums">
                    {stageDeals.length} {stageDeals.length === 1 ? 'deal' : 'deals'}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#0F172A]">{stage}</div>
                <div className="mt-2 text-sm font-semibold text-[#172554] tabular-nums">
                  {formatCurrency(stageVal, 'INR')}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Industry Operational Entry Modal */}
      <ModalDialog
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`Add ${config.shortName} Record`}
        subtitle={config.moduleTitle}
      >
        <form onSubmit={handleCreateModuleRecord} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">
                {config.moduleColumns[0]} *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Pune Plant Unit 1"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Reference Code</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g., SITE-101"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Customer *</label>
              <input
                type="text"
                required
                value={newAccount}
                onChange={(e) => setNewAccount(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as IndustryModuleItem['status'])}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              >
                <option value="Operational">Operational</option>
                <option value="Review">Review</option>
                <option value="Alert">Alert</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">
                {config.moduleColumns[2]}
              </label>
              <input
                type="text"
                value={newMetric}
                onChange={(e) => setNewMetric(e.target.value)}
                placeholder="e.g., 500 kWp / 40 users"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">
                {config.moduleColumns[3]}
              </label>
              <input
                type="text"
                value={newSecondary}
                onChange={(e) => setNewSecondary(e.target.value)}
                placeholder="e.g., Approved / Completed"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#172554] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A]"
            >
              Save Entry
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
