import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Library,
  Pencil,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { StudyTask } from '../types';
import { formatGradeLabel } from '../data/madrasetnaBooks';
import { getDateKey, isTaskOverdue } from '../utils/helpers';
import { TaskDetailModal, TaskFormModal } from '../components/TaskModals';

export const DashboardPage: React.FC = () => {
  const {
    user,
    tasks,
    notifications,
    markNotificationsRead,
    language,
    setRoute,
    setProModalOpen,
    setPendingAiTopic,
    updateTask,
    deleteTask,
    studyStreak,
    notifyToast,
  } = useApp();
  const t = getTranslations(language);

  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [detailTask, setDetailTask] = useState<StudyTask | null>(null);
  const [quickAiPrompt, setQuickAiPrompt] = useState('');

  const todayKey = getDateKey();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const stats = useMemo(() => {
    const todayTasks = tasks.filter((tk) => tk.dueDate === todayKey);
    const baseSet = todayTasks.length > 0 ? todayTasks : tasks;
    const completed = baseSet.filter((tk) => tk.status === 'completed').length;
    const total = baseSet.length;
    const remaining = total - completed;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    const totalAll = tasks.length;
    const completedAll = tasks.filter((tk) => tk.status === 'completed').length;
    const overallRate = totalAll > 0 ? Math.round((completedAll / totalAll) * 100) : 0;
    const subjectsCount = new Set(tasks.map((tk) => tk.subject)).size;

    return { completed, remaining, total, pct, overallRate, totalAll, subjectsCount };
  }, [tasks, todayKey]);

  const upcomingTasks = useMemo(() => {
    return [...tasks]
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return `${a.dueDate} ${a.dueTime}`.localeCompare(`${b.dueDate} ${b.dueTime}`);
      })
      .slice(0, 5);
  }, [tasks]);

  const priorityAccent = (p: StudyTask['priority']) => {
    if (p === 'urgent') return 'text-[#FF648E]';
    if (p === 'important') return 'text-[#49C5FF]';
    return 'text-slate-400';
  };

  const handleToggleStatus = async (task: StudyTask) => {
    const nextStatus = task.status === 'completed' ? 'not_started' : 'completed';
    try {
      await updateTask(task.taskId, {
        status: nextStatus,
        completedAt: nextStatus === 'completed' ? Date.now() : 0,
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

  const firstName = user?.name?.split(' ')[0] || 'Student';
  const userInitial = (user?.name || 'Z').charAt(0).toUpperCase();
  const xp = user?.xp || 0;
  const level = Math.floor(xp / 200) + 1;
  const gradeLabel = formatGradeLabel(user?.grade, language);

  const nextActiveTask = useMemo(
    () => upcomingTasks.find((tk) => tk.status !== 'completed') || null,
    [upcomingTasks]
  );

  const starterPrompts = useMemo(() => {
    const activeSubject = nextActiveTask?.subject || gradeLabel;
    if (language === 'ar') {
      return [
        {
          id: 'summarize',
          label: nextActiveTask
            ? `لخّص لي درس "${nextActiveTask.lesson || nextActiveTask.title}"`
            : `لخّص أهم نقاط منهج ${gradeLabel}`,
          prompt: nextActiveTask
            ? `لخّص لي درس "${nextActiveTask.lesson || nextActiveTask.title}" في مادة ${activeSubject} في نقاط واضحة وسهلة الحفظ.`
            : `لخّص لي أهم المحاور الأساسية في منهج ${gradeLabel} ورتبها للمراجعة السريعة.`,
          subject: activeSubject,
        },
        {
          id: 'explain',
          label: 'اشرح لي مفهوماً صعباً بأسلوب مبسط',
          prompt: `أريدك أن تشرح لي مفهوماً دراسياً في ${activeSubject} خطوة بخطوة مع أمثلة محلولة مبسطة.`,
          subject: activeSubject,
        },
        {
          id: 'quiz',
          label: 'اختبرني بـ 5 أسئلة مراجعة سريعة',
          prompt: `اعمل لي اختباراً سريعاً من 5 أسئلة متنوعة على منهج ${activeSubject} (${gradeLabel}) وانتظر إجابتي لتصححها لي.`,
          subject: activeSubject,
        },
        {
          id: 'homework',
          label: 'ساعدني في حل واجب اليوم خطوة بخطوة',
          prompt: nextActiveTask
            ? `ساعدني في فهم وحل مهمتي: "${nextActiveTask.title}" في مادة ${activeSubject} خطوة بخطوة.`
            : `ساعدني في تنظيم وحل واجبات اليوم لصف ${gradeLabel} خطوة بخطوة.`,
          subject: activeSubject,
        },
      ];
    }
    return [
      {
        id: 'summarize',
        label: nextActiveTask
          ? `Summarize "${nextActiveTask.lesson || nextActiveTask.title}"`
          : `Summarize key ${gradeLabel} topics`,
        prompt: nextActiveTask
          ? `Summarize "${nextActiveTask.lesson || nextActiveTask.title}" in ${activeSubject} into clear, easy-to-remember bullet points.`
          : `Summarize the core study topics for ${gradeLabel} into a quick revision guide.`,
        subject: activeSubject,
      },
      {
        id: 'explain',
        label: 'Explain a tough concept step by step',
        prompt: `Explain a key ${activeSubject} concept for ${gradeLabel} step by step with simple worked examples.`,
        subject: activeSubject,
      },
      {
        id: 'quiz',
        label: 'Quiz me with 5 quick review questions',
        prompt: `Give me a 5-question practice quiz on ${activeSubject} (${gradeLabel}) and wait for my answers to grade me.`,
        subject: activeSubject,
      },
      {
        id: 'homework',
        label: 'Help solve today’s homework step by step',
        prompt: nextActiveTask
          ? `Help me understand and solve my task "${nextActiveTask.title}" in ${activeSubject} step by step.`
          : `Help me understand and solve my homework for ${gradeLabel} step by step.`,
        subject: activeSubject,
      },
    ];
  }, [language, gradeLabel, nextActiveTask]);

  const jumpToAiChat = (promptText: string, subject = gradeLabel, autoSend = true) => {
    setPendingAiTopic({ subject, prompt: promptText, autoSend });
    setRoute('ai');
  };

  const handleQuickAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickAiPrompt.trim();
    if (!trimmed) {
      setRoute('ai');
      return;
    }
    setQuickAiPrompt('');
    jumpToAiChat(trimmed, gradeLabel, true);
  };

  return (
    <div className="space-y-6">
      {/* Greeting Row */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setRoute('profile')}
          className="flex items-center gap-3.5 min-w-0 text-start group cursor-pointer"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border border-[#49C5FF]/40 group-hover:border-[#B7F36B] transition shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl btn-primary-glow flex items-center justify-center text-lg font-extrabold shrink-0">
              {userInitial}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-extrabold truncate group-hover:text-[#74E5ED] transition">
              {t.welcomeBack} {user?.name || firstName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
              <span>{gradeLabel}</span>
              <span className="mx-1.5">·</span>
              <span className="font-mono tabular-nums text-[#B7F36B] font-bold">
                {t.levelLabel} {level} ({xp} XP)
              </span>
            </p>
          </div>
        </button>

        {/* Actions: Pro + Notifications Bell */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setProModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl btn-secondary-glow text-xs font-extrabold cursor-pointer min-h-[44px]"
          >
            <Crown className="w-4 h-4" />
            <span>{t.proBadge}</span>
          </button>

          <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifPanel((prev) => !prev);
              if (!showNotifPanel && unreadCount > 0) {
                markNotificationsRead();
              }
            }}
            className="relative p-3 rounded-2xl glass-card hover:bg-white/15 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={t.notifications}
          >
            <Bell className="w-5 h-5 text-[#49C5FF]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -end-1 min-w-[20px] h-5 px-1 rounded-full bg-[#FF648E] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifPanel && (
            <div className="absolute end-0 mt-2 w-80 max-w-[90vw] glass-card rounded-2xl p-4 z-40 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{t.notifications}</h3>
                <button
                  type="button"
                  onClick={() => setShowNotifPanel(false)}
                  className="text-xs text-[#49C5FF] font-semibold cursor-pointer"
                >
                  {t.close}
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  {t.noNotifications}
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setShowNotifPanel(false);
                        if (n.taskId) {
                          const target = tasks.find((tk) => tk.taskId === n.taskId);
                          if (target) setDetailTask(target);
                        }
                      }}
                      className="w-full text-start glass-subtle rounded-xl p-3 space-y-1 hover:bg-white/10 transition cursor-pointer"
                    >
                      <p className="text-xs font-bold text-[#74E5ED]">{n.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Top Grid: Daily Achievement Card + 3 Stat Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Daily Achievement Card */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#74E5ED]">{t.dailyAchievement}</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums mt-1">
                {stats.pct}%
              </h2>
            </div>
            <div className="text-end text-xs sm:text-sm space-y-1 tabular-nums">
              <p className="text-[#B7F36B] font-bold">
                {t.completedCount}: {stats.completed}
              </p>
              <p className="text-slate-500 dark:text-slate-300 font-semibold">
                {t.remainingCount}: {stats.remaining}
              </p>
            </div>
          </div>

          <div className="h-3.5 w-full rounded-full bg-slate-900/40 dark:bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${stats.pct}%` }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-[#49C5FF] via-[#74E5ED] to-[#B7F36B]"
            />
          </div>
        </div>

        {/* 3 Stat Cards */}
        <div className="lg:col-span-6 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
            <CheckCircle2 className="w-5 h-5 text-[#B7F36B]" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                {stats.overallRate}%
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.completionRate}</p>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
            <BookOpen className="w-5 h-5 text-[#49C5FF]" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                {stats.totalAll}
                <span className="text-sm font-normal text-slate-400 mx-1">/</span>
                {stats.subjectsCount}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.activeTasksStat}</p>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
            <Flame className="w-5 h-5 text-[#FF648E]" />
            <div className="mt-4">
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                {studyStreak}
                <span className="text-xs font-sans font-semibold text-slate-400 ms-1">
                  {t.daysUnit}
                </span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.streakStat}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Card: Quick AI Chat Entry Point */}
      <section
        aria-label={t.quickAiChatTitle}
        className="glass-card rounded-3xl p-5 sm:p-6 border border-[#49C5FF]/25 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#74E5ED]">
              <Sparkles className="w-4 h-4 text-[#9B83FF] shrink-0" />
              <span>{t.freeAiLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate text-slate-500 dark:text-slate-300">{gradeLabel}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-balance">
              {t.quickAiChatTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {t.quickAiChatSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRoute('ai')}
            className="btn-secondary-glow px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer min-h-[44px] whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{t.openAiChatBtn}</span>
            {language === 'ar' ? (
              <ArrowLeft className="w-4 h-4 shrink-0" />
            ) : (
              <ArrowRight className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>

        <form onSubmit={handleQuickAiSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={quickAiPrompt}
            onChange={(e) => setQuickAiPrompt(e.target.value)}
            placeholder={t.quickAiInputPlaceholder}
            className="flex-1 rounded-2xl glass-subtle px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-w-0 min-h-[46px]"
          />
          <button
            type="submit"
            className="btn-primary-glow px-5 py-3 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer min-h-[46px] shrink-0 whitespace-nowrap"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.send}</span>
          </button>
        </form>

        <div className="space-y-2 pt-1">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.starterPromptsLabel}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {starterPrompts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToAiChat(item.prompt, item.subject, true)}
                className="glass-subtle hover:bg-white/15 rounded-2xl px-4 py-3 text-start text-xs sm:text-sm font-bold flex items-center justify-between gap-3 transition cursor-pointer min-h-[44px]"
              >
                <span className="truncate">{item.label}</span>
                {language === 'ar' ? (
                  <ArrowLeft className="w-4 h-4 text-[#49C5FF] shrink-0" />
                ) : (
                  <ArrowRight className="w-4 h-4 text-[#49C5FF] shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Shortcuts */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-600 dark:text-slate-300">{t.quickShortcuts}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setRoute('ai')}
            className="btn-secondary-glow rounded-2xl p-4 flex items-center gap-3 text-start cursor-pointer min-h-[56px]"
          >
            <Sparkles className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold truncate">{t.smartStudyPlanBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('profile')}
            className="glass-card hover:bg-white/15 rounded-2xl p-4 flex items-center gap-3 text-start transition cursor-pointer min-h-[56px]"
          >
            <User className="w-5 h-5 text-[#49C5FF] shrink-0" />
            <span className="text-sm font-bold truncate">{t.profileShortcutBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('library')}
            className="glass-card hover:bg-white/15 rounded-2xl p-4 flex items-center gap-3 text-start transition cursor-pointer min-h-[56px]"
          >
            <Library className="w-5 h-5 text-[#74E5ED] shrink-0" />
            <span className="text-sm font-bold truncate">{t.libraryShortcutBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('tasks')}
            className="glass-card hover:bg-white/15 rounded-2xl p-4 flex items-center gap-3 text-start transition cursor-pointer min-h-[56px]"
          >
            <Play className="w-5 h-5 text-[#B7F36B] shrink-0" />
            <span className="text-sm font-bold truncate">{t.startStudyingBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setRoute('pomodoro')}
            className="glass-card hover:bg-white/15 rounded-2xl p-4 flex items-center gap-3 text-start transition cursor-pointer min-h-[56px]"
          >
            <Clock className="w-5 h-5 text-[#74E5ED] shrink-0" />
            <span className="text-sm font-bold truncate">{t.pomodoroBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
            className="btn-primary-glow rounded-2xl p-4 flex items-center gap-3 text-start cursor-pointer min-h-[56px]"
          >
            <Plus className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold truncate">{t.addTaskBtn}</span>
          </button>
        </div>
      </div>

      {/* Upcoming Tasks List */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold">{t.upcomingTasks}</h2>
          <button
            type="button"
            onClick={() => setRoute('tasks')}
            className="text-xs sm:text-sm font-bold text-[#49C5FF] hover:underline cursor-pointer"
          >
            {t.viewAllTasks}
          </button>
        </div>

        {upcomingTasks.length === 0 ? (
          <div className="py-10 text-center space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.noTasksYet}</p>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
              className="btn-primary-glow px-5 py-2.5 rounded-2xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addTaskBtn}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {upcomingTasks.map((task) => {
              const overdue = isTaskOverdue(task);
              const isDone = task.status === 'completed';
              return (
                <div
                  key={task.taskId}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(task)}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        isDone
                          ? 'bg-[#B7F36B] border-[#B7F36B] text-[#071426]'
                          : 'border-[#49C5FF]/50 hover:border-[#49C5FF]'
                      }`}
                      aria-label={isDone ? t.reopenTask : t.completeTask}
                    >
                      {isDone && <CheckCircle2 className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailTask(task)}
                      className="text-start min-w-0 space-y-1 cursor-pointer"
                    >
                      <h3
                        className={`text-sm font-bold truncate ${
                          isDone ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {task.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-[#74E5ED]">{task.subject}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {task.dueDate} {task.dueTime}
                        </span>
                        <span>·</span>
                        <span className={`font-semibold ${priorityAccent(task.priority)}`}>
                          {t.priorities[task.priority]}
                        </span>
                        {overdue && (
                          <>
                            <span>·</span>
                            <span className="text-[#FF648E] font-bold">{t.overdue}</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailTask(task)}
                      className="px-3 py-2 rounded-xl glass-subtle hover:bg-white/15 text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      {t.openTask}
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
                      <Pencil className="w-4 h-4 text-[#49C5FF]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task.taskId)}
                      className="p-2 rounded-xl glass-subtle hover:bg-rose-500/20 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4 text-[#FF648E]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
