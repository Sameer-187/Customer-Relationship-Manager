import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Search } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryId, ProjectStatus, WorkspaceScope } from '../../types/crm';
import { formatCurrency, formatDate } from '../../utils/format';
import { IndustryBadge } from '../ui/IndustryBadge';
import { ModalDialog } from '../ui/ModalDialog';

export const ProjectsView: React.FC = () => {
  const {
    projects,
    customers,
    industries,
    workspaceScope,
    setWorkspaceScope,
    addProject,
    updateProject,
    permissions,
    teamMembers,
    activeEmployeeId,
    userProfile,
  } = useCrmStore();

  const industryList = Object.values(industries);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [formName, setFormName] = useState('');
  const [formCustomerId, setFormCustomerId] = useState(customers[0]?.id ?? '');
  const [formBudget, setFormBudget] = useState('250000');
  const [formStartDate, setFormStartDate] = useState('2026-12-15');
  const [formDueDate, setFormDueDate] = useState('2027-02-15');
  const [formEngineer, setFormEngineer] = useState('Karan Verma');
  const [formAssignedTo, setFormAssignedTo] = useState(activeEmployeeId || userProfile.id || '');
  const [formSummary, setFormSummary] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (workspaceScope !== 'all' && p.industry !== workspaceScope) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        p.deliverableSummary.toLowerCase().includes(q)
      );
    });
  }, [projects, workspaceScope, statusFilter, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const customer = customers.find((c) => c.id === formCustomerId) ?? customers[0];
    const assignedMember = teamMembers.find((m) => m.id === formAssignedTo);
    const industry: IndustryId =
      customer?.industry ??
      (workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope);
    await addProject({
      assignedTo: (permissions.canReassignRecords && formAssignedTo) ? formAssignedTo : (activeEmployeeId || null),
      name: formName.trim(),
      customerId: customer?.id ?? 'cust-custom',
      customerName: customer?.name ?? 'Customer',
      industry,
      status: 'Planning',
      health: 'On Track',
      progress: 0,
      budget: Number(formBudget) || 0,
      startDate: formStartDate,
      dueDate: formDueDate,
      leadEngineer: assignedMember?.name ?? (formEngineer.trim() || 'Project Team'),
      deliverableSummary: formSummary.trim() || 'Implementation milestones.',
    });
    setFormName('');
    setFormSummary('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Projects</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Track customer implementations, timelines, budgets in INR, and completion progress.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Project
        </button>
      </div>

      <div className="crm-panel flex flex-wrap items-center gap-3 rounded-2xl p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#415A77]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or customer..."
            className="h-9 w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] pr-3 pl-9 text-xs text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none sm:text-sm"
          />
        </div>
        <select
          aria-label="Filter projects by industry"
          value={workspaceScope}
          onChange={(e) => setWorkspaceScope(e.target.value as WorkspaceScope)}
          className="h-9 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-xs font-semibold text-[#0D1B2A]"
        >
          <option value="all">All Industries</option>
          {industryList.map((ind) => (
            <option key={ind.id} value={ind.id}>
              {ind.shortName}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter projects by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-xs font-semibold text-[#0D1B2A]"
        >
          <option value="all">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
        </select>
        <span className="rounded-full bg-[#D4C4A8]/65 px-2.5 py-1 text-xs font-bold text-[#0D1B2A] tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="crm-panel rounded-2xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#0D1B2A]">No projects found</p>
          <p className="mt-1 text-xs text-[#415A77]">
            Create a project or adjust active filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((proj) => (
            <article
              key={proj.id}
              className="crm-card crm-card-hover flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <IndustryBadge industry={proj.industry} compact />
                  <select
                    aria-label={`Project status for ${proj.name}`}
                    value={proj.status}
                    onChange={(e) => {
                      const status = e.target.value as ProjectStatus;
                      updateProject(proj.id, {
                        status,
                        progress: status === 'Completed' ? 100 : proj.progress,
                      });
                    }}
                    className="rounded-lg border border-[#D4C4A8] bg-[#F4F1DE] px-2.5 py-1 text-xs font-semibold text-[#0D1B2A]"
                  >
                    <option value="Planning">Planning</option>
                    <option value="In Progress">In Progress</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <h2 className="mt-3 text-base font-bold text-[#0D1B2A]">{proj.name}</h2>
                <div className="mt-0.5 text-xs font-semibold text-[#415A77]">{proj.customerName}</div>
                <p className="mt-2 text-xs leading-relaxed text-[#1B263B]">
                  {proj.deliverableSummary}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#D4C4A8] pt-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1B263B]">Progress</span>
                    <span className="font-bold text-[#0D1B2A] tabular-nums">{proj.progress}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label={`Adjust progress for ${proj.name}`}
                    min={0}
                    max={100}
                    step={5}
                    value={proj.progress}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateProject(proj.id, {
                        progress: val,
                        status: val === 100 ? 'Completed' : val === 0 ? 'Planning' : 'In Progress',
                      });
                    }}
                    className="h-1.5 w-full cursor-pointer accent-[#415A77]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/55 px-3 py-2.5 text-xs">
                  <div>
                    <div className="text-[11px] font-medium text-[#415A77]">Budget</div>
                    <div className="font-bold text-[#0D1B2A] tabular-nums">
                      {formatCurrency(proj.budget, 'INR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[#415A77]">Start</div>
                    <div className="font-semibold text-[#1B263B] tabular-nums">
                      {formatDate(proj.startDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[#415A77]">Deadline</div>
                    <div className="inline-flex items-center gap-1 font-semibold text-[#1B263B] tabular-nums">
                      <Calendar className="h-3 w-3 text-[#415A77]" aria-hidden="true" />
                      {formatDate(proj.dueDate)}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Project"
        subtitle="Budget is recorded in Indian Rupees (INR)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Project Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Customer</label>
              <select
                value={formCustomerId}
                onChange={(e) => setFormCustomerId(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({industries[c.industry]?.shortName ?? c.industry})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Budget (₹ INR)</label>
              <input
                type="number"
                min={0}
                value={formBudget}
                onChange={(e) => setFormBudget(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Start Date</label>
              <input
                type="date"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Deadline</label>
              <input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Assigned Lead</label>
              {permissions.canReassignRecords && teamMembers.length > 0 ? (
                <select
                  value={formAssignedTo}
                  onChange={(e) => {
                    setFormAssignedTo(e.target.value);
                    const member = teamMembers.find((m) => m.id === e.target.value);
                    if (member) setFormEngineer(member.name);
                  }}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={formEngineer}
                  onChange={(e) => setFormEngineer(e.target.value)}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
                />
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Scope Summary</label>
              <textarea
                rows={2}
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              Create Project
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
