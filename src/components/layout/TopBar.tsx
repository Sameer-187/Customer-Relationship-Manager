import React, { useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Globe2,
  HelpCircle,
  Menu,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_LIST } from '../../data/industries';
import { IndustryId, WorkspaceScope } from '../../types/crm';
import { IndustryIcon } from '../ui/IndustryBadge';

export const TopBar: React.FC<{ onOpenMobileSidebar: () => void }> = ({ onOpenMobileSidebar }) => {
  const {
    workspaceScope,
    setWorkspaceScope,
    setCommandOpen,
    setHelpOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveSection,
    userProfile,
    customers,
  } = useCrmStore();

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

  const handleScopeChange = (value: string) => {
    setWorkspaceScope(value as WorkspaceScope);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 lg:px-6">
      {/* Left: Mobile Trigger + Global Search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="inline-flex rounded-lg border border-[#E2E8F0] p-2 text-[#0F172A] hover:bg-[#F8FAFC] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex min-w-0 w-full max-w-md items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#64748B] transition-colors hover:border-[#CBD5E1] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#2563EB]"
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <Search className="h-4 w-4 shrink-0 text-[#64748B]" />
            <span className="truncate">Search accounts, leads, deals, projects...</span>
          </span>
          <kbd className="hidden shrink-0 whitespace-nowrap rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] lg:inline-block">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Industry Selector + Actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* Industry Workspace Selector */}
        <div className="relative flex items-center">
          <label htmlFor="industry-workspace-select" className="sr-only">
            Industry workspace selector
          </label>
          <span className="pointer-events-none absolute left-2.5 flex items-center text-[#172554]">
            {workspaceScope === 'all' ? (
              <Globe2 className="h-3.5 w-3.5" />
            ) : (
              <IndustryIcon industry={workspaceScope as IndustryId} className="h-3.5 w-3.5" />
            )}
          </span>
          <select
            id="industry-workspace-select"
            value={workspaceScope}
            onChange={(e) => handleScopeChange(e.target.value)}
            style={{ appearance: 'none', WebkitAppearance: 'none' }}
            className="h-9 appearance-none rounded-lg border border-[#E2E8F0] bg-white pr-8 pl-8 text-xs font-medium text-[#0F172A] shadow-2xs transition-colors hover:border-[#2563EB]/50 focus-visible:outline-2 focus-visible:outline-[#2563EB] sm:text-sm"
          >
            <option value="all">All Industries ({customers.length})</option>
            {INDUSTRY_LIST.map((ind) => {
              const count = customers.filter((c) => c.industry === ind.id).length;
              return (
                <option key={ind.id} value={ind.id}>
                  {ind.name} ({count})
                </option>
              );
            })}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#64748B]" />
        </div>

        {/* Notifications Popover Trigger */}
        <button
          type="button"
          {...({ popoverTarget: 'topbar-notifications-popover' } as Record<string, string>)}
          aria-label={`Notifications (${unreadCount} unread)`}
          style={{ anchorName: '--notif-btn' } as React.CSSProperties}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-semibold text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Notifications Popover Panel */}
        <div
          id="topbar-notifications-popover"
          {...({ popover: 'auto' } as Record<string, string>)}
          style={{ positionAnchor: '--notif-btn' } as React.CSSProperties}
          className="anchored-popover w-80 max-w-[92vw] rounded-xl border border-[#E2E8F0] bg-white p-0 text-[#0F172A] shadow-lg sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">Notifications</h2>
              <p className="text-[11px] text-[#64748B]">{unreadCount} unread alerts</p>
            </div>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </div>
          <div className="max-h-72 divide-y divide-[#E2E8F0] overflow-y-auto">
            {notifications.slice(0, 5).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  setActiveSection(n.targetSection);
                  (document.getElementById('topbar-notifications-popover') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.();
                }}
                className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] ${
                  !n.read ? 'bg-blue-50/35' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">{n.title}</span>
                  {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />}
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs text-[#64748B]">{n.message}</p>
                <span className="mt-1 block text-[11px] text-[#94A3B8]">{n.timestamp}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-[#E2E8F0] px-4 py-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveSection('notifications');
                (document.getElementById('topbar-notifications-popover') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.();
              }}
              className="w-full rounded-md py-1 text-center text-xs font-medium text-[#2563EB] hover:bg-blue-50"
            >
              View all notifications
            </button>
          </div>
        </div>

        {/* Help & Support */}
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-label="Help and support"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* User Profile & Settings Trigger */}
        <button
          type="button"
          {...({ popoverTarget: 'topbar-profile-popover' } as Record<string, string>)}
          style={{ anchorName: '--profile-btn' } as React.CSSProperties}
          className="flex h-9 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-left transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#172554] text-[11px] font-semibold text-white">
            {userProfile.name
              .split(' ')
              .map((p) => p[0])
              .join('')}
          </span>
          <span className="hidden text-xs font-medium text-[#0F172A] md:block">
            {userProfile.name}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
        </button>

        {/* User Profile & Settings Button-Group Popover */}
        <div
          id="topbar-profile-popover"
          {...({ popover: 'auto' } as Record<string, string>)}
          style={{ positionAnchor: '--profile-btn' } as React.CSSProperties}
          className="anchored-popover w-64 rounded-xl border border-[#E2E8F0] bg-white p-2 text-[#0F172A] shadow-lg"
        >
          <div className="border-b border-[#E2E8F0] px-2.5 py-2">
            <div className="text-xs font-semibold text-[#0F172A]">{userProfile.name}</div>
            <div className="text-[11px] text-[#64748B]">{userProfile.role}</div>
            <div className="mt-0.5 truncate text-[11px] text-[#64748B]">{userProfile.email}</div>
          </div>
          <div className="mt-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setActiveSection('settings');
                (document.getElementById('topbar-profile-popover') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <User className="h-3.5 w-3.5 text-[#64748B]" />
              User Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('settings');
                (document.getElementById('topbar-profile-popover') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Settings className="h-3.5 w-3.5 text-[#64748B]" />
              User & Workspace Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setHelpOpen(true);
                (document.getElementById('topbar-profile-popover') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#64748B]" />
              Help & Documentation
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
