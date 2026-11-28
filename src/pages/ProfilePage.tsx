import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  GraduationCap,
  Library,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { formatGradeLabel, getAllFirestoreBooks } from '../data/madrasetnaBooks';

export const ProfilePage: React.FC = () => {
  const {
    user,
    tasks,
    sessions,
    achievements,
    studyStreak,
    language,
    setRoute,
    setProModalOpen,
    logout,
  } = useApp();
  const t = getTranslations(language);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const xp = user?.xp || 0;
  const level = Math.floor(xp / 200) + 1;
  const xpIntoLevel = xp % 200;
  const levelPct = Math.round((xpIntoLevel / 200) * 100);

  const league = useMemo(() => {
    if (xp >= 2000) return { label: t.leagues.obsidian, color: 'text-[#9B83FF]' };
    if (xp >= 1200) return { label: t.leagues.emerald, color: 'text-[#B7F36B]' };
    if (xp >= 600) return { label: t.leagues.gold, color: 'text-amber-300' };
    if (xp >= 250) return { label: t.leagues.silver, color: 'text-slate-200' };
    return { label: t.leagues.bronze, color: 'text-amber-500' };
  }, [xp, t.leagues]);

  const completedTasksCount = useMemo(
    () => tasks.filter((tk) => tk.status === 'completed').length,
    [tasks]
  );

  const focusMinutes = useMemo(
    () => sessions.reduce((sum, s) => sum + (s.duration || 0), 0),
    [sessions]
  );

  const verifiedPapers = useMemo(
    () => tasks.filter((tk) => tk.aiVerificationStatus === 'verified').length,
    [tasks]
  );

  const userInitial = (user?.name || 'Z').charAt(0).toUpperCase();
  const gradeLabel = formatGradeLabel(user?.grade, language);

  const linkedBooks = useMemo(() => {
    const ids = new Set(Array.isArray(user?.linkedBookIds) ? user.linkedBookIds : []);
    if (ids.size === 0) return [];
    return getAllFirestoreBooks().filter((b) => ids.has(b.bookId));
  }, [user?.linkedBookIds]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold">{t.profileTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mt-0.5">
            {t.profileSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('settings')}
          className="px-4 py-2.5 rounded-2xl glass-card hover:bg-white/15 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[42px]"
        >
          <Settings className="w-4 h-4 text-[#49C5FF]" />
          <span>{t.editProfileBtn}</span>
        </button>
      </div>

      {/* Identity + XP Banner */}
      <div className="glass-card rounded-3xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-3xl object-cover border-2 border-[#49C5FF]/50 shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-3xl btn-primary-glow flex items-center justify-center text-3xl font-extrabold shrink-0">
                {userInitial}
              </div>
            )}
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-extrabold truncate">{user?.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-[#74E5ED] font-semibold">
                  <GraduationCap className="w-4 h-4" />
                  <span>{gradeLabel}</span>
                </span>
                <span>·</span>
                <span className={`inline-flex items-center gap-1 font-bold ${league.color}`}>
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{league.label}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="glass-subtle rounded-2xl px-5 py-3.5 text-center sm:text-end shrink-0">
            <p className="text-xs text-slate-400 font-semibold">{t.totalXp}</p>
            <p className="text-3xl font-extrabold font-mono tabular-nums text-[#B7F36B]">
              {xp} <span className="text-sm font-sans">XP</span>
            </p>
          </div>
        </div>

        {/* Level Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#49C5FF]">
              {t.currentLevel}: {level}
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {xpIntoLevel} / 200 XP
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#9B83FF] via-[#49C5FF] to-[#B7F36B] transition-all duration-500"
              style={{ width: `${levelPct}%` }}
            />
          </div>
        </div>

        {/* Contact & Account Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10 text-xs sm:text-sm">
          <div className="glass-subtle rounded-2xl p-3.5 flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#49C5FF] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">{t.phone}</p>
              <p dir="ltr" className="font-bold font-mono truncate">
                {user?.phone || '—'}
              </p>
            </div>
          </div>

          <div className="glass-subtle rounded-2xl p-3.5 flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#74E5ED] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">{t.email}</p>
              <p dir="ltr" className="font-bold truncate">
                {user?.email || '—'}
              </p>
            </div>
          </div>

          <div className="glass-subtle rounded-2xl p-3.5 flex items-center gap-3">
            <Calendar className="w-4 h-4 text-[#9B83FF] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">{t.birthDate}</p>
              <p className="font-bold font-mono tabular-nums">
                {user?.birthDate || '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Study Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-2">
          <Flame className="w-5 h-5 text-[#FF648E]" />
          <p className="text-2xl font-extrabold font-mono tabular-nums">{studyStreak}</p>
          <p className="text-xs text-slate-400">{t.streakStat}</p>
        </div>

        <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-2">
          <CheckCircle2 className="w-5 h-5 text-[#B7F36B]" />
          <p className="text-2xl font-extrabold font-mono tabular-nums">{completedTasksCount}</p>
          <p className="text-xs text-slate-400">{t.completedTasksStat}</p>
        </div>

        <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-2">
          <Clock className="w-5 h-5 text-[#49C5FF]" />
          <p className="text-2xl font-extrabold font-mono tabular-nums">{focusMinutes}</p>
          <p className="text-xs text-slate-400">{t.focusMinutesLabel}</p>
        </div>

        <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-2">
          <Award className="w-5 h-5 text-[#9B83FF]" />
          <p className="text-2xl font-extrabold font-mono tabular-nums">
            {achievements.length} / 8
          </p>
          <p className="text-xs text-slate-400">{t.badgesEarned}</p>
        </div>
      </div>

      {/* AI Verified & Books Quick Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-card rounded-3xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl glass-subtle">
              <ShieldCheck className="w-6 h-6 text-[#B7F36B]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold">
                {language === 'ar' ? 'واجبات موثقة بالذكاء الاصطناعي' : 'AI Verified Homework'}
              </h3>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                {verifiedPapers} {language === 'ar' ? 'ورقة محلولة ومعتمدة' : 'papers verified'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRoute('files')}
            className="px-3.5 py-2 rounded-xl glass-subtle hover:bg-white/15 text-xs font-bold cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#74E5ED]" />
          </button>
        </div>

        {/* ZAKER Pro Card */}
        <div className="rounded-3xl p-5 bg-gradient-to-br from-[#9B83FF]/25 via-[#49C5FF]/15 to-[#0E2544]/85 border border-[#9B83FF]/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-3 rounded-2xl btn-secondary-glow shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold truncate">{t.proTitle}</h3>
              <p className="text-xs text-slate-300 truncate">01283326737</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setProModalOpen(true)}
            className="btn-secondary-glow px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[40px]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.upgradeToProBtn}</span>
          </button>
        </div>
      </div>

      {/* Linked Madrasetna Plus Books */}
      <div className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Library className="w-5 h-5 text-[#49C5FF]" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold">{t.myLinkedBooksTitle}</h3>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                {linkedBooks.length} {t.linkedBooksCountLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRoute('library')}
            className="px-4 py-2 rounded-xl btn-primary-glow text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[38px]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t.openLibraryBtn}</span>
          </button>
        </div>

        {linkedBooks.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-400">{t.noLinkedBooksYet}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {linkedBooks.map((bk) => (
              <div
                key={bk.bookId}
                className="glass-subtle rounded-2xl p-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold truncate" style={{ color: bk.accent }}>
                    {language === 'ar' ? bk.subjectAr : bk.subjectEn}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {language === 'ar' ? bk.gradeLabelAr : bk.gradeLabelEn}
                  </p>
                </div>
                <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sign Out Bar */}
      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs sm:text-sm text-slate-400">
          {language === 'ar'
            ? 'جميع مهامك وملفاتك محفوظة ومرتبطة بحسابك الشخصي.'
            : 'All your study tasks, photos, and XP are securely linked to your account.'}
        </div>
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="px-5 py-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25 text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer min-h-[44px]"
        >
          {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
          <span>{t.logout}</span>
        </button>
      </div>
    </div>
  );
};
