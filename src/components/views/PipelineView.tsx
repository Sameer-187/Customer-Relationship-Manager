import React, { useMemo, useState } from 'react';
import { Calendar, Columns3, List, Plus } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { Deal, IndustryId } from '../../types/crm';
import { INDUSTRY_LIST } from '../../data/industries';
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
    addDeal,
    moveDealStage,
    userProfile,
  } = useCrmStore();

  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [dragDealId, setDragDealId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formCustomerId, setFormCustomerId] = useState(customers[0]?.id ?? '');
  const [formIndustry, setFormIndustry] = useState<IndustryId>(
    workspaceScope === 'all' ? 'it-software' : workspaceScope
  );
  const [formValue, setFormValue] = useState('350000');
  const [formCloseDate, setFormCloseDate] = useState('2027-01-31');
  const [formNextStep, setFormNextStep] = useState('');

  const scopedDeals = useMemo(() => {
    return workspaceScope === 'all'
      ? deals
      : deals.filter((d) => d.industry === workspaceScope);
  }, [deals, workspaceScope]);

  const stages = useMemo(() => getIndustryPipelineStages(workspaceScope), [workspaceScope]);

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
      const industrySpecificStage = industries[deal.industry].pipelineStages[idx] ?? deal.stage;
      moveDealStage(deal.id, industrySpecificStage);
    } else {
      moveDealStage(deal.id, targetStage);
    }
    setDragDealId(null);
  };

  const handleStageSelect = (deal: Deal, chosenStage: string) => {
    if (workspaceScope === 'all') {
      const idx = stages.indexOf(chosenStage);
      const industrySpecificStage = industries[deal.industry].pipelineStages[idx] ?? deal.stage;
      moveDealStage(deal.id, industrySpecificStage);
    } else {
      moveDealStage(deal.id, chosenStage);
    }
  };

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const customer = customers.find((c) => c.id === formCustomerId) ?? customers[0];
    const industry = customer ? customer.industry : formIndustry;
    const firstStage = industries[industry].pipelineStages[0];
    addDeal({
      title: formTitle.trim(),
      customerId: customer?.id ?? 'cust-custom',
      customerName: customer?.name ?? 'Demo Customer',
      industry,
      stage: firstStage,
      value: Number(formValue) || 0,
      probability: getDefaultProbabilityForStage(industry, firstStage),
      closeDate: formCloseDate,
      owner: userProfile.name,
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
          <div className="font-medium text-[#0F172A]">{r.title}</div>
          <div className="text-xs text-[#64748B]">{r.customerName}</div>
        </div>
      ),
    },
    {
      key: 'industry',
      label: 'Industry',
      sortable: true,
      sortValue: (r) => industries[r.industry].name,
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
          className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#0F172A]"
        >
          {industries[r.industry].pipelineStages.map((s) => (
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
      render: (r) => <span className="text-xs font-medium tabular-nums">{r.probability}%</span>,
    },
    {
      key: 'closeDate',
      label: 'Target Close',
      sortable: true,
      sortValue: (r) => r.closeDate,
      render: (r) => <span className="text-xs text-[#64748B]">{formatDate(r.closeDate)}</span>,
    },
    {
      key: 'value',
      label: 'Deal Value (INR)',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.value,
      render: (r) => (
        <span className="font-semibold text-[#0F172A] tabular-nums">
          {formatCurrency(r.value, 'INR')}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Sales Pipeline</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {workspaceScope === 'all'
              ? 'Unified pipeline stages across industries. Switch the top selector for industry-specific stages.'
              : `${industries[workspaceScope].name} pipeline stages and deal values in INR (₹).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'board' ? 'bg-[#172554] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'table' ? 'bg-[#172554] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            New Deal
          </button>
        </div>
      </div>

      {/* Pipeline Summary Bar */}
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-4">
        <div>
          <div className="text-[11px] font-medium uppercase text-[#64748B]">Total Pipeline</div>
          <div className="mt-0.5 text-lg font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(totalValue, 'INR')}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase text-[#64748B]">Weighted Forecast</div>
          <div className="mt-0.5 text-lg font-semibold text-[#2563EB] tabular-nums">
            {formatCurrency(weightedValue, 'INR')}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase text-[#64748B]">Deals in Scope</div>
          <div className="mt-0.5 text-lg font-semibold text-[#0F172A] tabular-nums">
            {scopedDeals.length}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase text-[#64748B]">Avg. Deal Value</div>
          <div className="mt-0.5 text-lg font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(
              scopedDeals.length ? Math.round(totalValue / scopedDeals.length) : 0,
              'INR'
            )}
          </div>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-5">
          {stages.map((stage) => {
            const columnDeals = scopedDeals.filter((d) =>
              workspaceScope === 'all'
                ? mapIndustryStageToUnified(d.industry, d.stage) === stage
                : d.stage === stage
            );
            const colTotal = columnDeals.reduce((sum, d) => sum + d.value, 0);

            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnStage(stage)}
                className="flex min-h-[340px] flex-col rounded-xl border border-[#E2E8F0] bg-[#F1F5F9]/70 p-3"
              >
                <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
                  <div>
                    <div className="text-xs font-semibold text-[#0F172A]">{stage}</div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#64748B] tabular-nums">
                      {formatCurrency(colTotal, 'INR')}
                    </div>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#172554] ring-1 ring-[#E2E8F0] tabular-nums">
                    {columnDeals.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {columnDeals.map((deal) => (
                    <div
                      key={deal.id}
                      draggable
                      onDragStart={() => setDragDealId(deal.id)}
                      className="cursor-grab rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-2xs transition-colors hover:border-[#2563EB]/40 active:cursor-grabbing"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <IndustryBadge industry={deal.industry} compact />
                        <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                          {deal.probability}%
                        </span>
                      </div>
                      <div className="mt-2 text-xs font-semibold text-[#0F172A]">{deal.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#64748B]">{deal.customerName}</div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#F1F5F9] pt-2">
                        <span className="text-xs font-semibold text-[#172554] tabular-nums">
                          {formatCurrency(deal.value, 'INR')}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                          <Calendar className="h-3 w-3" />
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
                          className="w-full rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] text-[#0F172A]"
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
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] py-8 text-center text-xs text-[#94A3B8]">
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
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Deal Title *</label>
              <input
                type="text"
                required
                autoFocus
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Annual Software License"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Customer</label>
              <select
                value={formCustomerId}
                onChange={(e) => {
                  setFormCustomerId(e.target.value);
                  const found = customers.find((c) => c.id === e.target.value);
                  if (found) setFormIndustry(found.industry);
                }}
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
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Industry</label>
              <select
                value={formIndustry}
                onChange={(e) => setFormIndustry(e.target.value as IndustryId)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
              >
                {INDUSTRY_LIST.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Deal Value (₹ INR)</label>
              <input
                type="number"
                min={0}
                value={formValue}
                onChange={(e) => setFormValue(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Target Close Date</label>
              <input
                type="date"
                value={formCloseDate}
                onChange={(e) => setFormCloseDate(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Next Step</label>
              <input
                type="text"
                value={formNextStep}
                onChange={(e) => setFormNextStep(e.target.value)}
                placeholder="e.g., Schedule product demo"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Create Deal
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
