import React, { useMemo, useState } from 'react';
import { Building2, FolderKanban, Kanban, Layers, Search, UserPlus } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { ModalDialog } from '../ui/ModalDialog';
import { INDUSTRY_LIST } from '../../data/industries';
import { formatCurrency } from '../../utils/format';

export const CommandPalette: React.FC = () => {
  const {
    commandOpen,
    setCommandOpen,
    customers,
    leads,
    deals,
    projects,
    setActiveSection,
    setWorkspaceScope,
    setFocusedIndustry,
  } = useCrmStore();

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedWorkspaces = INDUSTRY_LIST.filter(
      (i) => !q || i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)
    ).slice(0, 4);

    const matchedCustomers = customers
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.primaryContact.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedDeals = deals
      .filter(
        (d) =>
          !q ||
          d.title.toLowerCase().includes(q) ||
          d.customerName.toLowerCase().includes(q) ||
          d.stage.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedLeads = leads
      .filter(
        (l) =>
          !q ||
          l.company.toLowerCase().includes(q) ||
          l.contactName.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedProjects = projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.customerName.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return {
      matchedWorkspaces,
      matchedCustomers,
      matchedDeals,
      matchedLeads,
      matchedProjects,
    };
  }, [query, customers, deals, leads, projects]);

  const closeAndGo = (fn: () => void) => {
    fn();
    setQuery('');
    setCommandOpen(false);
  };

  return (
    <ModalDialog
      open={commandOpen}
      onClose={() => setCommandOpen(false)}
      title="Global Search"
      subtitle="Jump to any industry workspace, customer, deal, lead, or project"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#64748B]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers, leads, deals, projects, or industries..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="max-h-80 space-y-4 overflow-y-auto pr-1">
          {results.matchedWorkspaces.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Industry Workspaces
              </div>
              <div className="space-y-1">
                {results.matchedWorkspaces.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      closeAndGo(() => {
                        setFocusedIndustry(w.id);
                        setWorkspaceScope(w.id);
                        setActiveSection('workspaces');
                      })
                    }
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-[#0F172A]">
                      <Layers className="h-4 w-4 text-[#2563EB]" />
                      {w.name}
                    </span>
                    <span className="text-xs text-[#64748B]">Open Workspace →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedCustomers.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Customers
              </div>
              <div className="space-y-1">
                {results.matchedCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      closeAndGo(() => {
                        setWorkspaceScope(c.industry);
                        setActiveSection('customers');
                      })
                    }
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Building2 className="h-4 w-4 text-[#172554]" />
                      <span>
                        <span className="font-medium text-[#0F172A]">{c.name}</span>
                        <span className="ml-2 text-xs text-[#64748B]">{c.primaryContact}</span>
                      </span>
                    </span>
                    <span className="text-xs font-medium text-[#0F172A] tabular-nums">
                      {formatCurrency(c.annualValue, 'INR')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedDeals.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Sales Pipeline Deals
              </div>
              <div className="space-y-1">
                {results.matchedDeals.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() =>
                      closeAndGo(() => {
                        setWorkspaceScope(d.industry);
                        setActiveSection('pipeline');
                      })
                    }
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Kanban className="h-4 w-4 text-[#2563EB]" />
                      <span>
                        <span className="font-medium text-[#0F172A]">{d.title}</span>
                        <span className="ml-2 text-xs text-[#64748B]">{d.stage}</span>
                      </span>
                    </span>
                    <span className="text-xs font-medium text-[#0F172A] tabular-nums">
                      {formatCurrency(d.value, 'INR')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedLeads.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Leads
              </div>
              <div className="space-y-1">
                {results.matchedLeads.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() =>
                      closeAndGo(() => {
                        setWorkspaceScope(l.industry);
                        setActiveSection('leads');
                      })
                    }
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]"
                  >
                    <span className="flex items-center gap-2.5">
                      <UserPlus className="h-4 w-4 text-[#64748B]" />
                      <span>
                        <span className="font-medium text-[#0F172A]">{l.company}</span>
                        <span className="ml-2 text-xs text-[#64748B]">{l.contactName}</span>
                      </span>
                    </span>
                    <span className="text-xs text-[#64748B]">{l.status}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.matchedProjects.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Projects
              </div>
              <div className="space-y-1">
                {results.matchedProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      closeAndGo(() => {
                        setWorkspaceScope(p.industry);
                        setActiveSection('projects');
                      })
                    }
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]"
                  >
                    <span className="flex items-center gap-2.5">
                      <FolderKanban className="h-4 w-4 text-[#172554]" />
                      <span className="font-medium text-[#0F172A]">{p.name}</span>
                    </span>
                    <span className="text-xs text-[#64748B] tabular-nums">{p.progress}%</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
};
