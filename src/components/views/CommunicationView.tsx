import React, { useMemo, useState } from 'react';
import { FileText, Mail, Phone, Plus, Search, Video } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { CommChannel } from '../../types/crm';
import { IndustryBadge } from '../ui/IndustryBadge';
import { ModalDialog } from '../ui/ModalDialog';

const CHANNEL_ICON: Record<CommChannel, React.ComponentType<{ className?: string }>> = {
  Email: Mail,
  Call: Phone,
  Meeting: Video,
  Note: FileText,
};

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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.id === formCustomerId) ?? customers[0];
    if (!customer || !formSubject.trim() || !formSummary.trim()) return;
    addCommunication({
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
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Communication</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Log customer emails, phone calls, meetings, and follow-up notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          disabled={customers.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Log Activity
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects, customers, or notes..."
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pr-3 pl-9 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {(['all', 'Email', 'Call', 'Meeting', 'Note'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                channelFilter === ch
                  ? 'bg-[#172554] text-white'
                  : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {ch === 'all' ? 'All Channels' : ch}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No communication logs yet.</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Log a call, email, or meeting to keep a record of customer conversations.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const Icon = CHANNEL_ICON[item.channel];
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#172554] ring-1 ring-[#E2E8F0]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-[#0F172A]">{item.subject}</h2>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span className="font-medium text-[#0F172A]">{item.customerName}</span>
                        <span>• {item.contactName}</span>
                        <span>• Logged by {item.author}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <IndustryBadge industry={item.industry} compact />
                    <span className="text-xs text-[#94A3B8] tabular-nums">{item.timestamp}</span>
                  </div>
                </div>
                <p className="mt-3 border-t border-[#F1F5F9] pt-2.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
                  {item.summary}
                </p>
              </article>
            );
          })}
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
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Channel</label>
              <select
                value={formChannel}
                onChange={(e) => setFormChannel(e.target.value as CommChannel)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
              >
                <option value="Email">Email</option>
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Note">Note</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Subject *</label>
              <input
                type="text"
                required
                autoFocus
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#0F172A]">Summary *</label>
              <textarea
                rows={3}
                required
                value={formSummary}
                onChange={(e) => setFormSummary(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#0F172A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Save Log
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
