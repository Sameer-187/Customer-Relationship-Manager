import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryId, TaskItem, TaskPriority, TaskStatus, WorkspaceScope } from '../../types/crm';
import { formatDate } from '../../utils/format';
import { DataTable, TableColumn } from '../ui/DataTable';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';

export const TasksView: React.FC = () => {
  const {
    tasks,
    projects,
    industries,
    workspaceScope,
    setWorkspaceScope,
    addTask,
    updateTask,
    toggleTaskStatus,
    userProfile,
    permissions,
    teamMembers,
    activeEmployeeId,
  } = useCrmStore();

  const industryList = Object.values(industries);
  const [filter, setFilter] = useState<'all' | 'open' | 'mine' | 'done'>('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newAssignee, setNewAssignee] = useState(userProfile.name);
  const [newAssignedTo, setNewAssignedTo] = useState(activeEmployeeId || userProfile.id || '');
  const [newProject, setNewProject] = useState(projects[0]?.name ?? 'General Workspace');
  const [newIndustry, setNewIndustry] = useState<IndustryId>(
    workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope
  );
  const [newPriority, setNewPriority] = useState<TaskPriority>('Medium');
  const [newDue, setNewDue] = useState('2026-12-20');

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (workspaceScope !== 'all' && t.industry !== workspaceScope) return false;
      if (filter === 'open') return t.status !== 'Done';
      if (filter === 'done') return t.status === 'Done';
      if (filter === 'mine') return t.assignee === userProfile.name && t.status !== 'Done';
      return true;
    });
  }, [tasks, workspaceScope, filter, userProfile.name]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const matchedProj = projects.find((p) => p.name === newProject);
    const assignedMember = teamMembers.find((m) => m.id === newAssignedTo);
    await addTask({
      assignedTo: (permissions.canReassignRecords && newAssignedTo) ? newAssignedTo : (activeEmployeeId || null),
      title: newTitle.trim(),
      industry: matchedProj?.industry ?? (workspaceScope === 'all' ? newIndustry : workspaceScope),
      relatedProject: newProject.trim() || 'General Workspace',
      priority: newPriority,
      status: 'Todo',
      dueDate: newDue,
      assignee: assignedMember?.name ?? (newAssignee.trim() || userProfile.name),
    });
    setNewTitle('');
    setCreateOpen(false);
  };

  const columns: TableColumn<TaskItem>[] = useMemo(
    () => [
      {
        key: 'title',
        label: 'Task',
        sortable: true,
        sortValue: (r) => r.title,
        render: (r) => {
          const done = r.status === 'Done';
          return (
            <button
              type="button"
              onClick={() => toggleTaskStatus(r.id)}
              className="flex items-center gap-2.5 text-left"
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#778D7A]" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[#415A77] hover:text-[#0D1B2A]" />
              )}
              <span className={done ? 'text-[#415A77] line-through' : 'font-semibold text-[#0D1B2A]'}>
                {r.title}
              </span>
            </button>
          );
        },
      },
      {
        key: 'assignee',
        label: 'Assignee',
        sortable: true,
        sortValue: (r) => r.assignee,
        render: (r) =>
          permissions.canReassignRecords && teamMembers.length > 0 ? (
            <select
              aria-label={`Assignee for ${r.title}`}
              value={r.assignedTo ?? r.userId ?? ''}
              onChange={(e) => {
                const member = teamMembers.find((m) => m.id === e.target.value);
                if (member) {
                  void updateTask(r.id, { assignedTo: member.id, assignee: member.name });
                }
              }}
              className="rounded-lg border border-[#D4C4A8] bg-[#F4F1DE] px-2 py-1 text-xs font-medium text-[#1B263B]"
            >
              {teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-[#1B263B]">{r.assignee}</span>
          ),
      },
      {
        key: 'relatedProject',
        label: 'Project',
        sortable: true,
        sortValue: (r) => r.relatedProject,
        render: (r) => <span className="text-xs text-[#415A77]">{r.relatedProject}</span>,
      },
      {
        key: 'priority',
        label: 'Priority',
        sortable: true,
        sortValue: (r) => r.priority,
        render: (r) => <StatusBadge label={r.priority} showDot={false} />,
      },
      {
        key: 'dueDate',
        label: 'Due Date',
        sortable: true,
        sortValue: (r) => r.dueDate,
        render: (r) => (
          <span className="inline-flex items-center gap-1 text-xs text-[#415A77] tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-[#415A77]" aria-hidden="true" />
            {formatDate(r.dueDate)}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (r) => r.status,
        render: (r) => (
          <select
            aria-label={`Status for ${r.title}`}
            value={r.status}
            onChange={(e) => toggleTaskStatus(r.id, e.target.value as TaskStatus)}
            className="rounded-lg border border-[#D4C4A8] bg-[#F4F1DE] px-2 py-1 text-xs font-semibold text-[#0D1B2A]"
          >
            <option value="Todo">Todo</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>
        ),
      },
    ],
    [toggleTaskStatus, updateTask, permissions.canReassignRecords, teamMembers]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0D1B2A]">Tasks</h1>
          <p className="mt-1 text-sm text-[#415A77]">
            Track follow-ups, assigned owners, project deliverables, and due dates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewIndustry(workspaceScope === 'all' ? (industryList[0]?.id ?? 'general') : workspaceScope);
            setNewAssignedTo(activeEmployeeId || userProfile.id || '');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#1B263B] active:scale-[0.98] sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Task
        </button>
      </div>

      {/* Filter Bar */}
      <div className="crm-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
        <div className="inline-flex rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] p-0.5">
          {(
            [
              ['all', 'All'],
              ['open', 'Open'],
              ['mine', 'Assigned to Me'],
              ['done', 'Completed'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === id ? 'bg-[#0D1B2A] text-[#F4F1DE]' : 'text-[#415A77] hover:text-[#0D1B2A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Filter tasks by industry"
            value={workspaceScope}
            onChange={(e) => setWorkspaceScope(e.target.value as WorkspaceScope)}
            className="h-9 rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 text-xs font-semibold text-[#0D1B2A]"
          >
            <option value="all">All Industries</option>
            {industryList.map((ind) => (
              <option key={ind.id} value={ind.id}>
                {ind.shortName}
              </option>
            ))}
          </select>

          <span className="rounded-full bg-[#D4C4A8]/65 px-2.5 py-1 text-xs font-bold text-[#0D1B2A] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="crm-panel rounded-2xl border-dashed px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#0D1B2A]">No tasks found</p>
          <p className="mt-1 text-xs text-[#415A77]">
            Add a task or adjust active filters.
          </p>
        </div>
      ) : (
        <DataTable caption="Tasks list" columns={columns} rows={filtered} />
      )}

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Task"
        subtitle="Assign a follow-up or deliverable with a due date"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Task Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Send revised contract"
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] placeholder:text-[#415A77] focus:border-[#415A77] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Assignee</label>
              {permissions.canReassignRecords && teamMembers.length > 0 ? (
                <select
                  value={newAssignedTo}
                  onChange={(e) => {
                    setNewAssignedTo(e.target.value);
                    const member = teamMembers.find((m) => m.id === e.target.value);
                    if (member) setNewAssignee(member.name);
                  }}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Related Project</label>
              <select
                value={newProject}
                onChange={(e) => setNewProject(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="General Workspace">General Workspace</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Industry</label>
              <select
                value={workspaceScope === 'all' ? newIndustry : workspaceScope}
                onChange={(e) => setNewIndustry(e.target.value as IndustryId)}
                disabled={workspaceScope !== 'all'}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A] disabled:opacity-70"
              >
                {industryList.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              >
                <option value="Urgent">Urgent</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0D1B2A]">Due Date</label>
              <input
                type="date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="w-full rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-3 py-2 text-sm text-[#0D1B2A]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#D4C4A8] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[#D4C4A8] bg-[#F4F1DE] px-4 py-2 text-xs font-semibold text-[#1B263B] hover:border-[#415A77]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#415A77] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B263B]"
            >
              Save Task
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
