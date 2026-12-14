import React from 'react';
import { CrmProvider, useCrmStore } from './store/useCrmStore';
import { TopBar } from './components/layout/TopBar';
import { CommandPalette } from './components/layout/CommandPalette';
import { HelpModal } from './components/layout/HelpModal';
import { DashboardView } from './components/views/DashboardView';
import { IndustryWorkspacesView } from './components/views/IndustryWorkspacesView';
import { CustomersView } from './components/views/CustomersView';
import { LeadsView } from './components/views/LeadsView';
import { PipelineView } from './components/views/PipelineView';
import { ProjectsView } from './components/views/ProjectsView';
import { TasksView } from './components/views/TasksView';
import { CommunicationView } from './components/views/CommunicationView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { NotificationsView } from './components/views/NotificationsView';
import { SettingsView } from './components/views/SettingsView';

const AppShell: React.FC = () => {
  const { activeSection } = useCrmStore();

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'workspaces':
        return <IndustryWorkspacesView />;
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
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
        {renderSection()}
      </main>

      <CommandPalette />
      <HelpModal />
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
