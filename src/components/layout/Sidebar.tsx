import React from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Kanban,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Settings,
  UserPlus,
  X,
} from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { NavSection } from '../../types/crm';

interface NavGroup {
  label: string;
  items: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }[];
}

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({ mobileOpen, onCloseMobile }) => {
  const {
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    notifications,
    tasks,
  } = useCrmStore();

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const openTasks = tasks.filter((t) => t.status !== 'Done').length;

  const groups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard },
        { id: 'workspaces', label: 'Industry Workspaces', icon: Layers },
      ],
    },
    {
      label: 'CRM Core',
      items: [
        { id: 'customers', label: 'Customers', icon: Building2 },
        { id: 'leads', label: 'Leads', icon: UserPlus },
        { id: 'pipeline', label: 'Sales Pipeline', icon: Kanban },
      ],
    },
    {
      label: 'Delivery & Operations',
      items: [
        { id: 'projects', label: 'Projects', icon: FolderKanban },
        { id: 'tasks', label: 'Tasks', icon: CheckSquare, badgeCount: openTasks },
        { id: 'communication', label: 'Communication', icon: MessageSquare },
      ],
    },
    {
      label: 'Intelligence & System',
      items: [
        { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
        { id: 'notifications', label: 'Notifications', icon: Bell, badgeCount: unreadNotifs },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const renderSidebarBody = (isMobile: boolean) => {
    const collapsed = !isMobile && sidebarCollapsed;

    return (
      <div className="flex h-full flex-col bg-[#172554] text-slate-200 select-none">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-3.5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex min-w-0 items-center gap-2.5 overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-white"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
              <Briefcase className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-tight tracking-tight text-white">
                  Customer Relationship Manager
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300/80">CRM Prototype</div>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="shrink-0 rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden shrink-0 rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.label}
                </div>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-[#2563EB] text-white shadow-xs'
                            : 'text-slate-300 hover:bg-white/8 hover:text-white'
                        } ${collapsed ? 'justify-center px-2' : ''}`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                          }`}
                        />
                        {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
                        {!collapsed && item.badgeCount !== undefined && item.badgeCount > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                              active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-200'
                            }`}
                          >
                            {item.badgeCount}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="border-t border-white/10 p-3">
            <div className="rounded-lg bg-white/8 px-3 py-2.5 text-xs">
              <div className="font-medium text-white">7 Industry Workspaces</div>
              <div className="mt-0.5 text-[11px] text-slate-300/80">INR (₹) • Prototype Mode</div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-[#E2E8F0] transition-all duration-200 lg:block ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-dvh">{renderSidebarBody(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 shadow-2xl">{renderSidebarBody(true)}</aside>
        </div>
      )}
    </>
  );
};
