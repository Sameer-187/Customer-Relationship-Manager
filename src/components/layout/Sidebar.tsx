import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  FolderKanban,
  Layers,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { NavSection } from '../../types/crm';
import { ROLE_LABELS } from '../../utils/permissions';

interface SidebarProps {
  drawerOpen: boolean;
  onDrawerStateChange: (open: boolean) => void;
}

type GroupId = 'sales' | 'operations' | 'industries';

export const Sidebar: React.FC<SidebarProps> = ({ drawerOpen, onDrawerStateChange }) => {
  const {
    activeSection,
    setActiveSection,
    industries,
    focusedIndustry,
    setFocusedIndustry,
    workspaceScope,
    setWorkspaceScope,
    sidebarCollapsed,
    setSidebarCollapsed,
    notifications,
    userProfile,
    permissions,
  } = useCrmStore();

  const [openGroups, setOpenGroups] = useState<Record<GroupId, boolean>>({
    sales: true,
    operations: true,
    industries: true,
  });

  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  const industryList = Object.values(industries);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const initials = userProfile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const closeMobileDrawer = useCallback(() => {
    const dialog = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !dialog.open || !scroller) {
      onDrawerStateChange(false);
      return;
    }
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }, [onDrawerStateChange]);

  const openMobileDrawer = useCallback(async () => {
    const dialog = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    if (!CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' as ScrollBehavior });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
    }

    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (drawerOpen) {
      void openMobileDrawer();
    } else if (drawerRef.current?.open) {
      closeMobileDrawer();
    }
  }, [drawerOpen, openMobileDrawer, closeMobileDrawer]);

  useEffect(() => {
    const dialog = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && dialog.open) {
          dialog.close();
          onDrawerStateChange(false);
        } else if (entry.intersectionRatio === 1) {
          onDrawerStateChange(true);
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] }
    );
    observer.observe(sheet);

    let cleanupScrollFade: (() => void) | undefined;
    if (!CSS.supports('animation-timeline: scroll()')) {
      const onScroll = () => {
        const w = Math.max(sheet.offsetWidth, 1);
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / w));
        dialog.style.setProperty('--drawer-backdrop', String(ratio));
      };
      scroller.addEventListener('scroll', onScroll, { passive: true });
      cleanupScrollFade = () => scroller.removeEventListener('scroll', onScroll);
    }

    const onCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeMobileDrawer();
      } else {
        onDrawerStateChange(false);
      }
    };

    const onDialogClick = (event: MouseEvent) => {
      if (!sheet.contains(event.target as Node)) {
        closeMobileDrawer();
      }
    };

    const onDialogClose = () => {
      onDrawerStateChange(false);
    };

    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('click', onDialogClick);
    dialog.addEventListener('close', onDialogClose);

    return () => {
      observer.disconnect();
      cleanupScrollFade?.();
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('click', onDialogClick);
      dialog.removeEventListener('close', onDialogClose);
    };
  }, [closeMobileDrawer, onDrawerStateChange]);

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    if (drawerRef.current?.open) {
      closeMobileDrawer();
    }
  };

  const toggleGroup = (group: GroupId, isCollapsedMode: boolean) => {
    if (isCollapsedMode) {
      setSidebarCollapsed(false);
      setOpenGroups((prev) => ({ ...prev, [group]: true }));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const isSalesActive = activeSection === 'leads' || activeSection === 'pipeline';
  const isOpsActive =
    activeSection === 'projects' ||
    activeSection === 'tasks' ||
    activeSection === 'communication';
  const isIndustriesActive =
    activeSection === 'workspaces' || activeSection === 'manage-industries';

  const renderNavContent = (isDrawer: boolean) => {
    const collapsed = isDrawer ? false : sidebarCollapsed;

    const directButtonClass = (active: boolean) =>
      `group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-[#D4C4A8] ${
        collapsed ? 'justify-center px-2' : ''
      } ${
        active
          ? 'bg-[#1B263B] font-semibold text-white shadow-xs'
          : 'font-medium text-[#F4F1DE]/85 hover:bg-[#1B263B]/80 hover:text-white'
      }`;

    const subButtonClass = (active: boolean) =>
      `flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-all duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[#D4C4A8] ${
        active
          ? 'bg-[#415A77] font-semibold text-white'
          : 'font-medium text-[#D4C4A8] hover:bg-[#1B263B] hover:text-white'
      }`;

    return (
      <div className="flex h-full flex-col bg-[#0D1B2A] text-[#F4F1DE]">
        {/* Top Brand + Collapse/Close Control */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-[#1B263B] px-3.5 ${
            collapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          {!collapsed && (
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#D4C4A8]"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D4C4A8]/40 bg-gradient-to-br from-[#415A77] to-[#778D7A] text-xs font-bold tracking-tight text-white shadow-sm"
              >
                CR
              </span>
              <span className="truncate text-[13.5px] font-semibold leading-tight tracking-tight text-white">
                Customer Relationship
                <span className="block text-[11.5px] font-medium text-[#D4C4A8]">Manager</span>
              </span>
            </button>
          )}

          {collapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar — Customer Relationship Manager"
              aria-label="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4C4A8]/40 bg-gradient-to-br from-[#415A77] to-[#778D7A] text-xs font-bold text-white transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#D4C4A8]"
            >
              CR
            </button>
          )}

          {isDrawer ? (
            <button
              type="button"
              autoFocus
              onClick={closeMobileDrawer}
              aria-label="Close menu"
              className="rounded-lg p-1.5 text-[#D4C4A8] transition-colors hover:bg-[#1B263B] hover:text-white focus-visible:outline-2 focus-visible:outline-[#D4C4A8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="rounded-lg p-1.5 text-[#D4C4A8] transition-colors hover:bg-[#1B263B] hover:text-white focus-visible:outline-2 focus-visible:outline-[#D4C4A8]"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>

        {/* Scrollable Primary Navigation */}
        <nav
          aria-label={isDrawer ? 'Mobile navigation' : 'Primary'}
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
        >
          {collapsed && !isDrawer && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand navigation"
              aria-label="Expand navigation"
              className="mb-2 flex w-full items-center justify-center rounded-xl border border-[#1B263B] bg-[#1B263B]/60 py-2 text-[#D4C4A8] transition-colors hover:bg-[#1B263B] hover:text-white focus-visible:outline-2 focus-visible:outline-[#D4C4A8]"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {/* Direct Items */}
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            aria-current={activeSection === 'dashboard' ? 'page' : undefined}
            title={collapsed ? 'Dashboard' : undefined}
            className={directButtonClass(activeSection === 'dashboard')}
          >
            {activeSection === 'dashboard' && (
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
              />
            )}
            <LayoutDashboard
              className={`h-4 w-4 shrink-0 ${
                activeSection === 'dashboard' ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
              }`}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">Dashboard</span>}
          </button>

          <button
            type="button"
            onClick={() => navigateTo('customers')}
            aria-current={activeSection === 'customers' ? 'page' : undefined}
            title={collapsed ? 'Customers' : undefined}
            className={directButtonClass(activeSection === 'customers')}
          >
            {activeSection === 'customers' && (
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
              />
            )}
            <Building2
              className={`h-4 w-4 shrink-0 ${
                activeSection === 'customers' ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
              }`}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">Customers</span>}
          </button>

          {/* Expandable Sales Section */}
          <div>
            <button
              type="button"
              onClick={() => toggleGroup('sales', collapsed)}
              aria-expanded={!collapsed && openGroups.sales}
              title={collapsed ? 'Sales (Leads & Pipeline)' : undefined}
              className={directButtonClass(isSalesActive)}
            >
              {isSalesActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
                />
              )}
              <TrendingUp
                className={`h-4 w-4 shrink-0 ${
                  isSalesActive ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
                }`}
                aria-hidden="true"
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate text-left">Sales</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#D4C4A8] transition-transform duration-200 ${
                      openGroups.sales ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>

            {!collapsed && (
              <div className="sidebar-accordion" data-open={openGroups.sales}>
                <div>
                  <div className="mt-1 space-y-0.5 border-l border-[#415A77]/50 pl-3 ml-5">
                    <button
                      type="button"
                      onClick={() => navigateTo('leads')}
                      aria-current={activeSection === 'leads' ? 'page' : undefined}
                      className={subButtonClass(activeSection === 'leads')}
                    >
                      <span>Leads</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('pipeline')}
                      aria-current={activeSection === 'pipeline' ? 'page' : undefined}
                      className={subButtonClass(activeSection === 'pipeline')}
                    >
                      <span>Sales Pipeline</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Expandable Operations Section */}
          <div>
            <button
              type="button"
              onClick={() => toggleGroup('operations', collapsed)}
              aria-expanded={!collapsed && openGroups.operations}
              title={collapsed ? 'Operations (Projects, Tasks & Communication)' : undefined}
              className={directButtonClass(isOpsActive)}
            >
              {isOpsActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
                />
              )}
              <FolderKanban
                className={`h-4 w-4 shrink-0 ${
                  isOpsActive ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
                }`}
                aria-hidden="true"
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate text-left">Operations</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#D4C4A8] transition-transform duration-200 ${
                      openGroups.operations ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>

            {!collapsed && (
              <div className="sidebar-accordion" data-open={openGroups.operations}>
                <div>
                  <div className="mt-1 space-y-0.5 border-l border-[#415A77]/50 pl-3 ml-5">
                    <button
                      type="button"
                      onClick={() => navigateTo('projects')}
                      aria-current={activeSection === 'projects' ? 'page' : undefined}
                      className={subButtonClass(activeSection === 'projects')}
                    >
                      <span>Projects</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('tasks')}
                      aria-current={activeSection === 'tasks' ? 'page' : undefined}
                      className={subButtonClass(activeSection === 'tasks')}
                    >
                      <span>Tasks</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('communication')}
                      aria-current={activeSection === 'communication' ? 'page' : undefined}
                      className={subButtonClass(activeSection === 'communication')}
                    >
                      <span>Communication</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Expandable Industries Section (Admin & Manager only) */}
          {permissions.canViewWorkspaces && (
            <div>
              <button
                type="button"
                onClick={() => toggleGroup('industries', collapsed)}
                aria-expanded={!collapsed && openGroups.industries}
                title={
                  collapsed
                    ? permissions.canManageIndustries
                      ? 'Industries & Manage Industries'
                      : 'Industries'
                    : undefined
                }
                className={directButtonClass(isIndustriesActive)}
              >
                {isIndustriesActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
                  />
                )}
                <Layers
                  className={`h-4 w-4 shrink-0 ${
                    isIndustriesActive ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
                  }`}
                  aria-hidden="true"
                />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate text-left">Industries</span>
                    <span className="mr-1 rounded-full bg-[#1B263B] px-1.5 py-0.5 text-[10px] font-semibold text-[#D4C4A8] tabular-nums">
                      {industryList.length}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#D4C4A8] transition-transform duration-200 ${
                        openGroups.industries ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>

              {!collapsed && (
                <div className="sidebar-accordion" data-open={openGroups.industries}>
                  <div>
                    <div className="mt-1 space-y-0.5 border-l border-[#415A77]/50 pl-3 ml-5">
                      <button
                        type="button"
                        onClick={() => navigateTo('workspaces')}
                        aria-current={activeSection === 'workspaces' ? 'page' : undefined}
                        className={subButtonClass(activeSection === 'workspaces')}
                      >
                        <span>All Workspaces</span>
                      </button>
                      {permissions.canManageIndustries && (
                        <button
                          type="button"
                          onClick={() => navigateTo('manage-industries')}
                          aria-current={activeSection === 'manage-industries' ? 'page' : undefined}
                          className={subButtonClass(activeSection === 'manage-industries')}
                        >
                          <span className="flex items-center gap-1.5">
                            <Plus className="h-3.5 w-3.5 text-[#778D7A]" aria-hidden="true" />
                            <span>Manage Industries</span>
                          </span>
                        </button>
                      )}

                      <div className="pt-1.5">
                        <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#D4C4A8]/75">
                          Active Workspaces
                        </div>
                        <div className="max-h-44 space-y-0.5 overflow-y-auto pr-1">
                          {industryList.map((ind) => {
                            const isIndSelected =
                              activeSection === 'workspaces' &&
                              (focusedIndustry === ind.id || workspaceScope === ind.id);
                            return (
                              <button
                                key={ind.id}
                                type="button"
                                onClick={() => {
                                  setFocusedIndustry(ind.id);
                                  setWorkspaceScope(ind.id);
                                  navigateTo('workspaces');
                                }}
                                className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                                  isIndSelected
                                    ? 'bg-[#1B263B] font-semibold text-white'
                                    : 'font-medium text-[#F4F1DE]/80 hover:bg-[#1B263B]/70 hover:text-white'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 shrink-0 rounded-full ring-1 ring-[#F4F1DE]/30"
                                  style={{ backgroundColor: ind.accentHex }}
                                />
                                <span className="truncate">{ind.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Reports & Analytics (Admin & Manager only) */}
          {permissions.canViewAnalytics && (
            <button
              type="button"
              onClick={() => navigateTo('analytics')}
              aria-current={activeSection === 'analytics' ? 'page' : undefined}
              title={collapsed ? 'Reports & Analytics' : undefined}
              className={directButtonClass(activeSection === 'analytics')}
            >
              {activeSection === 'analytics' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
                />
              )}
              <BarChart3
                className={`h-4 w-4 shrink-0 ${
                  activeSection === 'analytics' ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
                }`}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate">Reports &amp; Analytics</span>}
            </button>
          )}

          {/* User Management (Admin only) */}
          {permissions.canManageUsers && (
            <button
              type="button"
              onClick={() => navigateTo('user-management')}
              aria-current={activeSection === 'user-management' ? 'page' : undefined}
              title={collapsed ? 'User Management' : undefined}
              className={directButtonClass(activeSection === 'user-management')}
            >
              {activeSection === 'user-management' && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
                />
              )}
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  activeSection === 'user-management' ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
                }`}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate">User Management</span>}
            </button>
          )}
        </nav>

        {/* Bottom: Notifications, Settings & User Profile */}
        <div className="shrink-0 space-y-1.5 border-t border-[#1B263B] px-3 py-3">
          <button
            type="button"
            onClick={() => navigateTo('notifications')}
            aria-current={activeSection === 'notifications' ? 'page' : undefined}
            title={collapsed ? `Notifications (${unreadCount} unread)` : undefined}
            className={directButtonClass(activeSection === 'notifications')}
          >
            {activeSection === 'notifications' && (
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
              />
            )}
            <Bell
              className={`h-4 w-4 shrink-0 ${
                activeSection === 'notifications' ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
              }`}
              aria-hidden="true"
            />
            {!collapsed && (
              <>
                <span className="flex-1 truncate text-left">Notifications</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#D4C4A8] px-2 py-0.5 text-[10px] font-bold text-[#0D1B2A] tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigateTo('settings')}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            title={collapsed ? 'Settings' : undefined}
            className={directButtonClass(activeSection === 'settings')}
          >
            {activeSection === 'settings' && (
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#D4C4A8]"
              />
            )}
            <Settings
              className={`h-4 w-4 shrink-0 ${
                activeSection === 'settings' ? 'text-[#D4C4A8]' : 'text-[#778D7A] group-hover:text-[#F4F1DE]'
              }`}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">Settings</span>}
          </button>

          <div
            className={`mt-1 flex w-full items-center gap-2 rounded-xl border border-[#415A77]/45 bg-[#1B263B] p-2 ${
              collapsed ? 'flex-col justify-center p-1.5' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => navigateTo('settings')}
              title={collapsed ? `${userProfile.name} · ${userProfile.role}` : 'Open profile settings'}
              className={`flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#D4C4A8] ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#415A77] text-xs font-bold text-white">
                {initials}
              </span>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-white">{userProfile.name}</div>
                  <div className="truncate text-[11px] text-[#D4C4A8]">
                    {ROLE_LABELS[userProfile.role]} · Local DB
                  </div>
                </div>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Fixed / Sticky Collapsible Left Sidebar on Desktop */}
      <aside
        aria-label="Sidebar navigation"
        className={`hidden shrink-0 border-r border-[#1B263B] bg-[#0D1B2A] transition-[width] duration-250 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:block lg:h-dvh ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[272px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Slide-Out Navigation Drawer (<dialog> + scroll-snap swipe) */}
      <dialog
        ref={drawerRef}
        id="mobile-navigation-drawer"
        aria-label="Navigation drawer"
        className="Drawer lg:hidden"
      >
        <div ref={scrollerRef} className="Drawer-scroller">
          <aside ref={sheetRef} className="Drawer-sheet">
            {renderNavContent(true)}
          </aside>
        </div>
      </dialog>
    </>
  );
};
