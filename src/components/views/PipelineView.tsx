import React, { useMemo, useState } from 'react';
import { Calendar, Columns3, List, Plus } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { Deal, IndustryId, WorkspaceScope } from '../../types/crm';
import {
  formatCurrency,
  formatDate,
  getDefaultProbabilityForStage,
  getIndustryPipelineStages,
  mapIndustryStageToUnified,
} from '../../utils/format';
import { IndustryBadge } from '../ui/IndustryBadge';
import { DataTable, TableColumn } from '../ui/DataTable';
import { ModalDialog } from '../ui/ModalDialog';

export const PipelineView: React.FC = () => {
  const {
    deals,
    customers,
    industries,
    workspaceScope,
    setWorkspaceScope,
    addDeal,
    moveDealStage,
    userProfile,
    permissions,
    teamMembers,
    activeEmployeeId,
  } = useCrmStore();

  const industryList = Object.values(industries);
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [dragDealId, setDragDealId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formCustomerId, setFormCustomerId] = useState(customers[0]?.id ?? '');
  const [formIndustry, setFormIndustry] = useState<IndustryId>(
    workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope
  );
  const [formValue, setFormValue] = useState('350000');
  const [formCloseDate, setFormCloseDate] = useState('2027-01-31');
  const [formNextStep, setFormNextStep] = useState('');
  const [formAssignedTo, setFormAssignedTo] = useState(activeEmployeeId || userProfile.id || '');

  const scopedDeals = useMemo(() => {
    return workspaceScope === 'all'
      ? deals
      : deals.filter((d) => d.industry === workspaceScope);
  }, [deals, workspaceScope]);

  const stages = useMemo(
    () => getIndustryPipelineStages(workspaceScope, industries),
    [workspaceScope, industries]
  );

  const totalValue = scopedDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedValue = scopedDeals.reduce(
    (sum, d) => sum + Math.round((d.value * d.probability) / 100),
    0
  );

  const handleDropOnStage = (targetStage: string) => {
    if (!dragDealId) return;
    const deal = deals.find((d) => d.id === dragDealId);
    if (!deal) return;

    if (workspaceScope === 'all') {
      const idx = stages.indexOf(targetStage);
      const industrySpecificStage = industries[deal.industry]?.pipelineStages[idx] ?? deal.stage;
      moveDealStage(deal.id, industrySpecificStage);
    } else {
      moveDealStage(deal.id, targetStage);
    }
    setDragDealId(null);
  };

  const handleStageSelect = (deal: Deal, chosenStage: string) => {
    if (workspaceScope === 'all') {
      const idx = stages.indexOf(chosenStage);
      const industrySpecificStage = industries[deal.industry]?.pipelineStages[idx] ?? deal.stage;
      moveDealStage(deal.id, industrySpecificStage);
    } else {
      moveDealStage(deal.id, chosenStage);
    }
  };

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const customer = customers.find((c) => c.id === formCustomerId) ?? customers[0];
    const assignedMember = teamMembers.find((m) => m.id === formAssignedTo);
    const industry = customer ? customer.industry : formIndustry;
    const firstStage = industries[industry]?.pipelineStages[0] ?? 'Lead Intake';
    await addDeal({
      assignedTo: (permissions.canReassignRecords && formAssignedTo) ? formAssignedTo : (activeEmployeeId || null),
      title: formTitle.trim(),
      customerId: customer?.id ?? 'cust-custom',
      customerName: customer?.name ?? 'Customer',
      industry,
      stage: firstStage,
      value: Number(formValue) || 0,
      probability: getDefaultProbabilityForStage(industry, firstStage, industries),
      closeDate: formCloseDate,
      owner: assignedMember?.name ?? userProfile.name,
      nextStep: formNextStep.trim() || 'Initial discussion',
    });
    setFormTitle('');
    setFormNextStep('');
    setCreateOpen(false);
  };

  const tableColumns: TableColumn<Deal>[] = [
    {
      key: 'title',
      label: 'Deal Name',
      sortable: true,
      sortValue: (r) => r.title,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#0D1B2A]">{r.title}</div>
          <div className="text-xs text-[#415A77]">{r.customerName}</div>
        </div>
      ),
    },
    {
      key: 'industry',
      label: 'Industry',
      sortable: true,
      sortValue: (r) => industries[r.industry]?.name ?? r.industry,
      render: (r) => <IndustryBadge industry={r.industry} compact />,
    },
    {
      key: 'stage',
      label: 'Stage',
      sortable: true,
      sortValue: (r) => r.stage,
      render: (r) => (
        <select
          aria-label={`Stage for ${r.title}`}
          value={r.stage}
          onChange={(e) => moveDealStage(r.id, e.target.value)}
          className="rounded-lg border border-[#D4C4A8] bg-[#F4F1DE] px-2 py-1 text-xs font-semibold text-[#0D1B2A]"
        >
          {(industries[r.industry]?.pipelineStages ?? stages).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'probability',
      label: 'Probability',
      type: 'number',
      sortable: true,
      sortValue: (r) => r.probability,
      render: (r) => <span className="text-xs font-bold text-[#415A77] tabular-nums">{r.probability}%</span>,
    },
    {
      key: 'closeDate',
      label: 'Target Close',
      sortable: true,
      sortValue: (r) => r.closeDate,
      render: (r) => <span className="text-xs text-[#415A77]">{formatDate(r.closeDate)}</span>,
    },
    {
      key: 'value',
      label: 'Deal Value (INR)',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.value,
      render: (r) => (
        <span className="font-bold text-[#0D1B2A] tabular-nums">
          {formatCurrency(r.value, 'INR')}
        </span>
      ),
    },
  ];

  const stageAccents = ['#D4C4A8', '#415A77', '#1B263B', '#778D7A', '#0D1B2A'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Sales Pipeline</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            {scopedDeals.length} {scopedDeals.length === 1 ? 'deal' : 'deals'} ·{' '}
            <span className="font-bold text-[#0D1B2A]">{formatCurrency(totalValue, 'INR')}</span> total ·{' '}
            <span className="font-bold text-[#415A77]">{formatCurrency(weightedValue, 'INR')}</span>{' '}
            weighted forecast
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter pipeline by industry"
            value={workspaceScope}
            onChange={(e) => setWorkspaceScope(e.target.value as WorkspaceScope)}
            className="h-9 rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] px-3 text-xs font-semibold text-[#0D1B2A]"
          >
            <option value="all">All Industries</option>
            {industryList.map((ind) => (
              <option key={ind.id} value={ind.id}>
                {ind.shortName}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === 'board'
                  ? 'bg-[#0D1B2A] text-[#F4F1DE]'
                  : 'text-[#415A77] hover:text-[#0D1B2A]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === 'table'
                  ? 'bg-[#0D1B2A] text-[#F4F1DE]'
                  : 'text-[#415A77] hover:text-[#0D1B2A]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Deal
          </button>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-5">
          {stages.map((stage, stageIdx) => {
            const columnDeals = scopedDeals.filter((d) =>
              workspaceScope === 'all'
                ? mapIndustryStageToUnified(d.industry, d.stage, industries) === stage
                : d.stage === stage
            );
            const colTotal = columnDeals.reduce((sum, d) => sum + d.value, 0);
            const topColor = stageAccents[stageIdx % stageAccents.length];

            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnStage(stage)}
                className="crm-panel relative flex min-h-[340px] flex-col overflow-hidden rounded-2xl p-3"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: topColor }}
                />
                <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#D4C4A8] pt-1 pb-2.5">
                  <div>
                    <div className="text-xs font-bold text-[#0D1B2A]">{stage}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#415A77] tabular-nums">
                      {formatCurrency(colTotal, 'INR')}
                    </div>
                  </div>
                  <span className="rounded-full bg-[#EDE6D3] px-2 py-0.5 text-[11px] font-bold text-[#0D1B2A] ring-1 ring-[#D4C4A8] tabular-nums">
                    {columnDeals.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {columnDeals.map((deal) => (
                    <div
                      key={deal.id}
                      draggable
                      onDragStart={() => setDragDealId(deal.id)}
                      className="cursor-grab rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-3 transition-all hover:border-[#415A77] hover:shadow-xs active:cursor-grabbing"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#415A77]">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: industries[deal.industry]?.accentHex ?? '#415A77' }}
                          />
                          {industries[deal.industry]?.shortName ?? deal.industry}
                        </span>
                        <span className="text-[11px] font-bold text-[#0D1B2A] tabular-nums">
                          {deal.probability}%
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs font-bold text-[#0D1B2A]">{deal.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#415A77]">{deal.customerName}</div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#D4C4A8] pt-2">
                        <span className="text-xs font-bold text-[#1B263B] tabular-nums">
                          {formatCurrency(deal.value, 'INR')}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#415A77]">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {formatDate(deal.closeDate)}
                        </span>
                      </div>

                      <div className="mt-2">
                        <label className="sr-only" htmlFor={`stage-move-${deal.id}`}>
                          Move stage for {deal.title}
                        </label>
                        <select
                          id={`stage-move-${deal.id}`}
                          value={stage}
                          onChange={(e) => handleStageSelect(deal, e.target.value)}
                          className="w-full rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2 py-1 text-[11px] font-medium text-[#0D1B2A]"
                        >
                          {stages.map((opt) => (
                            <option key={opt} value={opt}>
                              Stage: {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                  {columnDeals.length === 0 && (
                    <div className="rounded-xl border border-dashed border-[#D4C4A8] py-8 text-center text-xs text-[#415A77]">
                      No deals in stage
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          caption="Sales pipeline deals"
          columns={tableColumns}
          rows={scopedDeals}
          emptyMessage="No deals in pipeline yet. Click New Deal to add one."
        />
      )}

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Deal"
        subtitle="Add a sales opportunity in Indian Rupees (INR)"
      >
        <form onSubmit={handleCreateDeal} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Deal Title *</label>
              <input
                type="text"
                required
                autoFocus
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Annual Software License"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Customer</label>
              <select
                value={formCustomerId}
                onChange={(e) => {
                  setFormCustomerId(e.target.value);
                  const found = customers.find((c) => c.id === e.target.value);
                  if (found) setFormIndustry(found.industry);
                }}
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
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Industry</label>
              <select
                value={formIndustry}
                onChange={(e) => setFormIndustry(e.target.value as IndustryId)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                {industryList.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Deal Value (₹ INR)</label>
              <input
                type="number"
                min={0}
                value={formValue}
                onChange={(e) => setFormValue(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Target Close Date</label>
              <input
                type="date"
                value={formCloseDate}
                onChange={(e) => setFormCloseDate(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div className={permissions.canReassignRecords && teamMembers.length > 0 ? '' : 'sm:col-span-2'}>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Next Step</label>
              <input
                type="text"
                value={formNextStep}
                onChange={(e) => setFormNextStep(e.target.value)}
                placeholder="e.g., Schedule product demo"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77]"
              />
            </div>
            {permissions.canReassignRecords && teamMembers.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Assigned Owner
                </label>
                <select
                  value={formAssignedTo}
                  onChange={(e) => setFormAssignedTo(e.target.value)}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            )}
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
              Create Deal
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
