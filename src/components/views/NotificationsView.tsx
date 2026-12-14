import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryBadge } from '../ui/IndustryBadge';

export const NotificationsView: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveSection,
    setWorkspaceScope,
    workspaceScope,
  } = useCrmStore();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (workspaceScope !== 'all' && n.industry !== 'system' && n.industry !== workspaceScope) {
        return false;
      }
      if (filter === 'unread') return !n.read;
      return true;
    });
  }, [notifications, workspaceScope, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Notifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Workspace alerts from customer additions, lead conversions, and workflow actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                filter === 'all' ? 'bg-[#172554] text-white' : 'text-[#64748B]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                filter === 'unread' ? 'bg-[#172554] text-white' : 'text-[#64748B]'
              }`}
            >
              Unread ({notifications.filter((n) => !n.read).length})
            </button>
          </div>

          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-blue-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#64748B]">
            No notifications to display.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                !n.read ? 'bg-blue-50/35' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                    !n.read
                      ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#0F172A]">{n.title}</h2>
                    {!n.read && (
                      <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-semibold text-white">
                        New
                      </span>
                    )}
                    {n.industry !== 'system' && <IndustryBadge industry={n.industry} compact />}
                  </div>
                  <p className="mt-1 text-xs text-[#64748B] sm:text-sm">{n.message}</p>
                  <div className="mt-1 text-[11px] text-[#94A3B8]">
                    {n.category} • {n.timestamp}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 pl-11 sm:pl-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (n.industry !== 'system') setWorkspaceScope(n.industry);
                    setActiveSection(n.targetSection);
                  }}
                  className="rounded-lg bg-[#172554] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E3A8A]"
                >
                  Open
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
