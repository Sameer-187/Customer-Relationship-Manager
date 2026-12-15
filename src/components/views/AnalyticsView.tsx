import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { formatCurrency } from '../../utils/format';
import { HorizontalBarBreakdown } from '../ui/Charts';
import { DataTable, TableColumn } from '../ui/DataTable';
import { IndustryId } from '../../types/crm';

interface IndustryRollupRow {
  id: string;
  industry: IndustryId;
  name: string;
  accentHex: string;
  accounts: number;
  leadsCount: number;
  arr: number;
  openDeals: number;
  pipelineValue: number;
  weightedForecast: number;
}

export const AnalyticsView: React.FC = () => {
  const {
    industries,
    customers,
    deals,
    leads,
    setFocusedIndustry,
    setWorkspaceScope,
    setActiveSection,
  } = useCrmStore();

  const industryList = Object.values(industries);

  const rollupRows: IndustryRollupRow[] = useMemo(() => {
    return industryList.map((ind) => {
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
        accentHex: ind.accentHex,
        accounts: indCustomers.length,
        leadsCount: indLeads.length,
        arr,
        openDeals: indDeals.length,
        pipelineValue,
        weightedForecast,
      };
    });
  }, [industryList, customers, deals, leads]);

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
      render: (r) => (
        <span className="inline-flex items-center gap-2 font-semibold text-[#0D1B2A]">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full border border-[#0D1B2A]/20"
            style={{ backgroundColor: r.accentHex }}
          />
          {r.name}
        </span>
      ),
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
        <span className="font-bold text-[#0D1B2A] tabular-nums">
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
        <span className="font-bold text-[#415A77] tabular-nums">
          {formatCurrency(r.weightedForecast, 'INR')}
        </span>
      ),
    },
  ];

  const barColors = ['#415A77', '#778D7A', '#1B263B', '#D4C4A8'];
  const industryShareItems = rollupRows.map((r, idx) => ({
    id: r.id,
    label: r.name,
    value: r.arr + r.pipelineValue,
    color: r.accentHex || barColors[idx % barColors.length],
    sublabel: `${r.accounts} ${r.accounts === 1 ? 'customer' : 'customers'}`,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Reports &amp; Analytics</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Revenue and pipeline distribution across all active industries in Indian Rupees (INR).
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98] sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      <section className="crm-card rounded-2xl p-6">
        <h2 className="text-sm font-bold text-[#0D1B2A]">Combined Value by Industry</h2>
        <p className="mb-5 mt-0.5 text-xs text-[#415A77]">
          Customer contract value plus open sales pipeline per sector
        </p>
        <HorizontalBarBreakdown
          items={industryShareItems}
          onSelect={(id) => {
            setFocusedIndustry(id as IndustryId);
            setWorkspaceScope(id as IndustryId);
            setActiveSection('workspaces');
          }}
        />
      </section>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#0D1B2A]">Industry Performance Breakdown</h2>
        <DataTable
          caption="Industry revenue and pipeline breakdown"
          columns={columns}
          rows={rollupRows}
          onRowClick={(row) => {
            setFocusedIndustry(row.industry);
            setWorkspaceScope(row.industry);
            setActiveSection('workspaces');
          }}
        />
      </div>
    </div>
  );
};
