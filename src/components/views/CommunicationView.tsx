import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { CommChannel } from '../../types/crm';
import { IndustryBadge } from '../ui/IndustryBadge';
import { ModalDialog } from '../ui/ModalDialog';

export const CommunicationView: React.FC = () => {
  const { communications, customers, industries, workspaceScope, addCommunication, userProfile } =
    useCrmStore();

  const [channelFilter, setChannelFilter] = useState<'all' | CommChannel>('all');
  const [search, setSearch] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);

  const [formCustomerId, setFormCustomerId] = useState(customers[0]?.id ?? '');
  const [formChannel, setFormChannel] = useState<CommChannel>('Email');
  const [formSubject, setFormSubject] = useState('');
  const [formSummary, setFormSummary] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return communications.filter((c) => {
      if (workspaceScope !== 'all' && c.industry !== workspaceScope) return false;
      if (channelFilter !== 'all' && c.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        c.subject.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q)
      );
    });
  }, [communications, workspaceScope, channelFilter, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.id === formCustomerId) ?? customers[0];
    if (!customer || !formSubject.trim() || !formSummary.trim()) return;
    await addCommunication({
      channel: formChannel,
      subject: formSubject.trim(),
      customerId: customer.id,
      customerName: customer.name,
      contactName: customer.primaryContact,
      industry: customer.industry,
      summary: formSummary.trim(),
      author: userProfile.name,
    });
    setFormSubject('');
    setFormSummary('');
    setComposeOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Communication</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Log customer emails, phone calls, meetings, and follow-up notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          disabled={customers.length === 0}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] disabled:opacity-50 sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Log Activity
        </button>
      </div>

      <div className="crm-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#415A77]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects, customers, or notes..."
            className="h-9 w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] pr-3 pl-9 text-xs text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none sm:text-sm"
          />
        </div>

        <div className="inline-flex rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-0.5">
          {(['all', 'Email', 'Call', 'Meeting', 'Note'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                channelFilter === ch
                  ? 'bg-[#0D1B2A] text-[#F4F1DE]'
                  : 'text-[#415A77] hover:text-[#0D1B2A]'
              }`}
            >
              {ch === 'all' ? 'All' : ch}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="crm-panel rounded-2xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#0D1B2A]">No communication logs</p>
          <p className="mt-1 text-xs text-[#415A77]">
            Log a call, email, or meeting to keep a record of customer conversations.
          </p>
        </div>
      ) : (
        <div className="crm-panel divide-y divide-[#D4C4A8] rounded-2xl">
          {filtered.map((item) => (
            <article key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#D4C4A8]/70 px-2 py-0.5 font-bold text-[#0D1B2A]">
                      {item.channel}
                    </span>
                    <span className="font-semibold text-[#0D1B2A]">{item.customerName}</span>
                    <span className="text-[#415A77]">· {item.contactName}</span>
                  </div>
                  <h2 className="mt-1.5 text-sm font-bold text-[#0D1B2A]">{item.subject}</h2>
                </div>

                <div className="flex items-center gap-2.5">
                  <IndustryBadge industry={item.industry} compact />
                  <span className="text-xs font-medium text-[#415A77] tabular-nums">{item.timestamp}</span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#1B263B] sm:text-sm">
                {item.summary}
              </p>
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Log Customer Communication"
        subtitle="Record an email, phone call, meeting, or note"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Channel</label>
              <select
                value={formChannel}
                onChange={(e) => setFormChannel(e.target.value as CommChannel)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Email">Email</option>
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Note">Note</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Subject *</label>
              <input
                type="text"
                required
                autoFocus
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Summary *</label>
              <textarea
                rows={3}
                required
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] focus:border-[#415A77] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              Save Log
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
