import React, { useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  CheckCheck,
  ChevronDown,
  Globe2,
  HelpCircle,
  Menu,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { INDUSTRY_LIST } from '../../data/industries';
import { IndustryId, NavSection, WorkspaceScope } from '../../types/crm';
import { IndustryIcon } from '../ui/IndustryBadge';

interface NavLinkItem {
  id: NavSection;
  label: string;
}

const CORE_4_ITEMS: NavLinkItem[] = [
  { id: 'dashboard', label: 'Main Dashboard' },
  { id: 'workspaces', label: 'Industry Workspaces' },
  { id: 'customers', label: 'Customers' },
  { id: 'leads', label: 'Leads' },
];

const PIPELINE_ITEM: NavLinkItem = { id: 'pipeline', label: 'Sales Pipeline' };

const SECONDARY_4_ITEMS: NavLinkItem[] = [
  { id: 'projects', label: 'Projects' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'communication', label: 'Communication' },
  { id: 'analytics', label: 'Reports & Analytics' },
];

const ALL_NAV_ITEMS: NavLinkItem[] = [...CORE_4_ITEMS, PIPELINE_ITEM, ...SECONDARY_4_ITEMS];

export const TopBar: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    workspaceScope,
    setWorkspaceScope,
    setCommandOpen,
    setHelpOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    userProfile,
    customers,
    tasks,
  } = useCrmStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreExpanded, setMoreExpanded] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const openTasksCount = tasks.filter((t) => t.status !== 'Done').length;
  const isOverflowActive =
    activeSection === 'projects' ||
    activeSection === 'tasks' ||
    activeSection === 'communication' ||
    activeSection === 'analytics';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  useEffect(() => {
    const el = document.getElementById('nav-more-popover');
    if (!el) return;
    const onToggle = (e: Event) => {
      const toggleEvt = e as ToggleEvent;
      setMoreExpanded(toggleEvt.newState === 'open');
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  const hidePopoverById = (id: string) => {
    const el = document.getElementById(id) as (HTMLElement & { hidePopover?: () => void }) | null;
    el?.hidePopover?.();
  };

  const navigateTo = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    hidePopoverById('nav-more-popover');
  };

  const handleScopeChange = (value: string) => {
    setWorkspaceScope(value as WorkspaceScope);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5">
          {/* LEFT: Mobile Hamburger + CRM Logo & Application Name */}
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#172554] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#2563EB] sm:h-9 sm:w-9 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-2xs">
                <Briefcase className="h-4 w-4" />
              </div>
              <span className="max-w-[132px] text-[12px] font-semibold leading-tight tracking-tight text-[#172554] sm:max-w-[152px]">
                Customer Relationship Manager
              </span>
            </button>
          </div>

          {/* CENTER: Horizontal Enterprise Navigation */}
          <nav aria-label="Primary" className="hidden shrink-0 items-center lg:flex">
            <ul className="flex items-center gap-0.5">
              {/* First 4 Items: always visible inline on lg+ */}
              {CORE_4_ITEMS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <li key={item.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative inline-flex h-16 items-center px-1.5 text-[12.5px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] xl:px-2 ${
                        active
                          ? 'font-semibold text-[#2563EB]'
                          : 'font-medium text-[#172554] hover:text-[#2563EB]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-t-full bg-[#2563EB]"
                        />
                      )}
                    </button>
                  </li>
                );
              })}

              {/* Sales Pipeline: inline on >=1180px */}
              <li className="hidden shrink-0 min-[1180px]:block">
                <button
                  type="button"
                  onClick={() => navigateTo(PIPELINE_ITEM.id)}
                  aria-current={activeSection === PIPELINE_ITEM.id ? 'page' : undefined}
                  className={`relative inline-flex h-16 items-center px-1.5 text-[12.5px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] xl:px-2 ${
                    activeSection === PIPELINE_ITEM.id
                      ? 'font-semibold text-[#2563EB]'
                      : 'font-medium text-[#172554] hover:text-[#2563EB]'
                  }`}
                >
                  <span>{PIPELINE_ITEM.label}</span>
                  {activeSection === PIPELINE_ITEM.id && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-t-full bg-[#2563EB]"
                    />
                  )}
                </button>
              </li>

              {/* Secondary 4 Items: inline on 1380px+ */}
              {SECONDARY_4_ITEMS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <li key={item.id} className="hidden shrink-0 min-[1380px]:block">
                    <button
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative inline-flex h-16 items-center gap-1 px-1.5 text-[12.5px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] xl:px-2 ${
                        active
                          ? 'font-semibold text-[#2563EB]'
                          : 'font-medium text-[#172554] hover:text-[#2563EB]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-t-full bg-[#2563EB]"
                        />
                      )}
                    </button>
                  </li>
                );
              })}

              {/* Overflow Dropdown on 1024px - 1379px to prevent any overlap */}
              <li className="relative shrink-0 min-[1380px]:hidden">
                <button
                  type="button"
                  {...({ popoverTarget: 'nav-more-popover' } as Record<string, string>)}
                  aria-expanded={moreExpanded}
                  aria-controls="nav-more-popover"
                  style={{ anchorName: '--nav-more-btn' } as React.CSSProperties}
                  className={`relative inline-flex h-16 items-center gap-1 px-2 text-[12.5px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isOverflowActive || activeSection === 'pipeline'
                      ? 'font-semibold text-[#2563EB]'
                      : 'font-medium text-[#172554] hover:text-[#2563EB]'
                  }`}
                >
                  <span>More</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  {(isOverflowActive || activeSection === 'pipeline') && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-t-full bg-[#2563EB]"
                    />
                  )}
                </button>

                <ul
                  id="nav-more-popover"
                  {...({ popover: 'auto' } as Record<string, string>)}
                  style={{ positionAnchor: '--nav-more-btn' } as React.CSSProperties}
                  className="nav-dropdown-popover w-56 rounded-xl border border-[#E2E8F0] bg-white p-1.5 text-[#0F172A] shadow-lg"
                >
                  <li className="min-[1180px]:hidden">
                    <button
                      type="button"
                      onClick={() => navigateTo('pipeline')}
                      aria-current={activeSection === 'pipeline' ? 'page' : undefined}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                        activeSection === 'pipeline'
                          ? 'bg-blue-50 font-semibold text-[#2563EB]'
                          : 'font-medium text-[#172554] hover:bg-[#F8FAFC] hover:text-[#2563EB]'
                      }`}
                    >
                      <span>Sales Pipeline</span>
                    </button>
                  </li>
                  {SECONDARY_4_ITEMS.map((item) => {
                    const active = activeSection === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => navigateTo(item.id)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                            active
                              ? 'bg-blue-50 font-semibold text-[#2563EB]'
                              : 'font-medium text-[#172554] hover:bg-[#F8FAFC] hover:text-[#2563EB]'
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.id === 'tasks' && openTasksCount > 0 && (
                            <span className="rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-semibold text-[#172554] tabular-nums">
                              {openTasksCount}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            </ul>
          </nav>

          {/* RIGHT: Search + Industry Selector + Notifications + Help + User Profile Dropdown */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Global search (Ctrl K)"
              title="Search (Ctrl + K)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#172554] transition-colors hover:border-[#CBD5E1] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#2563EB] sm:h-9 sm:w-9"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Industry Workspace Selector */}
            <div className="relative hidden items-center sm:flex">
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
                className="h-9 max-w-[140px] appearance-none truncate rounded-lg border border-[#E2E8F0] bg-white pr-6 pl-7 text-xs font-medium text-[#172554] shadow-2xs transition-colors hover:border-[#2563EB]/50 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <option value="all">All Industries ({customers.length})</option>
                {INDUSTRY_LIST.map((ind) => {
                  const count = customers.filter((c) => c.industry === ind.id).length;
                  return (
                    <option key={ind.id} value={ind.id}>
                      {ind.shortName} ({count})
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#64748B]" />
            </div>

            {/* Notifications Popover Trigger */}
            <button
              type="button"
              {...({ popoverTarget: 'topbar-notifications-popover' } as Record<string, string>)}
              aria-label={`Notifications (${unreadCount} unread)`}
              style={{ anchorName: '--notif-btn' } as React.CSSProperties}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#172554] transition-colors hover:bg-[#F8FAFC] hover:text-[#2563EB] focus-visible:outline-2 focus-visible:outline-[#2563EB] sm:h-9 sm:w-9"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <div
              id="topbar-notifications-popover"
              {...({ popover: 'auto' } as Record<string, string>)}
              style={{ positionAnchor: '--notif-btn' } as React.CSSProperties}
              className="anchored-popover w-80 max-w-[92vw] rounded-xl border border-[#E2E8F0] bg-white p-0 text-[#0F172A] shadow-lg sm:w-96"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">Notifications</h2>
                  <p className="text-[11px] text-[#64748B]">{unreadCount} unread</p>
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
                      hidePopoverById('topbar-notifications-popover');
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
                    hidePopoverById('topbar-notifications-popover');
                  }}
                  className="w-full rounded-md py-1 text-center text-xs font-medium text-[#2563EB] hover:bg-blue-50"
                >
                  View all notifications
                </button>
              </div>
            </div>

            {/* Help */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Help and guide"
              title="Help"
              className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#172554] transition-colors hover:bg-[#F8FAFC] hover:text-[#2563EB] focus-visible:outline-2 focus-visible:outline-[#2563EB] sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {/* User Profile Dropdown */}
            <button
              type="button"
              {...({ popoverTarget: 'topbar-profile-popover' } as Record<string, string>)}
              aria-label="User profile menu"
              style={{ anchorName: '--profile-btn' } as React.CSSProperties}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-1.5 text-left transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#2563EB] sm:h-9 sm:px-2"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#172554] text-[11px] font-semibold text-white">
                {userProfile.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
            </button>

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
                    hidePopoverById('topbar-profile-popover');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                >
                  <User className="h-3.5 w-3.5 text-[#64748B]" />
                  User Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('settings');
                    hidePopoverById('topbar-profile-popover');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#64748B]" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('notifications');
                    hidePopoverById('topbar-profile-popover');
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                >
                  <span className="flex items-center gap-2">
                    <Bell className="h-3.5 w-3.5 text-[#64748B]" />
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#2563EB] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHelpOpen(true);
                    hidePopoverById('topbar-profile-popover');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#172554] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[#64748B]" />
                  Help &amp; Prototype Guide
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Hamburger Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Mobile navigation"
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <Briefcase className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold leading-tight text-[#172554]">
                  Customer Relationship Manager
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile Industry Selector */}
            <div className="border-b border-[#E2E8F0] p-4 sm:hidden">
              <label
                htmlFor="mobile-industry-select"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#64748B]"
              >
                Industry Workspace
              </label>
              <select
                id="mobile-industry-select"
                value={workspaceScope}
                onChange={(e) => handleScopeChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#172554]"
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
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <ul className="space-y-1">
                {ALL_NAV_ITEMS.map((item) => {
                  const active = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                          active
                            ? 'border-l-2 border-[#2563EB] bg-blue-50 font-semibold text-[#2563EB]'
                            : 'font-medium text-[#172554] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {item.id === 'tasks' && openTasksCount > 0 && (
                          <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs font-semibold text-[#172554] tabular-nums">
                            {openTasksCount}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 border-t border-[#E2E8F0] pt-3">
                <button
                  type="button"
                  onClick={() => navigateTo('notifications')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-[#172554] hover:bg-[#F8FAFC]"
                >
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('settings')}
                  className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium text-[#172554] hover:bg-[#F8FAFC]"
                >
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setHelpOpen(true);
                  }}
                  className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium text-[#172554] hover:bg-[#F8FAFC]"
                >
                  Help &amp; Guide
                </button>
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
