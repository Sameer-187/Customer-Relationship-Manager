import React, { useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';

export const NotificationsView: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveSection,
    setWorkspaceScope,
  } = useCrmStore();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filtered = useMemo(() => {
    return notifications.filter((n) => (filter === 'unread' ? !n.read : true));
  }, [notifications, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Notifications</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Alerts from customer updates, lead conversions, and workflow events.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] p-0.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === 'all' ? 'bg-[#0D1B2A] text-[#F4F1DE]' : 'text-[#415A77]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === 'unread' ? 'bg-[#0D1B2A] text-[#F4F1DE]' : 'text-[#415A77]'
              }`}
            >
              Unread ({notifications.filter((n) => !n.read).length})
            </button>
          </div>

          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4C4A8] bg-[#EDE6D3] px-3 py-1.5 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77]"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
            Mark all read
          </button>
        </div>
      </div>

      <div className="crm-panel divide-y divide-[#D4C4A8] rounded-2xl">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#415A77]">
            No notifications to display.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                !n.read ? 'bg-[#D4C4A8]/25' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    !n.read ? 'bg-[#415A77]' : 'bg-[#D4C4A8]'
                  }`}
                />
                <div>
                  <h2 className="text-sm font-bold text-[#0D1B2A]">{n.title}</h2>
                  <p className="mt-0.5 text-xs text-[#1B263B] sm:text-sm">{n.message}</p>
                  <div className="mt-1 text-[11px] font-medium text-[#415A77]">
                    {n.category} · {n.timestamp}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 pl-5 sm:pl-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-2.5 py-1.5 text-xs font-semibold text-[#0D1B2A] hover:border-[#415A77]"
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
                  className="rounded-xl bg-[#415A77] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B263B]"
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
