import React, { useMemo, useState } from 'react';
import { ArrowRightCircle, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryId, Lead, LeadStatus, WorkspaceScope } from '../../types/crm';
import { formatCurrency } from '../../utils/format';
import { DataTable, TableColumn } from '../ui/DataTable';
import { IndustryBadge } from '../ui/IndustryBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';

export const LeadsView: React.FC = () => {
  const {
    leads,
    customers,
    industries,
    workspaceScope,
    setWorkspaceScope,
    addLead,
    updateLead,
    deleteLead,
    convertLead,
    userProfile,
    permissions,
    teamMembers,
    activeEmployeeId,
  } = useCrmStore();

  const industryList = Object.values(industries);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  const [formCompany, setFormCompany] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formIndustry, setFormIndustry] = useState<IndustryId>(
    workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope
  );
  const [formSource, setFormSource] = useState<Lead['source']>('Website');
  const [formValue, setFormValue] = useState('250000');
  const [formNotes, setFormNotes] = useState('');
  const [formCustomerId, setFormCustomerId] = useState('');
  const [formAssignedTo, setFormAssignedTo] = useState('');

  const [editCompany, setEditCompany] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSource, setEditSource] = useState<Lead['source']>('Website');
  const [editStatus, setEditStatus] = useState<LeadStatus>('New');
  const [editValue, setEditValue] = useState('0');
  const [editNotes, setEditNotes] = useState('');
  const [editCustomerId, setEditCustomerId] = useState('');
  const [editAssignedTo, setEditAssignedTo] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (workspaceScope !== 'all' && l.industry !== workspaceScope) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.company.toLowerCase().includes(q) ||
        l.contactName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q)
      );
    });
  }, [leads, workspaceScope, statusFilter, search]);

  const columns: TableColumn<Lead>[] = useMemo(
    () => [
      {
        key: 'contactName',
        label: 'Lead Name',
        sortable: true,
        sortValue: (r) => r.contactName,
        render: (r) => <span className="font-semibold text-[#0D1B2A]">{r.contactName}</span>,
      },
      {
        key: 'company',
        label: 'Company / Customer',
        sortable: true,
        sortValue: (r) => r.company,
        render: (r) => (
          <div>
            <div className="text-sm text-[#1B263B]">{r.company}</div>
            {r.customerName && (
              <div className="text-[11px] font-medium text-[#415A77]">
                Linked: {r.customerName}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'contactDetails',
        label: 'Contact',
        sortable: true,
        sortValue: (r) => r.email,
        render: (r) => (
          <div>
            <div className="text-xs text-[#1B263B]">{r.email}</div>
            <div className="text-[11px] text-[#415A77] tabular-nums">{r.phone}</div>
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
        key: 'source',
        label: 'Source',
        sortable: true,
        sortValue: (r) => r.source,
        render: (r) => <span className="text-xs text-[#415A77]">{r.source}</span>,
      },
      {
        key: 'value',
        label: 'Est. Value (INR)',
        type: 'number',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.estimatedValue,
        render: (r) => (
          <span className="font-bold text-[#0D1B2A] tabular-nums">
            {formatCurrency(r.estimatedValue, 'INR')}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (r) => r.status,
        render: (r) => (
          <div onClick={(e) => e.stopPropagation()}>
            {r.status === 'Converted' ? (
              <StatusBadge label="Converted" />
            ) : (
              <select
                aria-label={`Change status for ${r.company}`}
                value={r.status}
                onChange={(e) => updateLead(r.id, { status: e.target.value as LeadStatus })}
                className="rounded-lg border border-[#D4C4A8] bg-[#F4F1DE] px-2 py-1 text-xs font-semibold text-[#0D1B2A]"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Proposal">Proposal</option>
                <option value="Disqualified">Disqualified</option>
              </select>
            )}
          </div>
        ),
      },
      {
        key: 'action',
        label: 'Action',
        align: 'right',
        render: (r) => (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => openEditLead(r)}
              aria-label={`Edit lead ${r.company}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4C4A8] bg-[#EDE6D3] px-2 py-1 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77]"
            >
              <Pencil className="h-3 w-3 text-[#415A77]" aria-hidden="true" />
              Edit
            </button>

            {r.status === 'Converted' ? (
              <span className="px-1.5 text-xs font-bold text-[#415A77]">Converted</span>
            ) : (
              <button
                type="button"
                onClick={() => void convertLead(r.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#778D7A]/25 px-2.5 py-1 text-xs font-semibold text-[#0D1B2A] transition-colors hover:bg-[#778D7A]/45"
              >
                <ArrowRightCircle className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
                Convert
              </button>
            )}

            {permissions.canDeleteRecords && (
              <button
                type="button"
                onClick={() => setDeleteTarget(r)}
                aria-label={`Delete lead ${r.company}`}
                title={`Delete ${r.company}`}
                className="inline-flex items-center rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] p-1.5 text-[#1B263B] hover:border-[#0D1B2A] hover:bg-[#1B263B] hover:text-[#F4F1DE]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        ),
      },
    ],
    [industries, updateLead, convertLead, permissions.canDeleteRecords]
  );

  const openEditLead = (lead: Lead) => {
    setEditingLead(lead);
    setEditCompany(lead.company);
    setEditContact(lead.contactName);
    setEditEmail(lead.email);
    setEditPhone(lead.phone);
    setEditSource(lead.source);
    setEditStatus(lead.status);
    setEditValue(String(lead.estimatedValue));
    setEditNotes(lead.notes);
    setEditCustomerId(lead.customerId ?? '');
    setEditAssignedTo(lead.assignedTo ?? lead.userId ?? '');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead || !editCompany.trim() || !editContact.trim()) return;
    const assignedMember = teamMembers.find((m) => m.id === editAssignedTo);
    const linkedCustomer = customers.find((c) => c.id === editCustomerId);
    const patch: Partial<Lead> = {
      company: editCompany.trim(),
      contactName: editContact.trim(),
      email: editEmail.trim(),
      phone: editPhone.trim(),
      source: editSource,
      status: editStatus,
      estimatedValue: Number(editValue) || 0,
      notes: editNotes.trim(),
      customerId: linkedCustomer?.id,
      customerName: linkedCustomer?.name,
    };
    if (permissions.canReassignRecords && editAssignedTo) {
      patch.assignedTo = editAssignedTo;
      if (assignedMember) {
        patch.owner = assignedMember.name;
      }
    }
    await updateLead(editingLead.id, patch);
    setEditingLead(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCompany.trim() || !formContact.trim()) return;
    const assignedMember = teamMembers.find((m) => m.id === formAssignedTo);
    const linkedCustomer = customers.find((c) => c.id === formCustomerId);
    await addLead({
      assignedTo: (permissions.canReassignRecords && formAssignedTo) ? formAssignedTo : (activeEmployeeId || null),
      customerId: linkedCustomer?.id,
      customerName: linkedCustomer?.name,
      company: formCompany.trim(),
      contactName: formContact.trim(),
      email: formEmail.trim() || 'lead@company.in',
      phone: formPhone.trim() || '+91 98100 00000',
      industry: formIndustry,
      source: formSource,
      status: 'New',
      estimatedValue: Number(formValue) || 0,
      owner: assignedMember?.name ?? userProfile.name,
      notes: formNotes.trim(),
      customFields: {},
    });
    setFormCompany('');
    setFormContact('');
    setFormEmail('');
    setFormPhone('');
    setFormNotes('');
    setFormCustomerId('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Leads</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Track incoming enquiries and convert qualified leads into Customers and Pipeline Deals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormIndustry(workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope);
            setFormAssignedTo(activeEmployeeId || userProfile.id || '');
            setFormCustomerId('');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#778D7A] px-4 py-2 text-xs font-semibold text-[#0D1B2A] shadow-xs transition-all hover:opacity-90 active:scale-[0.98] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Lead
        </button>
      </div>

      <div className="crm-panel flex flex-wrap items-center gap-3 rounded-2xl p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#415A77]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by name, company, or email..."
            className="h-9 w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] pr-3 pl-9 text-xs text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none sm:text-sm"
          />
        </div>
        <select
          aria-label="Filter leads by industry"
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
          aria-label="Filter leads by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-xs font-semibold text-[#0D1B2A]"
        >
          <option value="all">All Statuses</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Qualified">Qualified</option>
          <option value="Proposal">Proposal</option>
          <option value="Converted">Converted</option>
        </select>
        <span className="rounded-full bg-[#D4C4A8]/65 px-2.5 py-1 text-xs font-bold text-[#0D1B2A] tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'lead' : 'leads'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="crm-panel rounded-2xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#0D1B2A]">No lead records found</p>
          <p className="mt-1 text-xs text-[#415A77]">
            Add a lead or adjust active filters to view sales opportunities.
          </p>
        </div>
      ) : (
        <DataTable caption="Sales leads queue" columns={columns} rows={filtered} />
      )}

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Lead"
        subtitle="Estimated deal value is recorded in Indian Rupees (INR)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Lead Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
                placeholder="Contact full name"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Company *</label>
              <input
                type="text"
                required
                value={formCompany}
                onChange={(e) => setFormCompany(e.target.value)}
                placeholder="Organization name"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Email</label>
              <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="name@company.in"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Phone Number</label>
              <input
                type="tel"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="+91 98000 12345"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Industry *</label>
              <select
                value={formIndustry}
                onChange={(e) => setFormIndustry(e.target.value as IndustryId)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              >
                {industryList.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Lead Source</label>
              <select
                value={formSource}
                onChange={(e) => setFormSource(e.target.value as Lead['source'])}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              >
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Event">Event</option>
                <option value="Outbound">Outbound</option>
                <option value="Partner">Partner</option>
              </select>
            </div>
            <div className={permissions.canReassignRecords && teamMembers.length > 0 ? '' : 'sm:col-span-2'}>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                Estimated Deal Value (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                value={formValue}
                onChange={(e) => setFormValue(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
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
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                Associated Customer (Optional)
              </label>
              <select
                value={formCustomerId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setFormCustomerId(cid);
                  const cust = customers.find((c) => c.id === cid);
                  if (cust) {
                    if (!formCompany.trim()) setFormCompany(cust.name);
                    setFormIndustry(cust.industry);
                  }
                }}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="">None (New prospect)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({industries[c.industry]?.shortName ?? c.industry})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Notes</label>
              <textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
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
              Save Lead
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Lead Modal */}
      <ModalDialog
        open={Boolean(editingLead)}
        onClose={() => setEditingLead(null)}
        title="Edit Lead"
        subtitle="Update lead contact, status, or assignment"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Lead Name *</label>
              <input
                type="text"
                required
                value={editContact}
                onChange={(e) => setEditContact(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Company *</label>
              <input
                type="text"
                required
                value={editCompany}
                onChange={(e) => setEditCompany(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Email</label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Phone</label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Source</label>
              <select
                value={editSource}
                onChange={(e) => setEditSource(e.target.value as Lead['source'])}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="Event">Event</option>
                <option value="Outbound">Outbound</option>
                <option value="Partner">Partner</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Proposal">Proposal</option>
                <option value="Converted">Converted</option>
                <option value="Disqualified">Disqualified</option>
              </select>
            </div>
            <div className={permissions.canReassignRecords && teamMembers.length > 0 ? '' : 'sm:col-span-2'}>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                Estimated Deal Value (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            {permissions.canReassignRecords && teamMembers.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                  Assigned Owner
                </label>
                <select
                  value={editAssignedTo}
                  onChange={(e) => setEditAssignedTo(e.target.value)}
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
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                Associated Customer (Optional)
              </label>
              <select
                value={editCustomerId}
                onChange={(e) => setEditCustomerId(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="">None (New prospect)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({industries[c.industry]?.shortName ?? c.industry})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Notes</label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setEditingLead(null)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              Update Lead
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Admin Delete Lead Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Lead"
        subtitle="Confirm permanent removal of this lead record"
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#1B263B]">
              Are you sure you want to delete lead{' '}
              <strong className="text-[#0D1B2A]">{deleteTarget.company}</strong> ({deleteTarget.contactName})?
            </p>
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
                  void deleteLead(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-[#0D1B2A] px-4 py-2 text-xs font-semibold text-[#F4F1DE] hover:bg-[#1B263B]"
              >
                Delete Lead
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
