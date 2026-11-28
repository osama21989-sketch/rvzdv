import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Bell, BookOpen, CalendarDays, Check, GraduationCap, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { DayCode } from '../types';
import { MADRASETNA_GRADES, findGradeDefinition } from '../data/madrasetnaBooks';
import { useBooks } from '../hooks/useBooks';
import { ZakerLogo } from '../components/ZakerLogo';

const ALL_DAYS: DayCode[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const InitialSetupPage: React.FC = () => {
  const { user, language, saveInitialSetup, updateProfile, requestNotificationPermission, notifyToast } = useApp();
  const t = getTranslations(language);

  const [grade, setGrade] = useState<string>(findGradeDefinition(user?.grade)?.id || 'primary_5');
  const { books: gradeBooks } = useBooks(grade);
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>(() =>
    Array.isArray(user?.linkedBookIds) && user.linkedBookIds.length > 0 ? user.linkedBookIds : []
  );
  const [daysOffCount, setDaysOffCount] = useState<number>(1);
  const [selectedDays, setSelectedDays] = useState<DayCode[]>(['fri']);
  const [dailyReminderTime, setDailyReminderTime] = useState('16:00');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedBookIds((prev) => {
      if (user?.grade === grade && prev.length > 0) return prev;
      return gradeBooks.map((b) => b.bookId);
    });
  }, [grade, gradeBooks, user?.grade]);

  const toggleBook = (bookId: string) => {
    setSelectedBookIds((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId]
    );
  };

  const handleCountChange = (count: number) => {
    setDaysOffCount(count);
    if (count === 0) {
      setSelectedDays([]);
    } else if (count === 1) {
      setSelectedDays((prev) => (prev.length > 0 ? [prev[0]] : ['fri']));
    } else if (count === 2) {
      setSelectedDays((prev) => {
        if (prev.length >= 2) return prev.slice(0, 2);
        if (prev.length === 1) return [prev[0], prev[0] === 'fri' ? 'sat' : 'fri'];
        return ['fri', 'sat'];
      });
    }
  };

  const toggleDay = (day: DayCode) => {
    if (daysOffCount === 0) return;
    if (selectedDays.includes(day)) {
      setSelectedDays((prev) => prev.filter((d) => d !== day));
    } else {
      if (selectedDays.length >= daysOffCount) {
        setSelectedDays((prev) => [...prev.slice(1), day]);
      } else {
        setSelectedDays((prev) => [...prev, day]);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (daysOffCount > 0 && selectedDays.length !== daysOffCount) {
      notifyToast(
        'error',
        language === 'ar'
          ? `يرجى اختيار ${daysOffCount} يوم/أيام إجازة.`
          : `Please select ${daysOffCount} day(s) off.`
      );
      return;
    }
    setSaving(true);
    try {
      await requestNotificationPermission().catch(() => false);
      if (grade) {
        await updateProfile({ grade, linkedBookIds: selectedBookIds });
      }
      await saveInitialSetup(daysOffCount, selectedDays, dailyReminderTime);
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-dvh zaker-canvas flex items-center justify-center px-4 py-8">
      <motion.form
        onSubmit={handleSave}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card w-full max-w-xl rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-3.5">
          <ZakerLogo size={46} />
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold">{t.setupTitle}</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {t.setupSubtitle}
            </p>
          </div>
        </div>

        {/* Grade Selection (Madrasetna Plus) */}
        <div className="space-y-2.5">
          <label className="text-sm font-bold flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#74E5ED]" />
            <span>{t.grade}</span>
          </label>
          <select
            required
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full rounded-2xl glass-subtle px-4 py-3 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[46px]"
          >
            {(['primary', 'prep', 'secondary'] as const).map((stageKey) => {
              const stageGrades = MADRASETNA_GRADES.filter((g) => g.stage === stageKey);
              const stageTitle = language === 'ar' ? stageGrades[0].stageAr : stageGrades[0].stageEn;
              return (
                <optgroup key={stageKey} label={stageTitle} className="bg-[#071426] text-[#74E5ED]">
                  {stageGrades.map((g) => (
                    <option key={g.id} value={g.id} className="bg-[#0E2544] text-white">
                      {language === 'ar' ? g.labelAr : g.labelEn}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>

        {/* Madrasetna Plus Book Selection */}
        {gradeBooks.length > 0 && (
          <div className="rounded-2xl glass-subtle p-3.5 space-y-2.5 border border-[#49C5FF]/20">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-[#74E5ED]">
                <BookOpen className="w-4 h-4" />
                <span>{t.selectBooksOnSignupHint}</span>
              </span>
              <span className="font-mono tabular-nums text-[#B7F36B]">
                {selectedBookIds.length}/{gradeBooks.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pe-1">
              {gradeBooks.map((bk) => {
                const selected = selectedBookIds.includes(bk.bookId);
                return (
                  <button
                    key={bk.bookId}
                    type="button"
                    onClick={() => toggleBook(bk.bookId)}
                    className={`px-2.5 py-2 rounded-xl text-start text-xs font-semibold flex items-center justify-between gap-2 transition cursor-pointer min-h-[38px] border ${
                      selected
                        ? 'bg-[#B7F36B]/15 border-[#B7F36B]/55 text-white'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">
                      {language === 'ar' ? bk.subjectAr : bk.subjectEn}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${
                        selected ? 'bg-[#B7F36B] text-[#071426]' : 'bg-white/10'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Question: Days off per week */}
        <div className="space-y-3">
          <label className="text-sm font-bold flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#49C5FF]" />
            <span>{t.daysOffQuestion}</span>
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { count: 2, label: t.twoDays },
              { count: 1, label: t.oneDay },
              { count: 0, label: t.noDaysOff },
            ].map((opt) => (
              <button
                key={opt.count}
                type="button"
                onClick={() => handleCountChange(opt.count)}
                className={`py-3 px-3 rounded-2xl text-sm font-bold transition cursor-pointer min-h-[44px] ${
                  daysOffCount === opt.count
                    ? 'btn-primary-glow'
                    : 'glass-subtle hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Select Specific Days Off */}
        {daysOffCount > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.selectDaysOffPrompt} ({selectedDays.length}/{daysOffCount})
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {ALL_DAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer min-h-[44px] ${
                      active
                        ? 'bg-[#B7F36B] text-[#071426] shadow-md'
                        : 'glass-subtle hover:bg-white/10'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{t.days[day]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Daily Reminder Time */}
        <div className="space-y-2.5">
          <label className="text-sm font-bold flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#74E5ED]" />
            <span>{t.dailyReminderLabel}</span>
          </label>
          <input
            type="time"
            required
            value={dailyReminderTime}
            onChange={(e) => setDailyReminderTime(e.target.value)}
            className="w-full rounded-2xl glass-subtle px-4 py-3 text-base font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary-glow w-full py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer min-h-[48px]"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{saving ? t.loading : t.saveAndContinue}</span>
        </button>
      </motion.form>
    </div>
  );
};
