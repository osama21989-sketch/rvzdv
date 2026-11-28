import React, { useMemo, useState } from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { StudyTask, TaskStatus } from '../types';
import { getDateKey, isTaskOverdue } from '../utils/helpers';
import { TaskDetailModal, TaskFormModal } from '../components/TaskModals';

export const TasksPage: React.FC = () => {
  const { language, tasks, updateTask, deleteTask, notifyToast } = useApp();
  const t = getTranslations(language);

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'overdue' | 'upcoming'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority'>('date');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [detailTask, setDetailTask] = useState<StudyTask | null>(null);

  const subjects = useMemo(
    () => Array.from(new Set(tasks.map((tk) => tk.subject))).sort(),
    [tasks]
  );

  const todayKey = getDateKey();

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priorityRank = { urgent: 0, important: 1, normal: 2 };

    return tasks
      .filter((tk) => {
        if (q) {
          const hay = `${tk.title} ${tk.subject} ${tk.lesson} ${tk.goal}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (subjectFilter !== 'all' && tk.subject !== subjectFilter) return false;
        if (statusFilter !== 'all' && tk.status !== statusFilter) return false;
        if (dateFilter === 'today' && tk.dueDate !== todayKey) return false;
        if (dateFilter === 'overdue' && !isTaskOverdue(tk)) return false;
        if (dateFilter === 'upcoming' && tk.dueDate < todayKey) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          const diff = priorityRank[a.priority] - priorityRank[b.priority];
          if (diff !== 0) return diff;
        }
        return `${a.dueDate} ${a.dueTime}`.localeCompare(`${b.dueDate} ${b.dueTime}`);
      });
  }, [tasks, search, subjectFilter, statusFilter, dateFilter, sortBy, todayKey]);

  const handleToggle = async (tk: StudyTask) => {
    const next = tk.status === 'completed' ? 'not_started' : 'completed';
    try {
      await updateTask(tk.taskId, {
        status: next,
        completedAt: next === 'completed' ? Date.now() : 0,
      });
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      notifyToast('success', t.deletedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold">{t.nav.tasks}</h1>
        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
          className="btn-primary-glow px-5 py-2.5 rounded-2xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addTaskBtn}</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchTasksPlaceholder}
            className="w-full rounded-2xl glass-subtle ps-10 pe-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl glass-subtle px-3 py-2.5 text-xs font-semibold bg-transparent min-h-[40px]"
          >
            <option value="all" className="bg-[#0E2544] text-white">
              {t.allSubjects}
            </option>
            {subjects.map((sub) => (
              <option key={sub} value={sub} className="bg-[#0E2544] text-white">
                {sub}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)}
            className="rounded-xl glass-subtle px-3 py-2.5 text-xs font-semibold bg-transparent min-h-[40px]"
          >
            <option value="all" className="bg-[#0E2544] text-white">
              {t.allStatuses}
            </option>
            <option value="not_started" className="bg-[#0E2544] text-white">
              {t.statuses.not_started}
            </option>
            <option value="in_progress" className="bg-[#0E2544] text-white">
              {t.statuses.in_progress}
            </option>
            <option value="completed" className="bg-[#0E2544] text-white">
              {t.statuses.completed}
            </option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) =>
              setDateFilter(e.target.value as 'all' | 'today' | 'overdue' | 'upcoming')
            }
            className="rounded-xl glass-subtle px-3 py-2.5 text-xs font-semibold bg-transparent min-h-[40px]"
          >
            <option value="all" className="bg-[#0E2544] text-white">
              {t.allDates}
            </option>
            <option value="today" className="bg-[#0E2544] text-white">
              {t.todayFilter}
            </option>
            <option value="overdue" className="bg-[#0E2544] text-white">
              {t.overdueFilter}
            </option>
            <option value="upcoming" className="bg-[#0E2544] text-white">
              {t.upcomingFilter}
            </option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'priority')}
            className="rounded-xl glass-subtle px-3 py-2.5 text-xs font-semibold bg-transparent min-h-[40px]"
          >
            <option value="date" className="bg-[#0E2544] text-white">
              {t.sortByDate}
            </option>
            <option value="priority" className="bg-[#0E2544] text-white">
              {t.sortByPriority}
            </option>
          </select>
        </div>
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.noTasksYet}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTasks.map((task) => {
            const done = task.status === 'completed';
            const overdue = isTaskOverdue(task);
            return (
              <div
                key={task.taskId}
                className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggle(task)}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        done
                          ? 'bg-[#B7F36B] border-[#B7F36B] text-[#071426]'
                          : 'border-[#49C5FF]/50 hover:border-[#49C5FF]'
                      }`}
                      aria-label={done ? t.reopenTask : t.completeTask}
                    >
                      {done && <CheckCircle2 className="w-4 h-4" />}
                    </button>

                    <div className="min-w-0 space-y-1">
                      <h3
                        className={`text-base font-bold leading-snug ${
                          done ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {task.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-[#74E5ED]">{task.subject}</span>
                        {task.lesson && (
                          <>
                            <span>·</span>
                            <span>{task.lesson}</span>
                          </>
                        )}
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {task.dueDate} {task.dueTime}
                        </span>
                      </div>
                      {task.goal && (
                        <p className="text-xs text-slate-500 dark:text-slate-300 line-clamp-2 pt-1">
                          {task.goal}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10 text-xs">
                  <div className="flex items-center gap-2 font-semibold">
                    <span
                      className={
                        task.priority === 'urgent'
                          ? 'text-[#FF648E]'
                          : task.priority === 'important'
                            ? 'text-[#49C5FF]'
                            : 'text-slate-400'
                      }
                    >
                      {t.priorities[task.priority]}
                    </span>
                    <span>·</span>
                    <span>{t.statuses[task.status]}</span>
                    {overdue && (
                      <>
                        <span>·</span>
                        <span className="text-[#FF648E] font-bold">{t.overdue}</span>
                      </>
                    )}
                    {(task.reminderStatus === 'scheduled' ||
                      task.reminderStatus === 'notified' ||
                      task.reminderStatus === 'snoozed') && (
                      <Bell className="w-3.5 h-3.5 text-[#49C5FF]" />
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailTask(task)}
                      className="px-3 py-2 rounded-xl glass-subtle hover:bg-white/15 font-bold flex items-center gap-1.5 cursor-pointer min-h-[38px]"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#74E5ED]" />
                      <span>{t.openTask}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setFormOpen(true);
                      }}
                      className="p-2 rounded-xl glass-subtle hover:bg-white/15 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                      aria-label={t.edit}
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#49C5FF]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task.taskId)}
                      className="p-2 rounded-xl glass-subtle hover:bg-rose-500/20 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#FF648E]" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskFormModal
        isOpen={formOpen}
        editingTask={editingTask}
        onClose={() => setFormOpen(false)}
      />

      <TaskDetailModal
        task={detailTask}
        onClose={() => setDetailTask(null)}
        onEdit={(tk) => {
          setEditingTask(tk);
          setFormOpen(true);
        }}
      />
    </div>
  );
};
