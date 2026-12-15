import React, { useMemo, useState } from 'react';
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { AccountTier, Customer, CustomerStatus, IndustryId, WorkspaceScope } from '../../types/crm';
import { formatCurrency, formatDate } from '../../utils/format';
import { DataTable, TableColumn } from '../ui/DataTable';
import { IndustryBadge } from '../ui/IndustryBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { SlideDrawer } from '../ui/SlideDrawer';

export const CustomersView: React.FC = () => {
  const {
    customers,
    leads,
    deals,
    projects,
    communications,
    industries,
    workspaceScope,
    setWorkspaceScope,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    userProfile,
    permissions,
    teamMembers,
    activeEmployeeId,
  } = useCrmStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const industryList = Object.values(industries);
  const defaultIndustry: IndustryId =
    workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope;
  const [formIndustry, setFormIndustry] = useState<IndustryId>(defaultIndustry);
  const [formName, setFormName] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formTier, setFormTier] = useState<AccountTier>('Mid-Market');
  const [formStatus, setFormStatus] = useState<CustomerStatus>('Active');
  const [formArr, setFormArr] = useState('300000');
  const [formAssignedTo, setFormAssignedTo] = useState<string>('');
  const [formCustom, setFormCustom] = useState<Record<string, string | number>>({});

  const [editName, setEditName] = useState('');
  const [editIndustry, setEditIndustry] = useState<IndustryId>(defaultIndustry);
  const [editContact, setEditContact] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editTier, setEditTier] = useState<AccountTier>('Mid-Market');
  const [editStatus, setEditStatus] = useState<CustomerStatus>('Active');
  const [editArr, setEditArr] = useState('0');
  const [editAssignedTo, setEditAssignedTo] = useState<string>('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (workspaceScope !== 'all' && c.industry !== workspaceScope) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.primaryContact.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [customers, workspaceScope, statusFilter, search]);

  const selectedCustomer = customers.find((c) => c.id === selectedId) ?? null;

  const columns: TableColumn<Customer>[] = useMemo(
    () => [
      {
        key: 'name',
        label: 'Company Name',
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => <span className="font-semibold text-[#0D1B2A]">{r.name}</span>,
      },
      {
        key: 'industry',
        label: 'Industry',
        sortable: true,
        sortValue: (r) => industries[r.industry]?.name ?? r.industry,
        render: (r) => <IndustryBadge industry={r.industry} compact />,
      },
      {
        key: 'contact',
        label: 'Contact Person',
        sortable: true,
        sortValue: (r) => r.primaryContact,
        render: (r) => <span className="text-sm text-[#1B263B]">{r.primaryContact}</span>,
      },
      {
        key: 'email',
        label: 'Email',
        sortable: true,
        sortValue: (r) => r.email,
        render: (r) => <span className="text-xs text-[#415A77]">{r.email}</span>,
      },
      {
        key: 'phone',
        label: 'Phone',
        sortable: true,
        sortValue: (r) => r.phone,
        render: (r) => <span className="text-xs text-[#1B263B] tabular-nums">{r.phone}</span>,
      },
      {
        key: 'location',
        label: 'Location',
        sortable: true,
        sortValue: (r) => r.location,
        render: (r) => <span className="text-xs text-[#415A77]">{r.location}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (r) => r.status,
        render: (r) => <StatusBadge label={r.status} />,
      },
    ],
    [industries]
  );

  const handleOpenCreate = () => {
    setFormIndustry(workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope);
    setFormAssignedTo(activeEmployeeId || userProfile.id || '');
    setFormCustom({});
    setCreateOpen(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setEditName(customer.name);
    setEditIndustry(customer.industry);
    setEditContact(customer.primaryContact);
    setEditEmail(customer.email);
    setEditPhone(customer.phone);
    setEditLocation(customer.location);
    setEditTier(customer.tier);
    setEditStatus(customer.status);
    setEditArr(String(customer.annualValue));
    setEditAssignedTo(customer.assignedTo ?? customer.userId ?? '');
    setEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !editName.trim() || !editContact.trim()) return;
    const assignedMember = teamMembers.find((m) => m.id === editAssignedTo);
    const patch: Partial<Customer> = {
      name: editName.trim(),
      industry: editIndustry,
      primaryContact: editContact.trim(),
      email: editEmail.trim(),
      phone: editPhone.trim(),
      location: editLocation.trim(),
      tier: editTier,
      status: editStatus,
      annualValue: Number(editArr) || 0,
    };
    if (permissions.canReassignRecords && editAssignedTo) {
      patch.assignedTo = editAssignedTo;
      if (assignedMember) {
        patch.owner = assignedMember.name;
      }
    }
    await updateCustomer(selectedCustomer.id, patch);
    setEditOpen(false);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formContact.trim()) return;
    const assignedMember = teamMembers.find((m) => m.id === formAssignedTo);
    const created = await addCustomer({
      assignedTo: (permissions.canReassignRecords && formAssignedTo) ? formAssignedTo : (activeEmployeeId || null),
      name: formName.trim(),
      industry: formIndustry,
      tier: formTier,
      status: formStatus,
      primaryContact: formContact.trim(),
      email: formEmail.trim() || 'contact@company.in',
      phone: formPhone.trim() || '+91 98000 00000',
      location: formLocation.trim() || 'Bengaluru, KA',
      annualValue: Number(formArr) || 0,
      owner: assignedMember?.name ?? userProfile.name,
      customFields: formCustom,
    });
    setFormName('');
    setFormContact('');
    setFormEmail('');
    setFormPhone('');
    setFormLocation('');
    setFormCustom({});
    setCreateOpen(false);
    if (created) {
      setSelectedId(created.id);
    }
  };

  const activeSchema = industries[formIndustry]?.customFields ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Customers</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Manage customer organizations, primary contacts, and industry account details.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Customer
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="crm-panel flex flex-wrap items-center gap-3 rounded-2xl p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#415A77]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company, contact person, email, or city..."
            className="h-9 w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] pr-3 pl-9 text-xs text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by industry"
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
          aria-label="Filter by customer status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-xs font-semibold text-[#0D1B2A]"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Onboarding">Onboarding</option>
          <option value="Inactive">Inactive</option>
        </select>

        <span className="rounded-full bg-[#D4C4A8]/65 px-2.5 py-1 text-xs font-bold text-[#0D1B2A] tabular-nums">
          {filtered.length} {filtered.length === 1 ? 'customer' : 'customers'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="crm-panel rounded-2xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#0D1B2A]">No customer records found</p>
          <p className="mt-1 text-xs text-[#415A77]">
            Add a customer or adjust active filters.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Customer
          </button>
        </div>
      ) : (
        <DataTable
          caption="Customer accounts directory"
          columns={columns}
          rows={filtered}
          onRowClick={(row) => setSelectedId(row.id)}
        />
      )}

      {/* Customer Detail Slide Drawer */}
      <SlideDrawer
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedId(null)}
        title={selectedCustomer?.name ?? ''}
        subtitle={selectedCustomer ? `${selectedCustomer.tier} • ${selectedCustomer.location}` : ''}
        headerRight={
          selectedCustomer ? <IndustryBadge industry={selectedCustomer.industry} /> : undefined
        }
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/60 p-4">
              <div>
                <div className="text-[11px] font-semibold uppercase text-[#415A77]">
                  Annual Contract Value
                </div>
                <div className="mt-1 text-lg font-bold text-[#0D1B2A] tabular-nums">
                  {formatCurrency(selectedCustomer.annualValue, 'INR')}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-[#415A77]">
                  Customer Status
                </div>
                <select
                  aria-label="Customer status"
                  value={selectedCustomer.status}
                  onChange={(e) =>
                    updateCustomer(selectedCustomer.id, { status: e.target.value as CustomerStatus })
                  }
                  className="mt-1 rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2.5 py-1 text-xs font-semibold text-[#0D1B2A]"
                >
                  <option value="Active">Active</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <section>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#415A77]">
                Contact Details
              </h2>
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-4 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2 text-[#1B263B]">
                  <Building2 className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#0D1B2A]">{selectedCustomer.primaryContact}</strong> (Owner: {selectedCustomer.owner})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#1B263B]">
                  <Mail className="h-3.5 w-3.5 text-[#778D7A]" aria-hidden="true" />
                  <span>{selectedCustomer.email}</span>
                </div>
                <div className="flex items-center gap-2 text-[#1B263B]">
                  <Phone className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
                  <span className="tabular-nums">{selectedCustomer.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-[#1B263B]">
                  <MapPin className="h-3.5 w-3.5 text-[#778D7A]" aria-hidden="true" />
                  <span>
                    {selectedCustomer.location} • Added {formatDate(selectedCustomer.createdAt)}
                  </span>
                </div>
              </div>
            </section>

            <section>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#415A77]">
                {industries[selectedCustomer.industry]?.name ?? selectedCustomer.industry} Custom Fields
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {(industries[selectedCustomer.industry]?.customFields ?? []).map((field) => (
                  <div key={field.key} className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-3">
                    <div className="text-[11px] font-medium text-[#415A77]">{field.label}</div>
                    <div className="mt-1 text-sm font-bold text-[#0D1B2A]">
                      {selectedCustomer.customFields[field.key] ?? '—'}
                      {field.unit && selectedCustomer.customFields[field.key] !== undefined
                        ? ` ${field.unit}`
                        : ''}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#415A77]">
                  Linked Leads
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {leads
                    .filter(
                      (l) =>
                        l.customerId === selectedCustomer.id ||
                        l.convertedCustomerId === selectedCustomer.id
                    )
                    .map((l) => (
                      <li key={l.id} className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-[#0D1B2A]">{l.contactName}</span>
                        <span className="ml-2 shrink-0 font-bold text-[#415A77]">{l.status}</span>
                      </li>
                    ))}
                  {leads.filter(
                    (l) =>
                      l.customerId === selectedCustomer.id ||
                      l.convertedCustomerId === selectedCustomer.id
                  ).length === 0 && (
                    <li className="text-xs text-[#415A77]">No leads linked yet.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#415A77]">
                  Linked Deals
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {deals
                    .filter((d) => d.customerId === selectedCustomer.id)
                    .map((d) => (
                      <li key={d.id} className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-[#0D1B2A]">{d.title}</span>
                        <span className="ml-2 shrink-0 font-bold text-[#415A77] tabular-nums">
                          {formatCurrency(d.value, 'INR')}
                        </span>
                      </li>
                    ))}
                  {deals.filter((d) => d.customerId === selectedCustomer.id).length === 0 && (
                    <li className="text-xs text-[#415A77]">No deals linked yet.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#415A77]">
                  Projects
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {projects
                    .filter((p) => p.customerId === selectedCustomer.id)
                    .map((p) => (
                      <li key={p.id} className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-[#0D1B2A]">{p.name}</span>
                        <span className="ml-2 shrink-0 font-bold text-[#415A77] tabular-nums">
                          {p.progress}%
                        </span>
                      </li>
                    ))}
                  {projects.filter((p) => p.customerId === selectedCustomer.id).length === 0 && (
                    <li className="text-xs text-[#415A77]">No projects linked yet.</li>
                  )}
                </ul>
              </div>
            </section>

            <section>
              <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#415A77]">
                Recent Communication
              </h2>
              <div className="space-y-2">
                {communications
                  .filter((c) => c.customerId === selectedCustomer.id)
                  .map((c) => (
                    <div key={c.id} className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-3 text-xs">
                      <div className="flex items-center justify-between font-semibold text-[#0D1B2A]">
                        <span>
                          {c.channel}: {c.subject}
                        </span>
                        <span className="text-[#415A77]">{c.timestamp}</span>
                      </div>
                      <p className="mt-1 text-[#1B263B]">{c.summary}</p>
                    </div>
                  ))}
                {communications.filter((c) => c.customerId === selectedCustomer.id).length === 0 && (
                  <p className="text-xs text-[#415A77]">No communication logged for this customer yet.</p>
                )}
              </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4C4A8] pt-4">
              <button
                type="button"
                onClick={() => handleOpenEdit(selectedCustomer)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] px-3 py-1.5 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
                Edit Customer
              </button>

              {permissions.canDeleteRecords && (
                <button
                  type="button"
                  onClick={() => {
                    void deleteCustomer(selectedCustomer.id);
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B263B] bg-[#1B263B] px-3 py-1.5 text-xs font-semibold text-[#F4F1DE] hover:bg-[#0D1B2A]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete Customer
                </button>
              )}
            </div>
          </div>
        )}
      </SlideDrawer>

      {/* Add Customer Modal */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Customer"
        subtitle="Enter customer details and industry-specific fields (values in INR)"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Company Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Bharat Solar Pvt Ltd"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Industry *</label>
              <select
                value={formIndustry}
                onChange={(e) => {
                  setFormIndustry(e.target.value as IndustryId);
                  setFormCustom({});
                }}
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
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Contact Person *</label>
              <input
                type="text"
                required
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
                placeholder="Full name"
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
                placeholder="+91 98200 12345"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Location</label>
              <input
                type="text"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                placeholder="City, State"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Customer Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as CustomerStatus)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Active">Active</option>
                <option value="Onboarding">Onboarding</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                Annual Contract Value (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                value={formArr}
                onChange={(e) => setFormArr(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div className={permissions.canReassignRecords && teamMembers.length > 0 ? '' : 'sm:col-span-2'}>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Segment</label>
              <select
                value={formTier}
                onChange={(e) => setFormTier(e.target.value as AccountTier)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="Small Business">Small Business</option>
              </select>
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

          <div className="rounded-xl border border-[#D4C4A8] bg-[#EDE6D3]/60 p-3.5">
            <div className="mb-2.5 text-xs font-bold text-[#0D1B2A]">
              {industries[formIndustry]?.name ?? 'Industry'} Fields
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeSchema.map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-[11px] font-semibold text-[#415A77]">
                    {field.label}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      value={String(formCustom[field.key] ?? '')}
                      onChange={(e) =>
                        setFormCustom((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2.5 py-1.5 text-xs text-[#0D1B2A]"
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type === 'number' ? 'number' : 'text'}
                      value={String(formCustom[field.key] ?? '')}
                      onChange={(e) =>
                        setFormCustom((prev) => ({
                          ...prev,
                          [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-[#D4C4A8] bg-[#FAF8EE] px-2.5 py-1.5 text-xs text-[#0D1B2A] placeholder:text-[#415A77]"
                    />
                  )}
                </div>
              ))}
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
              Save Customer
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Customer Modal */}
      <ModalDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Customer"
        subtitle="Update customer organization details"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Company Name *</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Industry *</label>
              <select
                value={editIndustry}
                onChange={(e) => setEditIndustry(e.target.value as IndustryId)}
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
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Contact Person *</label>
              <input
                type="text"
                required
                value={editContact}
                onChange={(e) => setEditContact(e.target.value)}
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
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Location</label>
              <input
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">
                Annual Contract Value (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                value={editArr}
                onChange={(e) => setEditArr(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as CustomerStatus)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Active">Active</option>
                <option value="Onboarding">Onboarding</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Segment</label>
              <select
                value={editTier}
                onChange={(e) => setEditTier(e.target.value as AccountTier)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="Small Business">Small Business</option>
              </select>
            </div>
            {permissions.canReassignRecords && teamMembers.length > 0 && (
              <div className="sm:col-span-2">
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
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              Update Customer
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
