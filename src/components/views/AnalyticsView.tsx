import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_LIST } from '../../data/industries';
import { formatCurrency } from '../../utils/format';
import { HorizontalBarBreakdown } from '../ui/Charts';
import { DataTable, TableColumn } from '../ui/DataTable';
import { IndustryBadge } from '../ui/IndustryBadge';
import { IndustryId } from '../../types/crm';

interface IndustryRollupRow {
  id: string;
  industry: IndustryId;
  name: string;
  accounts: number;
  leadsCount: number;
  arr: number;
  openDeals: number;
  pipelineValue: number;
  weightedForecast: number;
}

export const AnalyticsView: React.FC = () => {
  const { customers, deals, leads, projects, setWorkspaceScope, setActiveSection } = useCrmStore();

  const rollupRows: IndustryRollupRow[] = useMemo(() => {
    return INDUSTRY_LIST.map((ind) => {
      const indCustomers = customers.filter((c) => c.industry === ind.id);
      const indLeads = leads.filter(
        (l) => l.industry === ind.id && l.status !== 'Converted' && l.status !== 'Disqualified'
      );
      const indDeals = deals.filter((d) => d.industry === ind.id && d.stage !== 'Closed Won');
      const arr = indCustomers.reduce((s, c) => s + c.annualValue, 0);
      const pipelineValue = indDeals.reduce((s, d) => s + d.value, 0);
      const weightedForecast = indDeals.reduce(
        (s, d) => s + Math.round((d.value * d.probability) / 100),
        0
      );

      return {
        id: ind.id,
        industry: ind.id,
        name: ind.name,
        accounts: indCustomers.length,
        leadsCount: indLeads.length,
        arr,
        openDeals: indDeals.length,
        pipelineValue,
        weightedForecast,
      };
    });
  }, [customers, deals, leads]);

  const totalRevenue = rollupRows.reduce((s, r) => s + r.arr, 0);
  const totalPipeline = rollupRows.reduce((s, r) => s + r.pipelineValue, 0);
  const totalWeighted = rollupRows.reduce((s, r) => s + r.weightedForecast, 0);
  const activeProjects = projects.filter((p) => p.status !== 'Completed').length;

  const handleExportCsv = () => {
    const header = [
      'Industry',
      'Customers',
      'Active_Leads',
      'Contract_Value_INR',
      'Open_Deals',
      'Pipeline_Value_INR',
      'Weighted_Forecast_INR',
    ];
    const lines = rollupRows.map((r) =>
      [r.name, r.accounts, r.leadsCount, r.arr, r.openDeals, r.pipelineValue, r.weightedForecast].join(',')
    );
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crm-industry-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: TableColumn<IndustryRollupRow>[] = [
    {
      key: 'name',
      label: 'Industry',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => <IndustryBadge industry={r.industry} />,
    },
    {
      key: 'accounts',
      label: 'Customers',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.accounts,
      render: (r) => <span className="tabular-nums">{r.accounts}</span>,
    },
    {
      key: 'leadsCount',
      label: 'Active Leads',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.leadsCount,
      render: (r) => <span className="tabular-nums">{r.leadsCount}</span>,
    },
    {
      key: 'arr',
      label: 'Contract Value (INR)',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.arr,
      render: (r) => (
        <span className="font-semibold text-[#0F172A] tabular-nums">
          {formatCurrency(r.arr, 'INR')}
        </span>
      ),
    },
    {
      key: 'openDeals',
      label: 'Open Deals',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.openDeals,
      render: (r) => <span className="tabular-nums">{r.openDeals}</span>,
    },
    {
      key: 'pipelineValue',
      label: 'Pipeline Value (INR)',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.pipelineValue,
      render: (r) => (
        <span className="tabular-nums">{formatCurrency(r.pipelineValue, 'INR')}</span>
      ),
    },
    {
      key: 'weightedForecast',
      label: 'Weighted Forecast (INR)',
      type: 'number',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.weightedForecast,
      render: (r) => (
        <span className="font-semibold text-[#2563EB] tabular-nums">
          {formatCurrency(r.weightedForecast, 'INR')}
        </span>
      ),
    },
  ];

  const funnelStages = [
    {
      id: 'leads',
      label: `Lead Pipeline (${leads.length})`,
      value: leads.reduce((s, l) => s + l.estimatedValue, 0),
      color: '#64748B',
    },
    {
      id: 'pipe',
      label: `Open Deals (${deals.filter((d) => d.stage !== 'Closed Won').length})`,
      value: totalPipeline,
      color: '#2563EB',
    },
    {
      id: 'weighted',
      label: 'Weighted Forecast',
      value: totalWeighted,
      color: '#172554',
    },
    {
      id: 'arr',
      label: `Customer Contracts (${customers.length})`,
      value: totalRevenue,
      color: '#059669',
    },
  ];

  const industryShareItems = rollupRows.map((r) => ({
    id: r.id,
    label: r.name,
    value: r.arr + r.pipelineValue,
    color: '#2563EB',
    sublabel: `${r.accounts} customers`,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Actual prototype totals across industries in Indian Rupees (INR).
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-2xs hover:bg-[#F8FAFC]"
        >
          <Download className="h-4 w-4 text-[#2563EB]" />
          Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium uppercase text-[#64748B]">Total Revenue (INR)</div>
          <div className="mt-2 text-2xl font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(totalRevenue, 'INR', true)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium uppercase text-[#64748B]">Open Pipeline (INR)</div>
          <div className="mt-2 text-2xl font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(totalPipeline, 'INR', true)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium uppercase text-[#64748B]">Weighted Forecast</div>
          <div className="mt-2 text-2xl font-semibold text-[#2563EB] tabular-nums">
            {formatCurrency(totalWeighted, 'INR', true)}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs font-medium uppercase text-[#64748B]">Active Projects</div>
          <div className="mt-2 text-2xl font-semibold text-[#0F172A] tabular-nums">
            {activeProjects}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 xl:col-span-6">
          <h2 className="mb-1 text-sm font-semibold text-[#0F172A]">Pipeline Funnel Summary</h2>
          <p className="mb-4 text-xs text-[#64748B]">Based on current prototype entries</p>
          <HorizontalBarBreakdown items={funnelStages} />
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 xl:col-span-6">
          <h2 className="mb-1 text-sm font-semibold text-[#0F172A]">Combined Value by Industry</h2>
          <p className="mb-4 text-xs text-[#64748B]">Contracts + open pipeline per sector</p>
          <HorizontalBarBreakdown
            items={industryShareItems}
            onSelect={(id) => {
              setWorkspaceScope(id as IndustryId);
              setActiveSection('workspaces');
            }}
          />
        </section>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-[#0F172A]">
          Industry Breakdown Table
        </h2>
        <DataTable
          caption="Industry revenue and pipeline breakdown"
          columns={columns}
          rows={rollupRows}
          onRowClick={(row) => {
            setWorkspaceScope(row.industry);
            setActiveSection('workspaces');
          }}
        />
      </div>
    </div>
  );
};
