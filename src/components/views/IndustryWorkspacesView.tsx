import React, { useRef, useState } from 'react';
import { ArrowUpRight, Plus, Settings2 } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryId, IndustryModuleItem } from '../../types/crm';
import { RenderIndustryIcon } from '../ui/IndustryBadge';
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
    tasks,
    permissions,
    toggleIndustryWorkflow,
    addIndustryModuleItem,
    cycleModuleItemStatus,
  } = useCrmStore();

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const industryList = Object.values(industries);
  const safeFocusedId = industries[focusedIndustry] ? focusedIndustry : industryList[0]?.id;
  const config = safeFocusedId ? industries[safeFocusedId] : undefined;

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newAccount, setNewAccount] = useState('');
  const [newMetric, setNewMetric] = useState('');
  const [newSecondary, setNewSecondary] = useState('');
  const [newStatus, setNewStatus] = useState<IndustryModuleItem['status']>('Operational');

  if (!config) {
    return (
      <div className="crm-card rounded-2xl p-10 text-center">
        <h1 className="text-lg font-bold text-[#0D1B2A]">No Industries Configured</h1>
        <p className="mt-1 text-sm text-[#415A77]">
          Add an industry to create your first dedicated workspace.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('manage-industries')}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Manage Industries
        </button>
      </div>
    );
  }

  const industryCustomers = customers.filter((c) => c.industry === config.id);
  const industryLeads = leads.filter(
    (l) => l.industry === config.id && l.status !== 'Converted' && l.status !== 'Disqualified'
  );
  const industryOpenDeals = deals.filter(
    (d) => d.industry === config.id && d.stage !== 'Closed Won'
  );
  const industryProjects = projects.filter((p) => p.industry === config.id);
  const industryOpenTasks = tasks.filter(
    (t) => t.industry === config.id && t.status !== 'Done'
  );
  const totalIndustryRevenue = industryCustomers.reduce((sum, c) => sum + c.annualValue, 0);

  const handleSelectIndustry = (id: IndustryId) => {
    setFocusedIndustry(id);
    setWorkspaceScope(id);
    tabRefs.current[id]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }
    e.preventDefault();
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % industryList.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + industryList.length) % industryList.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = industryList.length - 1;
    const target = industryList[nextIdx];
    if (target) {
      handleSelectIndustry(target.id);
      tabRefs.current[target.id]?.focus();
    }
  };

  const handleCreateModuleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newAccount.trim()) return;
    await addIndustryModuleItem(config.id, {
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

  const activeTabId = `industry-tab-${config.id}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Industry Workspaces</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Switch between industry workspaces with isolated customers, leads, projects, tasks, and
            sector records.
          </p>
        </div>

        {permissions.canManageIndustries && (
          <button
            type="button"
            onClick={() => setActiveSection('manage-industries')}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] px-3.5 py-2 text-xs font-semibold text-[#0D1B2A] transition-all hover:border-[#415A77] sm:self-auto"
          >
            <Settings2 className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
            Manage Industries
          </button>
        )}
      </div>

      {/* Single-Row Dynamic Industry Tabs */}
      <div className="border-b border-[#D4C4A8]">
        <div role="tablist" aria-label="Industry workspaces" className="industry-tablist">
          {industryList.map((ind, idx) => {
            const active = ind.id === config.id;
            return (
              <button
                key={ind.id}
                id={`industry-tab-${ind.id}`}
                ref={(el) => {
                  tabRefs.current[ind.id] = el;
                }}
                role="tab"
                type="button"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => handleSelectIndustry(ind.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`industry-tab inline-flex items-center gap-2 px-4 py-3 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#415A77] ${
                  active ? 'font-bold text-[#0D1B2A]' : 'font-medium text-[#415A77] hover:text-[#0D1B2A]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full border border-[#0D1B2A]/20"
                  style={{ backgroundColor: ind.accentHex }}
                />
                <span>{ind.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Industry Workspace Panel */}
      <div role="tabpanel" aria-labelledby={activeTabId} className="space-y-6">
        <section className="crm-dark-card relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl p-6 md:flex-row md:items-center">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1"
            style={{ backgroundColor: config.accentHex }}
          />
          <div className="flex items-start gap-3.5">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-xs ${
                config.accentHex === '#D4C4A8' ? 'text-[#0D1B2A]' : 'text-[#F4F1DE]'
              }`}
              style={{
                backgroundColor:
                  config.accentHex === '#0D1B2A' ? '#415A77' : config.accentHex,
              }}
            >
              <RenderIndustryIcon icon={config.icon} className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">{config.name}</h2>
              <p className="mt-1 text-sm text-[#F4F1DE]/80">{config.description}</p>
              <p className="mt-2.5 text-xs font-semibold text-[#D4C4A8] tabular-nums">
                {industryCustomers.length} {industryCustomers.length === 1 ? 'customer' : 'customers'}
                {' · '}
                {industryLeads.length} active {industryLeads.length === 1 ? 'lead' : 'leads'}
                {' · '}
                {industryProjects.length} {industryProjects.length === 1 ? 'project' : 'projects'}
                {' · '}
                {industryOpenTasks.length} open {industryOpenTasks.length === 1 ? 'task' : 'tasks'}
                {' · '}
                {formatCurrency(totalIndustryRevenue, 'INR')} revenue
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setWorkspaceScope(config.id);
                setActiveSection('pipeline');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#415A77] bg-[#1B263B] px-3.5 py-2 text-xs font-semibold text-[#F4F1DE] hover:border-[#D4C4A8]"
            >
              Pipeline ({industryOpenDeals.length})
              <ArrowUpRight className="h-3.5 w-3.5 text-[#D4C4A8]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkspaceScope(config.id);
                setActiveSection('tasks');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#415A77] bg-[#1B263B] px-3.5 py-2 text-xs font-semibold text-[#F4F1DE] hover:border-[#D4C4A8]"
            >
              Tasks ({industryOpenTasks.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkspaceScope(config.id);
                setActiveSection('customers');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4C4A8] px-3.5 py-2 text-xs font-bold text-[#0D1B2A] hover:bg-[#F4F1DE]"
            >
              View Customers
            </button>
          </div>
        </section>

        {/* Specialized Industry Module */}
        <section className="crm-panel rounded-2xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0D1B2A]">{config.moduleTitle}</h3>
              <p className="mt-0.5 text-xs text-[#415A77]">{config.moduleSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewAccount(industryCustomers[0]?.name ?? '');
                setAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#778D7A] px-3 py-1.5 text-xs font-semibold text-[#0D1B2A] hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Entry
            </button>
          </div>

          {config.moduleItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-10 text-center">
              <p className="text-sm font-semibold text-[#0D1B2A]">
                No {config.shortName} operational records yet
              </p>
              <p className="mt-1 text-xs text-[#415A77]">
                Add an entry to track {config.moduleTitle.toLowerCase()} for this industry.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#D4C4A8]">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-[#EDE6D3] text-[11px] font-semibold uppercase tracking-wider text-[#1B263B]">
                  <tr>
                    <th className="border-b border-[#D4C4A8] px-4 py-2.5">{config.moduleColumns[0]}</th>
                    <th className="border-b border-[#D4C4A8] px-4 py-2.5">{config.moduleColumns[1]}</th>
                    <th className="border-b border-[#D4C4A8] px-4 py-2.5">{config.moduleColumns[2]}</th>
                    <th className="border-b border-[#D4C4A8] px-4 py-2.5">{config.moduleColumns[3]}</th>
                    <th className="border-b border-[#D4C4A8] px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4C4A8]/70">
                  {config.moduleItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#D4C4A8]/25">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0D1B2A]">{item.name}</div>
                        <div className="text-[11px] text-[#415A77] tabular-nums">{item.code}</div>
                      </td>
                      <td className="px-4 py-3 text-[#1B263B]">{item.customerName}</td>
                      <td className="px-4 py-3 font-semibold text-[#415A77] tabular-nums">
                        {item.primaryMetricValue}
                      </td>
                      <td className="px-4 py-3 text-[#1B263B]">{item.secondaryMetricValue}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => cycleModuleItemStatus(config.id, item.id)}
                          title="Click to update status"
                          className="inline-flex items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#415A77]"
                        >
                          <StatusBadge label={item.status} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Accounts & Automation Rules */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="crm-panel rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#D4C4A8] pb-3">
              <h3 className="text-sm font-bold text-[#0D1B2A]">Industry Customers</h3>
              <button
                type="button"
                onClick={() => {
                  setWorkspaceScope(config.id);
                  setActiveSection('customers');
                }}
                className="text-xs font-semibold text-[#415A77] hover:text-[#0D1B2A] hover:underline"
              >
                Manage all
              </button>
            </div>
            {industryCustomers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D4C4A8] bg-[#EDE6D3]/45 px-4 py-6 text-center">
                <p className="text-xs text-[#415A77]">
                  No customers assigned to {config.shortName} yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceScope(config.id);
                    setActiveSection('customers');
                  }}
                  className="mt-2.5 text-xs font-semibold text-[#415A77] hover:underline"
                >
                  Add a {config.shortName} customer →
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#D4C4A8]/70">
                {industryCustomers.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#0D1B2A]">{c.name}</div>
                      <div className="text-xs text-[#415A77]">
                        {c.primaryContact} · {c.location}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#0D1B2A] tabular-nums">
                      {formatCurrency(c.annualValue, 'INR')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="crm-panel rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#D4C4A8] pb-3">
              <h3 className="text-sm font-bold text-[#0D1B2A]">Workflow Automation</h3>
              <span className="text-xs font-medium text-[#415A77]">
                {config.workflows.filter((w) => w.enabled).length} of {config.workflows.length} active
              </span>
            </div>
            <div className="space-y-3">
              {config.workflows.map((wf) => (
                <div
                  key={wf.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/45 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0D1B2A]">{wf.name}</div>
                    <div className="mt-1 text-[11px] text-[#1B263B]">
                      When: {wf.trigger} → {wf.action}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={wf.enabled}
                    aria-label={`Toggle ${wf.name}`}
                    onClick={() => toggleIndustryWorkflow(config.id, wf.id)}
                    className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      wf.enabled ? 'bg-[#415A77]' : 'bg-[#D4C4A8]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        wf.enabled ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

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
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                {config.moduleColumns[0]} *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Pune Plant Unit 1"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Reference Code</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g., SITE-101"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Customer *</label>
              <input
                type="text"
                required
                value={newAccount}
                onChange={(e) => setNewAccount(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as IndustryModuleItem['status'])}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              >
                <option value="Operational">Operational</option>
                <option value="Review">Review</option>
                <option value="Alert">Alert</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                {config.moduleColumns[2]}
              </label>
              <input
                type="text"
                value={newMetric}
                onChange={(e) => setNewMetric(e.target.value)}
                placeholder="e.g., 500 kWp / 40 users"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                {config.moduleColumns[3]}
              </label>
              <input
                type="text"
                value={newSecondary}
                onChange={(e) => setNewSecondary(e.target.value)}
                placeholder="e.g., Approved / Completed"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              Save Entry
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
