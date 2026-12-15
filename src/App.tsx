import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { CrmProvider, useCrmStore } from './store/useCrmStore';
import { Sidebar } from './components/layout/Sidebar';
import { WorkspaceHeader } from './components/layout/WorkspaceHeader';
import { CommandPalette } from './components/layout/CommandPalette';
import { DashboardView } from './components/views/DashboardView';
import { IndustryWorkspacesView } from './components/views/IndustryWorkspacesView';
import { ManageIndustriesView } from './components/views/ManageIndustriesView';
import { CustomersView } from './components/views/CustomersView';
import { LeadsView } from './components/views/LeadsView';
import { PipelineView } from './components/views/PipelineView';
import { ProjectsView } from './components/views/ProjectsView';
import { TasksView } from './components/views/TasksView';
import { CommunicationView } from './components/views/CommunicationView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { NotificationsView } from './components/views/NotificationsView';
import { SettingsView } from './components/views/SettingsView';
import { UserManagementView } from './components/views/UserManagementView';
import { canAccessSection } from './utils/permissions';

const WorkspaceSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading CRM workspace">
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <div className="h-7 w-44 rounded-xl bg-[#D4C4A8]/70" />
        <div className="h-4 w-72 rounded-lg bg-[#D4C4A8]/50" />
      </div>
      <div className="h-9 w-36 rounded-xl bg-[#D4C4A8]/70" />
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-32 rounded-2xl border border-[#D4C4A8] bg-[#FAF8EE] p-5" />
      ))}
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="h-64 rounded-2xl border border-[#D4C4A8] bg-[#FAF8EE] lg:col-span-7" />
      <div className="h-64 rounded-2xl border border-[#D4C4A8] bg-[#FAF8EE] lg:col-span-5" />
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const {
    isLoadingData,
    dbError,
    clearDbError,
    refreshData,
    activeSection,
    userProfile,
    toastMessage,
  } = useCrmStore();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const renderSection = () => {
    if (isLoadingData) {
      return <WorkspaceSkeleton />;
    }
    const effectiveSection = canAccessSection(userProfile.role, activeSection)
      ? activeSection
      : 'dashboard';
    switch (effectiveSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'workspaces':
        return <IndustryWorkspacesView />;
      case 'manage-industries':
        return <ManageIndustriesView />;
      case 'customers':
        return <CustomersView />;
      case 'leads':
        return <LeadsView />;
      case 'pipeline':
        return <PipelineView />;
      case 'projects':
        return <ProjectsView />;
      case 'tasks':
        return <TasksView />;
      case 'communication':
        return <CommunicationView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'notifications':
        return <NotificationsView />;
      case 'user-management':
        return <UserManagementView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="flex min-h-dvh bg-[#F4F1DE] text-[#0D1B2A]">
      <Sidebar
        drawerOpen={mobileDrawerOpen}
        onDrawerStateChange={setMobileDrawerOpen}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader
          mobileDrawerOpen={mobileDrawerOpen}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {dbError && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B263B] bg-[#1B263B] px-4 py-3 text-xs text-[#F4F1DE] shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#D4C4A8]" aria-hidden="true" />
                <span>{dbError}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refreshData()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#415A77] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#778D7A] hover:text-[#0D1B2A]"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={clearDbError}
                  aria-label="Dismiss error"
                  className="rounded-lg p-1 text-[#D4C4A8] hover:bg-[#0D1B2A] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <div key={activeSection} className="page-enter">
            {renderSection()}
          </div>
        </main>
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="crm-toast fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-[#415A77] bg-[#0D1B2A] px-4 py-2.5 text-xs font-medium text-[#F4F1DE] shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-[#778D7A]" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <CommandPalette />
    </div>
  );
};

export function App() {
  return (
    <CrmProvider>
      <AppShell />
    </CrmProvider>
  );
}

export default App;
