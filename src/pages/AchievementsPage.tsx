import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { AchievementType } from '../types';
import { getDateKey } from '../utils/helpers';

const BADGE_CONFIG: {
  type: AchievementType;
  xp: number;
  target: number;
  icon: React.FC<{ className?: string }>;
  color: string;
}[] = [
  { type: 'first_task', xp: 50, target: 1, icon: CheckCircle2, color: 'text-[#B7F36B]' },
  { type: 'first_focus', xp: 50, target: 1, icon: Clock, color: 'text-[#49C5FF]' },
  { type: 'streak_5', xp: 150, target: 5, icon: Flame, color: 'text-[#FF648E]' },
  { type: 'streak_7', xp: 250, target: 7, icon: Trophy, color: 'text-[#74E5ED]' },
  { type: 'daily_sweep', xp: 100, target: 1, icon: Award, color: 'text-[#B7F36B]' },
  { type: 'tasks_50', xp: 500, target: 50, icon: Trophy, color: 'text-[#9B83FF]' },
  { type: 'photo_master', xp: 150, target: 5, icon: Camera, color: 'text-[#49C5FF]' },
  { type: 'ai_planner', xp: 75, target: 1, icon: Sparkles, color: 'text-[#9B83FF]' },
];

export const AchievementsPage: React.FC = () => {
  const {
    language,
    user,
    tasks,
    sessions,
    achievements,
    studyStreak,
    setProModalOpen,
  } = useApp();
  const t = getTranslations(language);

  const xp = user?.xp || 0;
  const level = Math.floor(xp / 200) + 1;
  const levelProgress = Math.round(((xp % 200) / 200) * 100);
  const earnedSet = new Set(achievements.map((a) => a.type));
  const todayKey = getDateKey();

  const leagues = useMemo(
    () => [
      { id: 'bronze', label: t.leagues.bronze, minXp: 0, color: '#F59E0B' },
      { id: 'silver', label: t.leagues.silver, minXp: 250, color: '#CBD5E1' },
      { id: 'gold', label: t.leagues.gold, minXp: 600, color: '#FACC15' },
      { id: 'emerald', label: t.leagues.emerald, minXp: 1200, color: '#B7F36B' },
      { id: 'obsidian', label: t.leagues.obsidian, minXp: 2000, color: '#9B83FF' },
    ],
    [t.leagues]
  );

  const currentLeagueIndex = useMemo(() => {
    let idx = 0;
    leagues.forEach((lg, i) => {
      if (xp >= lg.minXp) idx = i;
    });
    return idx;
  }, [xp, leagues]);

  const activeLeague = leagues[currentLeagueIndex];
  const nextLeague = leagues[currentLeagueIndex + 1];

  // Real-time Daily Quests (Duolingo-style)
  const dailyQuests = useMemo(() => {
    const completedToday = tasks.filter(
      (tk) => tk.status === 'completed' && tk.dueDate === todayKey
    ).length;
    const focusToday = sessions.filter((s) => s.completed && s.dateKey === todayKey).length;
    const photosToday = tasks.filter(
      (tk) => tk.beforePhoto && tk.afterPhoto && tk.dueDate === todayKey
    ).length;

    return [
      {
        id: 'q_tasks',
        title: t.questTasks,
        current: Math.min(2, completedToday),
        target: 2,
        reward: '+40 XP',
        color: '#B7F36B',
      },
      {
        id: 'q_focus',
        title: t.questFocus,
        current: Math.min(1, focusToday),
        target: 1,
        reward: '+30 XP',
        color: '#49C5FF',
      },
      {
        id: 'q_photos',
        title: t.questVerify,
        current: Math.min(1, photosToday),
        target: 1,
        reward: '+50 XP',
        color: '#9B83FF',
      },
    ];
  }, [tasks, sessions, todayKey, t]);

  // Real progress per achievement
  const badgeProgressMap = useMemo(() => {
    const completedCount = tasks.filter((tk) => tk.status === 'completed').length;
    const focusCount = sessions.filter((s) => s.completed).length;
    const photoCount = tasks.filter((tk) => tk.beforePhoto && tk.afterPhoto).length;
    const todayTasks = tasks.filter((tk) => tk.dueDate === todayKey);
    const todaySweepDone =
      todayTasks.length > 0 && todayTasks.every((tk) => tk.status === 'completed') ? 1 : 0;

    return {
      first_task: Math.min(1, completedCount),
      first_focus: Math.min(1, focusCount),
      streak_5: Math.min(5, studyStreak),
      streak_7: Math.min(7, studyStreak),
      daily_sweep: earnedSet.has('daily_sweep') ? 1 : todaySweepDone,
      tasks_50: Math.min(50, completedCount),
      photo_master: Math.min(5, photoCount),
      ai_planner: earnedSet.has('ai_planner') ? 1 : 0,
    } as Record<AchievementType, number>;
  }, [tasks, sessions, studyStreak, todayKey, earnedSet]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold">{t.achievementsTitle}</h1>
        <button
          type="button"
          onClick={() => setProModalOpen(true)}
          className="btn-secondary-glow px-4 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
        >
          <Crown className="w-4 h-4" />
          <span>{t.upgradeToProBtn}</span>
        </button>
      </div>

      {/* Top Row: Level + Weekly League + Streak Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* XP Level Banner */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl btn-secondary-glow flex items-center justify-center text-xl font-extrabold font-mono tabular-nums">
                {level}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#74E5ED]">
                  {t.levelLabel} {level}
                </p>
                <h2 className="text-2xl font-extrabold font-mono tabular-nums">
                  {xp} <span className="text-sm font-sans text-slate-400">{t.xpLabel}</span>
                </h2>
              </div>
            </div>
            <p className="text-xs font-mono tabular-nums text-slate-400">{xp % 200} / 200 XP</p>
          </div>

          <div className="h-3.5 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${levelProgress}%` }}
              transition={{ duration: 0.6 }}
              className="h-full rounded-full bg-gradient-to-r from-[#9B83FF] via-[#49C5FF] to-[#B7F36B]"
            />
          </div>
        </div>

        {/* Weekly League Card */}
        <div className="lg:col-span-3 glass-card rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">{t.weeklyLeagueTitle}</span>
            <Trophy className="w-5 h-5" style={{ color: activeLeague.color }} />
          </div>
          <div>
            <h3 className="text-lg font-extrabold" style={{ color: activeLeague.color }}>
              {activeLeague.label}
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {nextLeague
                ? `${nextLeague.minXp - xp} XP -> ${nextLeague.label}`
                : 'MAX RANK'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 pt-1">
            {leagues.map((lg, idx) => (
              <div
                key={lg.id}
                className="h-1.5 flex-1 rounded-full transition-all"
                style={{
                  backgroundColor:
                    idx <= currentLeagueIndex ? lg.color : 'rgba(255,255,255,0.12)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Streak + Freeze Shield */}
        <div className="lg:col-span-3 glass-card rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">{t.streakStat}</span>
            <Flame className="w-5 h-5 text-[#FF648E]" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums">
            {studyStreak}{' '}
            <span className="text-xs font-sans font-semibold text-slate-400">{t.daysUnit}</span>
          </p>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#74E5ED]">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>{t.streakFreezeLabel}</span>
          </div>
        </div>
      </div>

      {/* Duolingo-style Daily Quests */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
          <Target className="w-5 h-5 text-[#B7F36B]" />
          <span>{t.dailyQuestsTitle}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {dailyQuests.map((q) => {
            const pct = Math.round((q.current / q.target) * 100);
            const done = q.current >= q.target;
            return (
              <div
                key={q.id}
                className={`glass-subtle rounded-2xl p-4 space-y-3 border ${
                  done ? 'border-[#B7F36B]/45' : 'border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold leading-snug">{q.title}</p>
                  <span className="text-[11px] font-mono font-extrabold text-[#B7F36B] shrink-0">
                    {q.reward}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: q.color }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                    <span>
                      {q.current} / {q.target}
                    </span>
                    <span>{done ? t.earnedBadge : `${pct}%`}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tiered Achievements Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {BADGE_CONFIG.map((badge) => {
          const earned = earnedSet.has(badge.type);
          const Icon = badge.icon;
          const meta = t.achievementsMeta[badge.type];
          const progressVal = earned ? badge.target : badgeProgressMap[badge.type] || 0;
          const progressPct = Math.round((progressVal / badge.target) * 100);

          return (
            <div
              key={badge.type}
              className={`glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 transition ${
                earned ? 'border border-[#B7F36B]/45' : 'opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`p-3 rounded-2xl ${
                    earned ? 'bg-[#B7F36B]/15 border border-[#B7F36B]/30' : 'glass-subtle'
                  }`}
                >
                  {earned ? (
                    <Icon className={`w-6 h-6 ${badge.color}`} />
                  ) : (
                    <Lock className="w-6 h-6 text-slate-500" />
                  )}
                </div>
                <span
                  className={`text-xs font-bold font-mono tabular-nums ${
                    earned ? 'text-[#B7F36B]' : 'text-slate-400'
                  }`}
                >
                  +{badge.xp} XP
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-extrabold">{meta.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                  {meta.desc}
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#49C5FF] to-[#B7F36B] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={earned ? 'text-[#B7F36B]' : 'text-slate-400'}>
                    {earned ? t.earnedBadge : t.lockedBadge}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {progressVal} / {badge.target}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
