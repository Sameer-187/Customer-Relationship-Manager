import React, { useMemo, useState } from 'react';
import { Calendar, Plus, Search } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryId, ProjectStatus } from '../../types/crm';
import { formatCurrency, formatDate } from '../../utils/format';
import { IndustryBadge } from '../ui/IndustryBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';

export const ProjectsView: React.FC = () => {
  const { projects, customers, industries, workspaceScope, addProject, updateProject } =
    useCrmStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [formName, setFormName] = useState('');
  const [formCustomerId, setFormCustomerId] = useState(customers[0]?.id ?? '');
  const [formBudget, setFormBudget] = useState('250000');
  const [formStartDate, setFormStartDate] = useState('2026-12-15');
  const [formDueDate, setFormDueDate] = useState('2027-02-15');
  const [formEngineer, setFormEngineer] = useState('Karan Verma');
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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const customer = customers.find((c) => c.id === formCustomerId) ?? customers[0];
    const industry: IndustryId =
      customer?.industry ?? (workspaceScope === 'all' ? 'it-software' : workspaceScope);
    addProject({
      name: formName.trim(),
      customerId: customer?.id ?? 'cust-custom',
      customerName: customer?.name ?? 'Demo Customer',
      industry,
      status: 'Planning',
      health: 'On Track',
      progress: 0,
      budget: Number(formBudget) || 0,
      startDate: formStartDate,
      dueDate: formDueDate,
      leadEngineer: formEngineer.trim() || 'Project Team',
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
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Projects</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Track customer implementations, timelines, budgets in INR (₹), and completion progress.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or customer..."
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pr-3 pl-9 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
        <select
          aria-label="Filter projects by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0F172A]"
        >
          <option value="all">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
        </select>
        <span className="text-xs font-medium text-[#64748B] tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No projects yet.</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Create your first project to track budgets, deadlines, and progress.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((proj) => (
            <article
              key={proj.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <IndustryBadge industry={proj.industry} compact />
                  <div className="flex items-center gap-2">
                    <StatusBadge label={proj.status} />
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
                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#0F172A]"
                    >
                      <option value="Planning">Planning</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>

                <h2 className="mt-3 text-base font-semibold text-[#0F172A]">{proj.name}</h2>
                <div className="mt-0.5 text-xs font-medium text-[#2563EB]">{proj.customerName}</div>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                  {proj.deliverableSummary}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">Progress</span>
                    <span className="font-semibold text-[#172554] tabular-nums">{proj.progress}%</span>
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
                    className="h-1.5 w-full cursor-pointer accent-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs">
                  <div>
                    <div className="text-[11px] text-[#64748B]">Budget (INR)</div>
                    <div className="font-semibold text-[#0F172A] tabular-nums">
                      {formatCurrency(proj.budget, 'INR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64748B]">Start Date</div>
                    <div className="font-medium text-[#0F172A] tabular-nums">
                      {formatDate(proj.startDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64748B]">Deadline</div>
                    <div className="inline-flex items-center gap-1 font-medium text-[#0F172A] tabular-nums">
                      <Calendar className="h-3 w-3 text-[#64748B]" />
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
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Project Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Customer</label>
              <select
                value={formCustomerId}
                onChange={(e) => setFormCustomerId(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({industries[c.industry].shortName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Budget (₹ INR)</label>
              <input
                type="number"
                min={0}
                value={formBudget}
                onChange={(e) => setFormBudget(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Start Date</label>
              <input
                type="date"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Deadline</label>
              <input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Assigned Lead</label>
              <input
                type="text"
                value={formEngineer}
                onChange={(e) => setFormEngineer(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Scope Summary</label>
              <textarea
                rows={2}
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#0F172A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Create Project
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
