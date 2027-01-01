import React, { useMemo, useState } from 'react';
import { Plus, MessageSquare, Trash2, CheckSquare, FileText, Building2, User, Flag, Calendar, Save } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { TaskItem } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Dropdown } from '../../components/ui/Dropdown';
import { StatusText } from '../../components/ui/StatusText';
import { formatDateTime, todayISO } from '../../utils/format';

export const TasksPage: React.FC = () => {
  const { state, selectedBranchId, upsertTask, addTaskComment, deleteTask } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<TaskItem | null>(null);
  const [commentText, setCommentText] = useState('');

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [deptId, setDeptId] = useState(state.departments[0]?.id || '');
  const [assigneeId, setAssigneeId] = useState(state.employees[0]?.id || '');
  const [priority, setPriority] = useState<TaskItem['priority']>('Medium');
  const [dueDate, setDueDate] = useState(todayISO());

  const tasks = useMemo(
    () => state.tasks.filter((t) => selectedBranchId === 'ALL' || t.branchId === selectedBranchId),
    [state.tasks, selectedBranchId]
  );

  const liveSelected = selected ? state.tasks.find((t) => t.id === selected.id) || null : null;

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<CheckSquare className="h-4 w-4 text-teal-700" />}
        title="Task Management"
        subtitle="Cross-branch operational tasks, assignees, priorities, due dates, comments, and status tracking"
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Create Task
          </Button>
        }
      />

      <DataTable
        data={tasks}
        exportFilename="tasks_report"
        exportTitle="Operational Tasks Report"
        columns={[
          { key: 'title', header: 'Task', render: (r) => <div><p className="font-medium text-navy-900">{r.title}</p><p className="text-xs text-slate-500 truncate max-w-[16.25rem]">{r.description}</p></div> },
          { key: 'assigneeId', header: 'Assignee', render: (r) => state.employees.find((e) => e.id === r.assigneeId)?.name || '—' },
          { key: 'departmentId', header: 'Department', render: (r) => state.departments.find((d) => d.id === r.departmentId)?.code || '—' },
          { key: 'priority', header: 'Priority', render: (r) => <StatusText status={r.priority} /> },
          { key: 'dueDate', header: 'Due Date', render: (r) => <span className="font-mono text-xs">{r.dueDate}</span> },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <Dropdown
                value={r.status}
                className="w-[8rem]"
                menuClassName="min-w-[8.75rem]"
                onChange={(val) => upsertTask({ ...r, status: val as TaskItem['status'] })}
                options={['Todo', 'In Progress', 'Review', 'Completed'].map((st) => ({
                  value: st,
                  label: st,
                }))}
              />
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (r) => (
              <div className="inline-flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setSelected(r)}>
                  <MessageSquare className="h-3.5 w-3.5" /> {r.comments.length}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => deleteTask(r.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-slate-400 hover:text-red-600" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Operational Task"
        subtitle="Assign a task with department owner, priority level, and target due date"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!title.trim()) return;
                upsertTask({
                  id: `tsk-${Date.now().toString(36)}`,
                  title,
                  description: desc,
                  branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId,
                  departmentId: deptId,
                  assigneeId,
                  priority,
                  dueDate,
                  status: 'Todo',
                  comments: [],
                  attachments: [],
                  createdAt: todayISO(),
                });
                setTitle('');
                setDesc('');
                setCreateOpen(false);
              }}
            >
              <Save className="h-3.5 w-3.5" />
              Create Task
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Input label="Task Title" icon={<CheckSquare className="h-3.5 w-3.5" />} placeholder="e.g. Audit cold storage temp logs" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="Description" icon={<FileText className="h-3.5 w-3.5" />} placeholder="Brief instructions..." value={desc} onChange={(e) => setDesc(e.target.value)} />
          <Select label="Department" icon={<Building2 className="h-3.5 w-3.5" />} value={deptId} onChange={(e) => setDeptId(e.target.value)} options={state.departments.map((d) => ({ label: d.name, value: d.id }))} />
          <Select label="Assignee" icon={<User className="h-3.5 w-3.5" />} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} options={state.employees.map((e) => ({ label: e.name, value: e.id }))} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Priority" icon={<Flag className="h-3.5 w-3.5" />} value={priority} onChange={(e) => setPriority(e.target.value as TaskItem['priority'])} options={['Low', 'Medium', 'High', 'Urgent'].map((p) => ({ label: p, value: p }))} />
            <Input label="Due Date" type="date" icon={<Calendar className="h-3.5 w-3.5" />} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal
        open={!!liveSelected}
        onClose={() => setSelected(null)}
        title={liveSelected?.title || ''}
        subtitle={liveSelected ? `Due ${liveSelected.dueDate} · ${liveSelected.priority}` : ''}
      >
        {liveSelected && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{liveSelected.description}</p>
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <p className="text-xs font-semibold text-navy-900">Comments ({liveSelected.comments.length})</p>
              {liveSelected.comments.map((c) => (
                <div key={c.id} className="rounded bg-slate-50 p-2.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span className="font-medium text-navy-900">{c.author}</span>
                    <span className="font-mono">{formatDateTime(c.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{c.text}</p>
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <Input placeholder="Add a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    if (!commentText.trim()) return;
                    addTaskComment(liveSelected.id, commentText);
                    setCommentText('');
                  }}
                >
                  Post
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
