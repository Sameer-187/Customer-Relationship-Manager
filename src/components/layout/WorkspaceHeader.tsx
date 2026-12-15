import React, { useEffect, useState } from 'react';
import { Bell, Loader2, Menu, Search } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { NavSection } from '../../types/crm';

interface WorkspaceHeaderProps {
  onOpenMobileDrawer: () => void;
  mobileDrawerOpen: boolean;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  customers: 'Customers',
  leads: 'Leads',
  pipeline: 'Sales Pipeline',
  projects: 'Projects',
  tasks: 'Tasks',
  communication: 'Communication',
  workspaces: 'Industry Workspaces',
  'manage-industries': 'Manage Industries',
  analytics: 'Reports & Analytics',
  notifications: 'Notifications',
  'user-management': 'User Management',
  settings: 'Settings',
};

function positionFallbackPopover(trigger: HTMLElement | null, popover: HTMLElement) {
  if (!trigger || CSS.supports('position-area', 'block-end')) return;
  const triggerRect = trigger.getBoundingClientRect();
  const popRect = popover.getBoundingClientRect();
  let top = triggerRect.bottom + 8;
  if (top + popRect.height > window.innerHeight - 8) {
    top = Math.max(8, triggerRect.top - popRect.height - 8);
  }
  const left = Math.max(8, Math.min(triggerRect.right - popRect.width, window.innerWidth - popRect.width - 8));
  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;
  popover.style.right = 'auto';
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  onOpenMobileDrawer,
  mobileDrawerOpen,
}) => {
  const {
    activeSection,
    setActiveSection,
    setCommandOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    industries,
    focusedIndustry,
    isSyncing,
  } = useCrmStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  useEffect(() => {
    const el = document.getElementById('workspace-notifications-popover');
    if (!el) return;
    const onToggle = (e: Event) => {
      const evt = e as ToggleEvent;
      if (evt.newState === 'open') {
        setNotifOpen(true);
        positionFallbackPopover(document.getElementById('workspace-notifications-trigger'), el);
      } else {
        setNotifOpen(false);
      }
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  const hideNotifications = () => {
    const el = document.getElementById('workspace-notifications-popover') as
      | (HTMLElement & { hidePopover?: () => void })
      | null;
    el?.hidePopover?.();
  };

  const activeIndustryName = industries[focusedIndustry]?.shortName;

  return (
    <header className="sticky top-0 z-20 border-b border-[#D4C4A8] bg-[#F4F1DE]/95 px-4 py-3 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3">
        {/* Left: Mobile Drawer Trigger + Mobile Brand / Desktop Contextual Breadcrumb */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileDrawer}
            aria-label="Menu"
            aria-expanded={mobileDrawerOpen}
            aria-controls="mobile-navigation-drawer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] text-[#0D1B2A] shadow-xs transition-colors hover:border-[#415A77] hover:bg-[#D4C4A8]/40 focus-visible:outline-2 focus-visible:outline-[#415A77] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D1B2A] text-xs font-bold text-[#F4F1DE]"
            >
              CR
            </span>
            <span className="truncate text-sm font-semibold text-[#0D1B2A]">
              Customer Relationship Manager
            </span>
          </div>

          <div className="hidden items-center gap-2 text-xs text-[#415A77] lg:flex">
            <span className="font-medium">Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0D1B2A]">
              {SECTION_TITLES[activeSection]}
              {activeSection === 'workspaces' && activeIndustryName
                ? ` · ${activeIndustryName}`
                : ''}
            </span>
          </div>
        </div>

        {/* Right: Sync Badge, Quick Search & Notifications */}
        <div className="flex shrink-0 items-center gap-2">
          {isSyncing && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4C4A8] bg-[#EDE6D3] px-2.5 py-1 text-[11px] font-semibold text-[#1B263B]">
              <Loader2 className="h-3 w-3 animate-spin text-[#415A77]" aria-hidden="true" />
              <span className="hidden sm:inline">Saving…</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Global search (Ctrl + K)"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] px-3 text-xs font-medium text-[#1B263B] shadow-xs transition-all hover:border-[#415A77] hover:bg-[#D4C4A8]/35 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#415A77]"
          >
            <Search className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
            <span className="hidden sm:inline">Search CRM...</span>
            <kbd className="hidden rounded border border-[#D4C4A8] bg-[#F4F1DE] px-1.5 py-0.5 text-[10px] font-semibold text-[#415A77] md:inline">
              ⌘K
            </kbd>
          </button>

          <button
            id="workspace-notifications-trigger"
            type="button"
            {...({ popoverTarget: 'workspace-notifications-popover' } as Record<string, string>)}
            aria-label={`Notifications (${unreadCount} unread)`}
            aria-expanded={notifOpen}
            aria-controls="workspace-notifications-popover"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4C4A8] bg-[#FAF8EE] text-[#0D1B2A] shadow-xs transition-all hover:border-[#415A77] hover:bg-[#D4C4A8]/35 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#415A77]"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#415A77] ring-2 ring-[#FAF8EE]"
              />
            )}
          </button>

          <div
            id="workspace-notifications-popover"
            {...({ popover: 'auto' } as Record<string, string>)}
            className="anchored-popover w-80 max-w-[92vw] rounded-2xl border border-[#D4C4A8] bg-[#FAF8EE] p-0 text-[#0D1B2A] shadow-[0_14px_34px_rgba(13,27,42,0.16)]"
          >
            <div className="flex items-center justify-between border-b border-[#D4C4A8] px-4 py-3">
              <span className="text-xs font-semibold text-[#0D1B2A]">
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs font-semibold text-[#415A77] hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-72 divide-y divide-[#D4C4A8]/70 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-[#415A77]">
                  No notifications yet.
                </p>
              ) : (
                notifications.slice(0, 4).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setActiveSection(n.targetSection);
                      hideNotifications();
                    }}
                    className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[#D4C4A8]/30 ${
                      !n.read ? 'bg-[#D4C4A8]/25' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0D1B2A]">{n.title}</span>
                      {!n.read && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#415A77]" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#1B263B]">{n.message}</p>
                    <span className="mt-1 block text-[11px] text-[#415A77]">{n.timestamp}</span>
                  </button>
                ))
              )}
            </div>
            <div className="border-t border-[#D4C4A8] px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setActiveSection('notifications');
                  hideNotifications();
                }}
                className="w-full rounded-lg py-1.5 text-center text-xs font-semibold text-[#415A77] hover:bg-[#D4C4A8]/35"
              >
                View all notifications
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
