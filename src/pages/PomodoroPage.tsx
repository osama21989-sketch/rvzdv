import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { PomodoroMode } from '../types';
import { playGentleChime, showSystemNotification } from '../utils/helpers';

type Phase = 'focus' | 'short_break' | 'long_break';

export const PomodoroPage: React.FC = () => {
  const { language, tasks, sessions, logStudySession, notifyToast } = useApp();
  const t = getTranslations(language);

  const [mode, setMode] = useState<PomodoroMode>('25');
  const [customMinutes, setCustomMinutes] = useState<number>(35);
  const [longBreakMinutes, setLongBreakMinutes] = useState<number>(20);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  const [phase, setPhase] = useState<Phase>('focus');
  const [round, setRound] = useState<number>(1);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const getFocusMinutes = (m: PomodoroMode, custom: number) => {
    if (m === '15') return 15;
    if (m === '25') return 25;
    if (m === '50') return 50;
    return Math.max(1, Math.min(120, custom));
  };

  const getShortBreakMinutes = (m: PomodoroMode, custom: number) => {
    if (m === '50') return 10;
    if (m === 'custom' && custom >= 45) return 10;
    return 5;
  };

  const totalPhaseSeconds = useMemo(() => {
    if (phase === 'focus') return getFocusMinutes(mode, customMinutes) * 60;
    if (phase === 'short_break') return getShortBreakMinutes(mode, customMinutes) * 60;
    return longBreakMinutes * 60;
  }, [phase, mode, customMinutes, longBreakMinutes]);

  const [secondsLeft, setSecondsLeft] = useState<number>(totalPhaseSeconds);
  const endAtRef = useRef<number | null>(null);
  const completedLockRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(totalPhaseSeconds);
      endAtRef.current = null;
    }
  }, [totalPhaseSeconds, isRunning]);

  const handlePhaseFinish = async () => {
    if (completedLockRef.current) return;
    completedLockRef.current = true;
    setIsRunning(false);
    endAtRef.current = null;
    playGentleChime();

    if (phase === 'focus') {
      const focusMins = getFocusMinutes(mode, customMinutes);
      const linked = tasks.find((tk) => tk.taskId === selectedTaskId);
      const subject = linked ? linked.subject : language === 'ar' ? 'مذاكرة عامة' : 'General Study';

      try {
        await logStudySession({
          taskId: linked?.taskId || '',
          subject,
          mode,
          duration: focusMins,
        });
        notifyToast('success', t.sessionSavedMsg);
      } catch (err) {
        notifyToast('error', err instanceof Error ? err.message : String(err));
      }

      const notifTitle = language === 'ar' ? 'انتهت جلسة التركيز!' : 'Focus Session Complete!';
      const notifBody =
        round >= 4
          ? language === 'ar'
            ? `أكملت 4 جولات! حان وقت استراحة طويلة (${longBreakMinutes} دقيقة).`
            : `4 rounds complete! Time for a ${longBreakMinutes}-min long break.`
          : language === 'ar'
            ? 'أحسنت! خذ استراحة قصيرة الآن.'
            : 'Great work! Take a short break now.';
      showSystemNotification(notifTitle, notifBody);

      if (round >= 4) {
        setPhase('long_break');
        setSecondsLeft(longBreakMinutes * 60);
      } else {
        setPhase('short_break');
        setSecondsLeft(getShortBreakMinutes(mode, customMinutes) * 60);
      }
    } else {
      const notifTitle = language === 'ar' ? 'انتهت الاستراحة!' : 'Break Finished!';
      const notifBody =
        language === 'ar' ? 'مستعد لجولة تركيز جديدة؟' : 'Ready for your next focus round?';
      showSystemNotification(notifTitle, notifBody);

      if (phase === 'long_break') {
        setRound(1);
      } else {
        setRound((r) => Math.min(4, r + 1));
      }
      setPhase('focus');
      setSecondsLeft(getFocusMinutes(mode, customMinutes) * 60);
    }

    window.setTimeout(() => {
      completedLockRef.current = false;
    }, 800);
  };

  useEffect(() => {
    if (!isRunning) return;
    if (!endAtRef.current) {
      endAtRef.current = Date.now() + secondsLeft * 1000;
    }

    const interval = window.setInterval(() => {
      if (!endAtRef.current) return;
      const diff = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff <= 0) {
        window.clearInterval(interval);
        handlePhaseFinish();
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const handleStartPause = () => {
    if (isRunning) {
      setIsRunning(false);
      endAtRef.current = null;
    } else {
      endAtRef.current = Date.now() + secondsLeft * 1000;
      setIsRunning(true);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    endAtRef.current = null;
    setSecondsLeft(totalPhaseSeconds);
  };

  const handleModeSelect = (nextMode: PomodoroMode) => {
    setIsRunning(false);
    endAtRef.current = null;
    setPhase('focus');
    setMode(nextMode);
  };

  const handleSwitchPhase = () => {
    setIsRunning(false);
    endAtRef.current = null;
    if (phase === 'focus') {
      const nextP: Phase = round >= 4 ? 'long_break' : 'short_break';
      setPhase(nextP);
    } else {
      if (phase === 'long_break') setRound(1);
      else setRound((r) => Math.min(4, r + 1));
      setPhase('focus');
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = totalPhaseSeconds > 0 ? ((totalPhaseSeconds - secondsLeft) / totalPhaseSeconds) * 100 : 0;
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (pct / 100) * circumference;

  const todayMinutes = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return sessions
      .filter((s) => s.completed && s.dateKey === today)
      .reduce((sum, s) => sum + s.duration, 0);
  }, [sessions]);

  const activeTasks = tasks.filter((tk) => tk.status !== 'completed');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold">{t.pomodoroTitle}</h1>
        <div className="text-xs sm:text-sm font-semibold text-[#74E5ED] font-mono tabular-nums">
          {t.today}: {todayMinutes} {t.minutes}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main Timer Ring Card */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-between gap-6">
          {/* Phase & Round Info */}
          <div className="w-full flex items-center justify-between text-xs sm:text-sm font-bold">
            <span
              className={
                phase === 'focus'
                  ? 'text-[#49C5FF]'
                  : phase === 'short_break'
                    ? 'text-[#B7F36B]'
                    : 'text-[#9B83FF]'
              }
            >
              {phase === 'focus'
                ? t.focusPhase
                : phase === 'short_break'
                  ? t.shortBreakPhase
                  : t.longBreakPhase}
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {t.roundLabel} {round} {t.ofRounds}
            </span>
          </div>

          {/* Progress Ring */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
              <circle
                cx="130"
                cy="130"
                r={radius}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeWidth="12"
                fill="none"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                stroke={phase === 'focus' ? '#49C5FF' : phase === 'short_break' ? '#B7F36B' : '#9B83FF'}
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl sm:text-6xl font-extrabold font-mono tabular-nums tracking-tight">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
              <span className="text-xs text-slate-400 mt-2">
                {phase === 'focus'
                  ? `${getShortBreakMinutes(mode, customMinutes)} ${t.minutes} ${t.shortBreakPhase}`
                  : t.focusPhase}
              </span>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={handleStartPause}
              className="btn-primary-glow px-7 py-3.5 rounded-2xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[48px]"
            >
              {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              <span>
                {isRunning
                  ? t.pauseTimer
                  : secondsLeft < totalPhaseSeconds
                    ? t.resumeTimer
                    : t.startTimer}
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-3.5 rounded-2xl glass-subtle hover:bg-white/15 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer min-h-[48px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.resetTimer}</span>
            </button>

            <button
              type="button"
              onClick={handleSwitchPhase}
              className="px-4 py-3.5 rounded-2xl glass-subtle hover:bg-white/15 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer min-h-[48px]"
            >
              {phase === 'focus' ? (
                <Coffee className="w-4 h-4 text-[#B7F36B]" />
              ) : (
                <SkipForward className="w-4 h-4 text-[#49C5FF]" />
              )}
              <span>{phase === 'focus' ? t.switchToBreak : t.switchToFocus}</span>
            </button>
          </div>
        </div>

        {/* Settings & Task Link Panel */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.focusPhase}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['15', '25', '50', 'custom'] as PomodoroMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeSelect(m)}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-bold transition cursor-pointer min-h-[44px] font-mono tabular-nums ${
                      mode === m ? 'btn-primary-glow' : 'glass-subtle hover:bg-white/10'
                    }`}
                  >
                    {m === 'custom' ? (language === 'ar' ? 'مخصص' : 'Custom') : `${m}m`}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'custom' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{t.customMinutes}</span>
                  <span className="font-mono tabular-nums text-[#49C5FF]">
                    {customMinutes} {t.minutes}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={120}
                  step={5}
                  value={customMinutes}
                  onChange={(e) => {
                    setIsRunning(false);
                    setCustomMinutes(Number(e.target.value));
                  }}
                  className="w-full accent-[#49C5FF]"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{t.longBreakDuration}</span>
                <span className="font-mono tabular-nums text-[#9B83FF]">
                  {longBreakMinutes} {t.minutes}
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={30}
                step={5}
                value={longBreakMinutes}
                onChange={(e) => setLongBreakMinutes(Number(e.target.value))}
                className="w-full accent-[#9B83FF]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.linkedTask}
              </label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-4 py-3 text-sm bg-transparent min-h-[44px]"
              >
                <option value="" className="bg-[#0E2544] text-white">
                  {t.noLinkedTask}
                </option>
                {activeTasks.map((tk) => (
                  <option key={tk.taskId} value={tk.taskId} className="bg-[#0E2544] text-white">
                    {tk.subject} — {tk.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="glass-subtle rounded-2xl p-4 text-xs text-slate-500 dark:text-slate-300 leading-relaxed space-y-1">
            <p>• 15 {t.minutes} → 5 {t.minutes} {t.shortBreakPhase}</p>
            <p>• 25 {t.minutes} → 5 {t.minutes} {t.shortBreakPhase}</p>
            <p>• 50 {t.minutes} → 10 {t.minutes} {t.shortBreakPhase}</p>
            <p>• 4 {t.roundLabel} → {longBreakMinutes} {t.minutes} {t.longBreakPhase}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
