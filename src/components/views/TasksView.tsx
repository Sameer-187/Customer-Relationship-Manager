import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus } from 'lucide-react';
import { useCrmStore } from '../../store/useCrmStore';
import { IndustryId, TaskItem, TaskPriority, TaskStatus } from '../../types/crm';
import { INDUSTRY_LIST } from '../../data/industries';
import { formatDate } from '../../utils/format';
import { DataTable, TableColumn } from '../ui/DataTable';
import { StatusBadge } from '../ui/StatusBadge';

export const TasksView: React.FC = () => {
  const { tasks, projects, workspaceScope, addTask, toggleTaskStatus, userProfile } = useCrmStore();
  const [filter, setFilter] = useState<'all' | 'open' | 'mine' | 'done'>('all');

  const [newTitle, setNewTitle] = useState('');
  const [newAssignee, setNewAssignee] = useState(userProfile.name);
  const [newProject, setNewProject] = useState(projects[0]?.name ?? '');
  const [newIndustry, setNewIndustry] = useState<IndustryId>(
    workspaceScope === 'all' ? 'general' : workspaceScope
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

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const matchedProj = projects.find((p) => p.name === newProject);
    addTask({
      title: newTitle.trim(),
      industry: matchedProj?.industry ?? (workspaceScope === 'all' ? newIndustry : workspaceScope),
      relatedProject: newProject.trim() || 'General Workspace',
      priority: newPriority,
      status: 'Todo',
      dueDate: newDue,
      assignee: newAssignee.trim() || userProfile.name,
    });
    setNewTitle('');
  };

  const columns: TableColumn<TaskItem>[] = useMemo(
    () => [
      {
        key: 'title',
        label: 'Task Name',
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
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[#94A3B8] hover:text-[#2563EB]" />
              )}
              <span className={done ? 'text-[#94A3B8] line-through' : 'font-medium text-[#0F172A]'}>
                {r.title}
              </span>
            </button>
          );
        },
      },
      {
        key: 'assignee',
        label: 'Assigned Person',
        sortable: true,
        sortValue: (r) => r.assignee,
        render: (r) => <span className="text-xs text-[#0F172A]">{r.assignee}</span>,
      },
      {
        key: 'relatedProject',
        label: 'Related Project',
        sortable: true,
        sortValue: (r) => r.relatedProject,
        render: (r) => <span className="text-xs text-[#64748B]">{r.relatedProject}</span>,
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
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B] tabular-nums">
            <Calendar className="h-3.5 w-3.5" />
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
            className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#0F172A]"
          >
            <option value="Todo">Todo</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>
        ),
      },
    ],
    [toggleTaskStatus]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">Tasks</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Track follow-ups, assigned owners, project deliverables, and due dates.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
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
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                filter === id ? 'bg-[#172554] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Add Task Bar */}
      <form
        onSubmit={handleQuickAdd}
        className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3.5 md:grid-cols-12"
      >
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Task name..."
          className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none md:col-span-3 sm:text-sm"
        />
        <input
          type="text"
          value={newAssignee}
          onChange={(e) => setNewAssignee(e.target.value)}
          placeholder="Assigned person..."
          className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none md:col-span-2"
        />
        <select
          aria-label="Related project"
          value={newProject}
          onChange={(e) => setNewProject(e.target.value)}
          className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] md:col-span-2"
        >
          <option value="General Workspace">General Workspace</option>
          {projects.map((p) => (
            <option key={p.id} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Task industry"
          value={workspaceScope === 'all' ? newIndustry : workspaceScope}
          onChange={(e) => setNewIndustry(e.target.value as IndustryId)}
          disabled={workspaceScope !== 'all'}
          className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] disabled:opacity-70 md:col-span-1"
        >
          {INDUSTRY_LIST.map((ind) => (
            <option key={ind.id} value={ind.id}>
              {ind.shortName}
            </option>
          ))}
        </select>
        <select
          aria-label="Task priority"
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
          className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] md:col-span-1"
        >
          <option value="Urgent">Urgent</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <input
          type="date"
          aria-label="Due date"
          value={newDue}
          onChange={(e) => setNewDue(e.target.value)}
          className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] md:col-span-2"
        />
        <button
          type="submit"
          className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-3 text-xs font-medium text-white hover:bg-[#1D4ED8] md:col-span-1"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No tasks yet.</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Add a task above to assign work and set a due date.
          </p>
        </div>
      ) : (
        <DataTable caption="Tasks list" columns={columns} rows={filtered} />
      )}
    </div>
  );
};
