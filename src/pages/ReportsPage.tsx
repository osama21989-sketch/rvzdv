import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Flame, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { getDateKey, isTaskOverdue } from '../utils/helpers';

type Period = 'day' | 'week' | 'month';

export const ReportsPage: React.FC = () => {
  const { language, tasks, sessions, achievements } = useApp();
  const t = getTranslations(language);

  const [period, setPeriod] = useState<Period>('week');

  const todayKey = getDateKey();

  const periodRangeStart = useMemo(() => {
    const d = new Date();
    if (period === 'day') return getDateKey(d);
    if (period === 'week') {
      d.setDate(d.getDate() - 6);
      return getDateKey(d);
    }
    d.setDate(d.getDate() - 29);
    return getDateKey(d);
  }, [period]);

  const metrics = useMemo(() => {
    const filteredSessions = sessions.filter(
      (s) => s.completed && s.dateKey >= periodRangeStart && s.dateKey <= todayKey
    );
    const totalMinutes = filteredSessions.reduce((acc, s) => acc + s.duration, 0);
    const studyHours = (totalMinutes / 60).toFixed(1);

    const periodTasks = tasks.filter((tk) => tk.dueDate >= periodRangeStart && tk.dueDate <= todayKey);
    const completedInPeriod = tasks.filter((tk) => {
      if (tk.status !== 'completed' || !tk.completedAt) return false;
      const key = getDateKey(new Date(tk.completedAt));
      return key >= periodRangeStart && key <= todayKey;
    }).length;

    const overdueCount = tasks.filter((tk) => isTaskOverdue(tk)).length;

    const todayTasks = tasks.filter((tk) => tk.dueDate === todayKey);
    const dailyRate =
      todayTasks.length > 0
        ? Math.round((todayTasks.filter((tk) => tk.status === 'completed').length / todayTasks.length) * 100)
        : 0;

    const weekStartDate = new Date();
    weekStartDate.setDate(weekStartDate.getDate() - 6);
    const weekStartKey = getDateKey(weekStartDate);
    const weekTasks = tasks.filter((tk) => tk.dueDate >= weekStartKey && tk.dueDate <= todayKey);
    const weeklyRate =
      weekTasks.length > 0
        ? Math.round((weekTasks.filter((tk) => tk.status === 'completed').length / weekTasks.length) * 100)
        : 0;

    // Top subjects by study minutes + task count
    const subjectMap = new Map<string, number>();
    for (const s of filteredSessions) {
      if (!s.subject) continue;
      subjectMap.set(s.subject, (subjectMap.get(s.subject) || 0) + s.duration);
    }
    for (const tk of periodTasks) {
      if (!subjectMap.has(tk.subject)) {
        subjectMap.set(tk.subject, tk.status === 'completed' ? 25 : 10);
      }
    }
    const topSubjects = Array.from(subjectMap.entries())
      .map(([name, val]) => ({ name, val }))
      .sort((a, b) => b.val - a.val)
      .slice(0, 5);

    // 7-day trend bars
    const dailyBars: { label: string; minutes: number; completed: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const key = getDateKey(dt);
      const mins = sessions
        .filter((s) => s.completed && s.dateKey === key)
        .reduce((acc, s) => acc + s.duration, 0);
      const comp = tasks.filter(
        (tk) => tk.status === 'completed' && tk.completedAt > 0 && getDateKey(new Date(tk.completedAt)) === key
      ).length;
      dailyBars.push({
        label: key.slice(5),
        minutes: mins,
        completed: comp,
      });
    }

    return {
      studyHours,
      completedInPeriod,
      overdueCount,
      sessionsCount: filteredSessions.length,
      dailyRate,
      weeklyRate,
      topSubjects,
      dailyBars,
    };
  }, [sessions, tasks, periodRangeStart, todayKey]);

  const maxSubjectVal = Math.max(1, ...metrics.topSubjects.map((s) => s.val));
  const maxBarMinutes = Math.max(30, ...metrics.dailyBars.map((b) => b.minutes));
  const subjectColors = ['#49C5FF', '#74E5ED', '#B7F36B', '#9B83FF', '#FF648E'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold">{t.reportsTitle}</h1>

        <div className="inline-flex p-1 rounded-2xl glass-card gap-1">
          {([
            { id: 'day', label: t.periodDay },
            { id: 'week', label: t.periodWeek },
            { id: 'month', label: t.periodMonth },
          ] as { id: Period; label: string }[]).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer min-h-[38px] ${
                period === p.id ? 'btn-primary-glow' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-2">
          <Clock className="w-5 h-5 text-[#49C5FF]" />
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
            {metrics.studyHours}
            <span className="text-xs font-sans font-semibold text-slate-400 ms-1">{t.hours}</span>
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">{t.studyHoursStat}</p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <CheckCircle2 className="w-5 h-5 text-[#B7F36B]" />
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
            {metrics.completedInPeriod}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">{t.completedTasksStat}</p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <AlertTriangle className="w-5 h-5 text-[#FF648E]" />
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
            {metrics.overdueCount}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">{t.overdueTasksStat}</p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <Flame className="w-5 h-5 text-[#9B83FF]" />
          <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
            {metrics.sessionsCount}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">{t.pomodoroSessionsStat}</p>
        </div>
      </div>

      {/* Daily vs Weekly Rate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{t.dailyCompletionRate}</span>
            <span className="font-mono tabular-nums text-[#49C5FF]">{metrics.dailyRate}%</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#49C5FF] transition-all duration-500"
              style={{ width: `${metrics.dailyRate}%` }}
            />
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{t.weeklyCompletionRate}</span>
            <span className="font-mono tabular-nums text-[#B7F36B]">{metrics.weeklyRate}%</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#B7F36B] transition-all duration-500"
              style={{ width: `${metrics.weeklyRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Study Activity Bar Chart */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-sm sm:text-base font-extrabold">{t.activityTrendChart}</h2>
          <div className="h-48 flex items-end justify-between gap-2 pt-4">
            {metrics.dailyBars.map((bar) => {
              const hPct = Math.max(6, Math.round((bar.minutes / maxBarMinutes) * 100));
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono tabular-nums text-[#74E5ED]">
                    {bar.minutes}m
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end bg-white/5 rounded-xl overflow-hidden">
                    <div
                      className="w-full rounded-xl bg-gradient-to-t from-[#49C5FF] to-[#74E5ED] transition-all duration-500"
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Studied Subjects */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-sm sm:text-base font-extrabold">{t.topSubjectsChart}</h2>
          {metrics.topSubjects.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              {t.noTasksYet}
            </p>
          ) : (
            <div className="space-y-3.5">
              {metrics.topSubjects.map((sub, i) => {
                const widthPct = Math.round((sub.val / maxSubjectVal) * 100);
                return (
                  <div key={sub.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="truncate">{sub.name}</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {sub.val} {t.minutes}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: subjectColors[i % subjectColors.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Achievements History */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
          <Award className="w-5 h-5 text-[#B7F36B]" />
          <span>{t.achievementsHistory}</span>
        </h2>
        {achievements.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'ar'
              ? 'أكمل مهمتك الأولى أو جلسة تركيز لفتح أول شارة إنجاز!'
              : 'Complete your first task or focus session to unlock your first badge!'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {achievements.map((a) => (
              <div key={a.achievementId} className="glass-subtle rounded-2xl p-4 space-y-1">
                <p className="text-sm font-bold text-[#B7F36B]">
                  {t.achievementsMeta[a.type]?.title || a.type}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {t.achievementsMeta[a.type]?.desc}
                </p>
                <p className="text-xs font-mono tabular-nums text-[#74E5ED] pt-1">
                  +{a.xpEarned} XP
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
