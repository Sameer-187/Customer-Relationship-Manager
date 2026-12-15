import React, { useState } from 'react';
import { ArrowUpRight, Eye, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_COLOR_OPTIONS, INDUSTRY_ICON_OPTIONS } from '../../data/industries';
import { IndustryConfig, IndustryIconName } from '../../types/crm';
import { RenderIndustryIcon } from '../ui/IndustryBadge';
import { ModalDialog } from '../ui/ModalDialog';

export const ManageIndustriesView: React.FC = () => {
  const {
    industries,
    customers,
    leads,
    deals,
    projects,
    tasks,
    permissions,
    createIndustry,
    updateIndustry,
    deleteIndustry,
    updateCustomer,
    setFocusedIndustry,
    setWorkspaceScope,
    setActiveSection,
  } = useCrmStore();

  if (!permissions.canManageIndustries) {
    return (
      <div className="crm-panel mx-auto max-w-xl rounded-2xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B263B] text-[#D4C4A8]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-[#0D1B2A]">Admin Access Required</h1>
        <p className="mt-1.5 text-sm text-[#415A77]">
          Industry configuration and deletion are restricted to Administrators.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('dashboard')}
          className="mt-5 rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const industryList = Object.values(industries);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<IndustryIconName>('briefcase');
  const [accentHex, setAccentHex] = useState<string>(INDUSTRY_COLOR_OPTIONS[0].hex);
  const [stagesText, setStagesText] = useState('');

  const [detailsTarget, setDetailsTarget] = useState<IndustryConfig | null>(null);
  const [assignCustomerId, setAssignCustomerId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<IndustryConfig | null>(null);

  const openCreateModal = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setIcon('briefcase');
    setAccentHex(INDUSTRY_COLOR_OPTIONS[0].hex);
    setStagesText('Lead Intake, Discovery, Proposal, Negotiation, Closed Won');
    setFormOpen(true);
  };

  const openEditModal = (ind: IndustryConfig) => {
    setEditingId(ind.id);
    setName(ind.name);
    setDescription(ind.description);
    setIcon(ind.icon);
    setAccentHex(ind.accentHex);
    setStagesText(ind.pipelineStages.join(', '));
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parsedStages = stagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingId) {
      await updateIndustry(editingId, {
        name: name.trim(),
        description: description.trim(),
        icon,
        accentHex,
        pipelineStages: parsedStages.length > 0 ? parsedStages : undefined,
      });
    } else {
      const created = await createIndustry({
        name: name.trim(),
        description: description.trim(),
        icon,
        accentHex,
      });
      if (created) {
        if (parsedStages.length > 0) {
          await updateIndustry(created.id, { pipelineStages: parsedStages });
        }
        setFocusedIndustry(created.id);
      }
    }
    setFormOpen(false);
  };

  const getLinkedCounts = (industryId: string) => ({
    customers: customers.filter((c) => c.industry === industryId).length,
    leads: leads.filter((l) => l.industry === industryId).length,
    deals: deals.filter((d) => d.industry === industryId).length,
    projects: projects.filter((p) => p.industry === industryId).length,
    tasks: tasks.filter((t) => t.industry === industryId).length,
  });

  const deleteCounts = deleteTarget ? getLinkedCounts(deleteTarget.id) : null;
  const totalDeleteRecords = deleteCounts
    ? deleteCounts.customers +
      deleteCounts.leads +
      deleteCounts.deals +
      deleteCounts.projects +
      deleteCounts.tasks
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Manage Industries</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Create, customize, or remove industry workspaces. New industries get isolated customers,
            leads, projects, tasks, and reports and appear immediately in the sidebar.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#415A77] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Industry
        </button>
      </div>

      {/* Dynamic Industry Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {industryList.map((ind) => {
          const counts = getLinkedCounts(ind.id);
          const canDelete = industryList.length > 1;
          const iconTextClass = ind.accentHex === '#D4C4A8' ? 'text-[#0D1B2A]' : 'text-[#F4F1DE]';
          return (
            <article
              key={ind.id}
              className="crm-card crm-card-hover relative flex flex-col justify-between overflow-hidden rounded-2xl p-5"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: ind.accentHex }}
              />
              <div>
                <div className="flex items-start justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${iconTextClass}`}
                      style={{ backgroundColor: ind.accentHex }}
                    >
                      <RenderIndustryIcon icon={ind.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-[#0D1B2A]">{ind.name}</h2>
                      <p className="mt-0.5 text-[11px] text-[#415A77] tabular-nums">
                        {counts.customers} {counts.customers === 1 ? 'customer' : 'customers'} ·{' '}
                        {counts.leads} {counts.leads === 1 ? 'lead' : 'leads'} · {counts.projects}{' '}
                        {counts.projects === 1 ? 'project' : 'projects'}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#1B263B]">
                  {ind.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#D4C4A8] pt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setFocusedIndustry(ind.id);
                    setWorkspaceScope(ind.id);
                    setActiveSection('workspaces');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#415A77] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B263B]"
                >
                  Open Workspace
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailsTarget(ind);
                      setAssignCustomerId('');
                    }}
                    aria-label={`View details for ${ind.name}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2.5 py-1.5 text-xs font-semibold text-[#0D1B2A] transition-colors hover:border-[#415A77]"
                  >
                    <Eye className="h-3 w-3 text-[#415A77]" aria-hidden="true" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(ind)}
                    aria-label={`Edit ${ind.name}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4C4A8] bg-[#EDE6D3] px-2.5 py-1.5 text-xs font-semibold text-[#0D1B2A] transition-colors hover:border-[#415A77]"
                  >
                    <Pencil className="h-3 w-3 text-[#415A77]" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={!canDelete}
                    onClick={() => setDeleteTarget(ind)}
                    aria-label={`Delete ${ind.name}`}
                    title={canDelete ? `Delete ${ind.name}` : 'At least one industry must remain'}
                    className="inline-flex items-center rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] p-1.5 text-[#1B263B] transition-colors hover:border-[#0D1B2A] hover:bg-[#1B263B] hover:text-[#F4F1DE] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Industry Modal */}
      <ModalDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Industry' : 'Add New Industry'}
        subtitle={
          editingId
            ? 'Update industry details, icon, or accent colour'
            : 'Creates a separate workspace with customers, leads, pipeline, projects, tasks, and reports'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="ind-name" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
              Industry Name *
            </label>
            <input
              id="ind-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Healthcare & Clinics"
              className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ind-desc" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
              Short Description
            </label>
            <textarea
              id="ind-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of customer accounts and workflows in this sector..."
              className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ind-stages" className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
              Pipeline Stages (comma-separated)
            </label>
            <input
              id="ind-stages"
              type="text"
              value={stagesText}
              onChange={(e) => setStagesText(e.target.value)}
              placeholder="Lead Intake, Discovery, Proposal, Negotiation, Closed Won"
              className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-xs text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[#0D1B2A]">Select Icon</span>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {INDUSTRY_ICON_OPTIONS.map((opt) => {
                const selected = icon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={selected}
                    onClick={() => setIcon(opt.id)}
                    className={`flex h-10 items-center justify-center rounded-xl border transition-all ${
                      selected
                        ? 'border-[#0D1B2A] bg-[#0D1B2A] text-[#F4F1DE] shadow-xs'
                        : 'border-[#D4C4A8] bg-[#F4F1DE] text-[#415A77] hover:border-[#415A77] hover:text-[#0D1B2A]'
                    }`}
                  >
                    <RenderIndustryIcon icon={opt.id} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[#0D1B2A]">Accent Colour</span>
            <div className="flex flex-wrap gap-2">
              {INDUSTRY_COLOR_OPTIONS.map((swatch) => {
                const selected = accentHex === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    aria-label={swatch.label}
                    aria-pressed={selected}
                    onClick={() => setAccentHex(swatch.hex)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                      selected
                        ? 'border-[#0D1B2A] bg-[#D4C4A8] text-[#0D1B2A] ring-1 ring-[#0D1B2A]'
                        : 'border-[#D4C4A8] bg-[#F4F1DE] text-[#1B263B] hover:border-[#415A77]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-[#0D1B2A]/20"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview */}
          <div className="rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/60 p-3.5">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#415A77]">
              Preview
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  accentHex === '#D4C4A8' ? 'text-[#0D1B2A]' : 'text-[#F4F1DE]'
                }`}
                style={{ backgroundColor: accentHex }}
              >
                <RenderIndustryIcon icon={icon} className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold text-[#0D1B2A]">
                  {name.trim() || 'New Industry Workspace'}
                </div>
                <div className="text-xs text-[#415A77]">
                  {description.trim() || 'Dedicated workspace for accounts, deals, and projects.'}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              {editingId ? 'Save Changes' : 'Create Industry'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Industry Details & Customer Assignment Modal */}
      <ModalDialog
        open={Boolean(detailsTarget)}
        onClose={() => setDetailsTarget(null)}
        title={detailsTarget?.name ?? 'Industry Details'}
        subtitle={detailsTarget?.description || 'Pipeline stages, custom fields, and assigned customers'}
      >
        {detailsTarget && (
          <div className="space-y-4 text-xs text-[#1B263B]">
            <div className="rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/60 p-3.5">
              <div className="font-bold text-[#0D1B2A]">Pipeline Stages</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detailsTarget.pipelineStages.map((stage, idx) => (
                  <span
                    key={stage}
                    className="rounded-full border border-[#D4C4A8] bg-[#FAF8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1B2A]"
                  >
                    {idx + 1}. {stage}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-3.5">
              <div className="font-bold text-[#0D1B2A]">Custom Fields ({detailsTarget.customFields.length})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detailsTarget.customFields.length === 0 ? (
                  <span className="text-[#415A77]">No custom fields configured.</span>
                ) : (
                  detailsTarget.customFields.map((cf) => (
                    <span
                      key={cf.key}
                      className="rounded-lg bg-[#EDE6D3] px-2 py-1 text-[11px] font-medium text-[#0D1B2A]"
                    >
                      {cf.label} ({cf.type})
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-3.5 space-y-2.5">
              <div className="font-bold text-[#0D1B2A]">
                Assigned Customers ({customers.filter((c) => c.industry === detailsTarget.id).length})
              </div>
              <ul className="space-y-1">
                {customers
                  .filter((c) => c.industry === detailsTarget.id)
                  .map((c) => (
                    <li key={c.id} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0D1B2A]">{c.name}</span>
                      <span className="text-[#415A77]">{c.primaryContact}</span>
                    </li>
                  ))}
                {customers.filter((c) => c.industry === detailsTarget.id).length === 0 && (
                  <li className="text-[#415A77]">No customers assigned to this industry yet.</li>
                )}
              </ul>

              {customers.some((c) => c.industry !== detailsTarget.id) && (
                <div className="flex flex-wrap items-center gap-2 border-t border-[#D4C4A8] pt-2.5">
                  <select
                    aria-label="Assign existing customer to this industry"
                    value={assignCustomerId}
                    onChange={(e) => setAssignCustomerId(e.target.value)}
                    className="flex-1 rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2.5 py-1.5 text-xs text-[#0D1B2A]"
                  >
                    <option value="">Assign existing customer...</option>
                    {customers
                      .filter((c) => c.industry !== detailsTarget.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({industries[c.industry]?.shortName ?? c.industry})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!assignCustomerId}
                    onClick={() => {
                      if (!assignCustomerId) return;
                      void updateCustomer(assignCustomerId, { industry: detailsTarget.id });
                      setAssignCustomerId('');
                    }}
                    className="rounded-lg bg-[#415A77] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B263B] disabled:opacity-40"
                  >
                    Assign
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-[#D4C4A8] pt-3">
              <button
                type="button"
                onClick={() => setDetailsTarget(null)}
                className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Industry"
        subtitle="Please confirm removal of this industry workspace"
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#1B263B]">
              Are you sure you want to delete{' '}
              <strong className="text-[#0D1B2A]">{deleteTarget.name}</strong>?
            </p>

            {totalDeleteRecords > 0 ? (
              <div className="rounded-xl border border-[#1B263B] bg-[#D4C4A8]/65 p-3.5 text-xs text-[#0D1B2A]">
                This will also remove <strong>{totalDeleteRecords}</strong> linked CRM{' '}
                {totalDeleteRecords === 1 ? 'record' : 'records'} ({deleteCounts?.customers}{' '}
                customers, {deleteCounts?.leads} leads, {deleteCounts?.deals} deals,{' '}
                {deleteCounts?.projects} projects, {deleteCounts?.tasks} tasks) belonging to this
                industry.
              </div>
            ) : (
              <p className="text-xs text-[#415A77]">
                This industry currently has no linked customers, leads, or projects.
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteIndustry(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-[#0D1B2A] px-4 py-2 text-xs font-semibold text-[#F4F1DE] hover:bg-[#1B263B]"
              >
                Delete Industry
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
