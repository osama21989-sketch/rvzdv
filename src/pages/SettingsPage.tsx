import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  Shield,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { DayCode } from '../types';
import { MADRASETNA_GRADES, findGradeDefinition } from '../data/madrasetnaBooks';
import { PWAInstallButton } from '../components/PWAInstallButton';

const ALL_DAYS: DayCode[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const SettingsPage: React.FC = () => {
  const {
    user,
    language,
    setLanguage,
    theme,
    setTheme,
    updateProfile,
    requestNotificationPermission,
    changePhonePassword,
    logout,
    deleteAccount,
    notifyToast,
  } = useApp();
  const t = getTranslations(language);

  const [name, setName] = useState(user?.name || '');
  const [grade, setGrade] = useState(user?.grade || '');
  const [birthDate, setBirthDate] = useState(user?.birthDate || '');
  const [daysOffCount, setDaysOffCount] = useState(user?.daysOffCount ?? 1);
  const [daysOff, setDaysOff] = useState<DayCode[]>(user?.daysOff || ['fri']);
  const [dailyReminderTime, setDailyReminderTime] = useState(user?.dailyReminderTime || '16:00');
  const [saving, setSaving] = useState(false);

  // Change password (phone auth only)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  // Modals
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setGrade(user.grade || '');
    setBirthDate(user.birthDate || '');
    setDaysOffCount(user.daysOffCount ?? 1);
    setDaysOff(user.daysOff || []);
    setDailyReminderTime(user.dailyReminderTime || '16:00');
  }, [user]);

  const handleCountChange = (count: number) => {
    setDaysOffCount(count);
    if (count === 0) setDaysOff([]);
    else if (count === 1) setDaysOff((prev) => (prev.length > 0 ? [prev[0]] : ['fri']));
    else if (count === 2) {
      setDaysOff((prev) => {
        if (prev.length >= 2) return prev.slice(0, 2);
        if (prev.length === 1) return [prev[0], prev[0] === 'fri' ? 'sat' : 'fri'];
        return ['fri', 'sat'];
      });
    }
  };

  const toggleDay = (d: DayCode) => {
    if (daysOffCount === 0) return;
    if (daysOff.includes(d)) {
      setDaysOff((prev) => prev.filter((x) => x !== d));
    } else if (daysOff.length >= daysOffCount) {
      setDaysOff((prev) => [...prev.slice(1), d]);
    } else {
      setDaysOff((prev) => [...prev, d]);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notifyToast('error', t.errRequiredFields);
      return;
    }
    if (daysOffCount > 0 && daysOff.length !== daysOffCount) {
      notifyToast(
        'error',
        language === 'ar'
          ? `يرجى تحديد ${daysOffCount} يوم/أيام إجازة.`
          : `Please select ${daysOffCount} day(s) off.`
      );
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        grade: grade.trim(),
        birthDate,
        daysOffCount,
        daysOff: daysOff.slice(0, daysOffCount),
        dailyReminderTime,
      });
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      notifyToast('error', t.errPasswordLength);
      return;
    }
    if (newPassword !== confirmPassword) {
      notifyToast('error', t.errPasswordMismatch);
      return;
    }
    setPwLoading(true);
    try {
      await changePhonePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setPwLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      notifyToast('success', t.deletedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold">{t.settingsTitle}</h1>
        <PWAInstallButton language={language} compact />
      </div>

      {/* Profile & Preferences Form */}
      <form onSubmit={handleSaveProfile} className="glass-card rounded-3xl p-6 space-y-6">
        <h2 className="text-base font-extrabold">{t.profileSection}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-300">
              {t.fullName}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-300">
              {t.grade}
            </label>
            <select
              value={findGradeDefinition(grade)?.id || ''}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm bg-transparent min-h-[42px]"
            >
              <option value="" className="bg-[#0E2544] text-slate-300">
                {t.selectGradePrompt}
              </option>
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

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-300">
              {t.birthDate}
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm font-mono tabular-nums"
            />
          </div>
        </div>

        {/* Language & Theme */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
          <div className="space-y-2">
            <label className="text-xs font-bold">{t.languageLabel}</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer min-h-[42px] ${
                  language === 'ar' ? 'btn-primary-glow' : 'glass-subtle'
                }`}
              >
                {t.arabic}
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer min-h-[42px] ${
                  language === 'en' ? 'btn-primary-glow' : 'glass-subtle'
                }`}
              >
                {t.english}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold">{t.themeLabel}</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px] ${
                  theme === 'dark' ? 'btn-primary-glow' : 'glass-subtle'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{t.darkTheme}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px] ${
                  theme === 'light' ? 'btn-primary-glow' : 'glass-subtle'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{t.lightTheme}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Days Off & Daily Reminder */}
        <div className="space-y-4 pt-2 border-t border-white/10">
          <div className="space-y-2">
            <label className="text-xs font-bold">{t.daysOffQuestion}</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { count: 2, label: t.twoDays },
                { count: 1, label: t.oneDay },
                { count: 0, label: t.noDaysOff },
              ].map((o) => (
                <button
                  key={o.count}
                  type="button"
                  onClick={() => handleCountChange(o.count)}
                  className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer min-h-[42px] ${
                    daysOffCount === o.count ? 'btn-primary-glow' : 'glass-subtle'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {daysOffCount > 0 && (
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {ALL_DAYS.map((d) => {
                const active = daysOff.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer min-h-[40px] ${
                      active ? 'bg-[#B7F36B] text-[#071426]' : 'glass-subtle'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{t.days[d]}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs font-bold">{t.dailyReminderLabel}</label>
              <input
                type="time"
                value={dailyReminderTime}
                onChange={(e) => setDailyReminderTime(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                const ok = await requestNotificationPermission();
                notifyToast(
                  ok ? 'success' : 'info',
                  ok ? t.notificationsGranted : t.enableNotifications
                );
              }}
              className="py-2.5 px-4 rounded-2xl glass-subtle hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[42px]"
            >
              <Bell className="w-4 h-4 text-[#49C5FF]" />
              <span>
                {user?.notificationsEnabled ? t.notificationsGranted : t.enableNotifications}
              </span>
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary-glow px-6 py-3 rounded-2xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer min-h-[44px]"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{saving ? t.loading : t.saveSettings}</span>
        </button>
      </form>

      {/* Change Password for Phone Accounts */}
      {user?.authMethod === 'phone' && (
        <form onSubmit={handleChangePassword} className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#74E5ED]" />
            <span>{t.changePasswordTitle}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              required
              placeholder={t.currentPassword}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="rounded-2xl glass-subtle px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder={t.newPassword}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="rounded-2xl glass-subtle px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder={t.confirmNewPassword}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="rounded-2xl glass-subtle px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={pwLoading}
            className="btn-secondary-glow px-5 py-2.5 rounded-2xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer min-h-[42px]"
          >
            {pwLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.updatePasswordBtn}</span>
          </button>
        </form>
      )}

      {/* Legal & Account Actions */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="px-4 py-2.5 rounded-xl glass-subtle hover:bg-white/15 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Shield className="w-4 h-4 text-[#49C5FF]" />
            <span>{t.privacyPolicy}</span>
          </button>
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="px-4 py-2.5 rounded-xl glass-subtle hover:bg-white/15 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{t.termsOfUse}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={logout}
            className="px-5 py-3 rounded-2xl glass-subtle hover:bg-white/15 text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[44px]"
          >
            <LogOut className="w-4 h-4 text-[#74E5ED]" />
            <span>{t.logout}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="px-5 py-3 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-300 hover:bg-rose-500/25 text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[44px]"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.deleteAccount}</span>
          </button>
        </div>
      </div>

      {/* Legal Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {legalModal === 'privacy' ? t.privacyPolicy : t.termsOfUse}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-2 rounded-xl hover:bg-white/10 cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {legalModal === 'privacy' ? t.privacyPolicyText : t.termsOfUseText}
            </p>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="btn-primary-glow w-full py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#FF648E]">{t.deleteAccount}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.deleteAccountConfirm}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="flex-1 py-2.5 rounded-xl glass-subtle text-sm font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.confirmDelete}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
