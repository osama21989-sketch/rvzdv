import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Calendar, Check, Globe, GraduationCap, KeyRound, Loader2, Lock, Mail, Phone, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { ZakerLogo } from '../components/ZakerLogo';
import { MADRASETNA_GRADES } from '../data/madrasetnaBooks';
import { useBooks } from '../hooks/useBooks';
import { validateEmailClient, validatePhoneClient } from '../utils/helpers';

export const AuthPage: React.FC = () => {
  const {
    language,
    setLanguage,
    signInWithGoogle,
    loginWithPhone,
    registerWithPhone,
    resetPhonePassword,
    notifyToast,
  } = useApp();
  const t = getTranslations(language);

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login fields
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [grade, setGrade] = useState('primary_5');
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { books: gradeBooks } = useBooks(grade);

  useEffect(() => {
    setSelectedBookIds(gradeBooks.map((b) => b.bookId));
  }, [grade, gradeBooks]);

  const toggleSignupBook = (bookId: string) => {
    setSelectedBookIds((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId]
    );
  };

  // Forgot Password modal
  const [showReset, setShowReset] = useState(false);
  const [resetPhone, setResetPhone] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetBirth, setResetBirth] = useState('');
  const [resetPass, setResetPass] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validatePhoneClient(loginPhone)) {
      setErrorMsg(t.errInvalidPhone);
      return;
    }
    if (!loginPassword) {
      setErrorMsg(t.errRequiredFields);
      return;
    }
    setLoading(true);
    try {
      await loginWithPhone({ phone: loginPhone, password: loginPassword });
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim() || !birthDate || !grade.trim()) {
      setErrorMsg(t.errRequiredFields);
      return;
    }
    if (!validatePhoneClient(phone)) {
      setErrorMsg(t.errInvalidPhone);
      return;
    }
    if (!validateEmailClient(email)) {
      setErrorMsg(t.errInvalidEmail);
      return;
    }
    if (password.length < 8) {
      setErrorMsg(t.errPasswordLength);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t.errPasswordMismatch);
      return;
    }
    setLoading(true);
    try {
      await registerWithPhone({
        name: name.trim(),
        phone,
        birthDate,
        grade: grade.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        linkedBookIds: selectedBookIds,
      });
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      if (mode === 'signup') {
        localStorage.setItem('zaker_pending_grade', grade);
        localStorage.setItem('zaker_pending_books', JSON.stringify(selectedBookIds));
      }
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    if (!validatePhoneClient(resetPhone)) {
      setResetError(t.errInvalidPhone);
      return;
    }
    if (!validateEmailClient(resetEmail) || !resetBirth) {
      setResetError(t.errRequiredFields);
      return;
    }
    if (resetPass.length < 8) {
      setResetError(t.errPasswordLength);
      return;
    }
    if (resetPass !== resetConfirm) {
      setResetError(t.errPasswordMismatch);
      return;
    }
    setResetLoading(true);
    try {
      await resetPhonePassword({
        phone: resetPhone,
        email: resetEmail,
        birthDate: resetBirth,
        newPassword: resetPass,
        confirmPassword: resetConfirm,
      });
      notifyToast('success', t.savedSuccess);
      setShowReset(false);
      setResetPass('');
      setResetConfirm('');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : String(err));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-dvh zaker-canvas flex flex-col justify-center items-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-lg glass-card rounded-3xl p-6 sm:p-8 space-y-6"
      >
        {/* Top Row: Brand & Language Switcher */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ZakerLogo size={42} />
            <div>
              <h1 className="text-xl font-extrabold">{t.appTitleFull}</h1>
              <p className="text-xs text-[#74E5ED]">{t.taglineEn}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-subtle text-xs font-semibold hover:bg-white/10 transition cursor-pointer min-h-[40px]"
          >
            <Globe className="w-4 h-4 text-[#49C5FF]" />
            <span>{language === 'ar' ? 'English' : 'العربية'}</span>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-2xl glass-subtle gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-2.5 rounded-xl text-sm font-bold transition cursor-pointer min-h-[44px] ${
              mode === 'login' ? 'btn-primary-glow' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg('');
            }}
            className={`py-2.5 rounded-xl text-sm font-bold transition cursor-pointer min-h-[44px] ${
              mode === 'signup' ? 'btn-primary-glow' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.signupTab}
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs sm:text-sm text-rose-200 font-medium">
            {errorMsg}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#49C5FF]" />
                <span>{t.phone}</span>
              </label>
              <input
                type="tel"
                dir="ltr"
                required
                value={loginPhone}
                onChange={(e) => setLoginPhone(e.target.value)}
                placeholder={t.phonePlaceholder}
                className="w-full rounded-2xl glass-subtle px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#49C5FF]" />
                <span>{t.password}</span>
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowReset(true);
                  setResetError('');
                }}
                className="text-xs font-semibold text-[#49C5FF] hover:underline cursor-pointer"
              >
                {t.forgotPassword}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="btn-primary-glow w-full py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer min-h-[48px]"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? t.loading : t.loginBtn}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#49C5FF]" />
                  <span>{t.fullName}</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#49C5FF]" />
                  <span>{t.phone}</span>
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.phonePlaceholder}
                  className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#49C5FF]" />
                  <span>{t.birthDate}</span>
                </label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-[#49C5FF]" />
                  <span>{t.grade}</span>
                </label>
                <select
                  required
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[42px]"
                >
                  <option value="" disabled className="bg-[#0E2544] text-slate-300">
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
            </div>

            {gradeBooks.length > 0 && (
              <div className="rounded-2xl glass-subtle p-3.5 space-y-2.5 border border-[#49C5FF]/25">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-[#74E5ED]">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.selectBooksOnSignupHint}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[#B7F36B]">
                      {selectedBookIds.length}/{gradeBooks.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedBookIds(
                          selectedBookIds.length === gradeBooks.length
                            ? []
                            : gradeBooks.map((b) => b.bookId)
                        )
                      }
                      className="text-[11px] text-[#49C5FF] hover:underline cursor-pointer"
                    >
                      {selectedBookIds.length === gradeBooks.length
                        ? t.clearBooksSelection
                        : t.selectAllBooks}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pe-1">
                  {gradeBooks.map((bk) => {
                    const selected = selectedBookIds.includes(bk.bookId);
                    return (
                      <button
                        key={bk.bookId}
                        type="button"
                        onClick={() => toggleSignupBook(bk.bookId)}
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

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#49C5FF]" />
                <span>{t.email}</span>
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#49C5FF]" />
                  <span>{t.password}</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#49C5FF]" />
                  <span>{t.confirmPassword}</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="btn-primary-glow w-full py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer min-h-[48px]"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? t.loading : t.signupBtn}</span>
            </button>
          </form>
        )}

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-white/10" />
          <span>{t.orDivider}</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading || googleLoading}
          className="w-full py-3.5 px-4 rounded-2xl glass-subtle hover:bg-white/15 border border-white/15 text-sm font-bold flex items-center justify-center gap-3 transition disabled:opacity-60 cursor-pointer min-h-[48px]"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.68-3.76H1.38v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.38 14.34a7.19 7.19 0 0 1 0-4.68V6.56H1.38a12 12 0 0 0 0 10.88l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.38 6.56l4 3.1A7.17 7.17 0 0 1 12 4.75Z"
              />
            </svg>
          )}
          <span>{t.googleSignIn}</span>
        </button>

        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.parentConsentNote}
        </p>
      </motion.div>

      {/* Forgot Password Modal */}
      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#49C5FF]" />
                <span>{t.resetPasswordTitle}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowReset(false)}
                className="p-2 rounded-xl hover:bg-white/10 cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
              {t.resetPasswordDesc}
            </p>
            {resetError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 p-3 text-xs text-rose-200">
                {resetError}
              </div>
            )}
            <form onSubmit={handleResetPassword} className="space-y-3">
              <input
                type="tel"
                dir="ltr"
                required
                placeholder={t.phone}
                value={resetPhone}
                onChange={(e) => setResetPhone(e.target.value)}
                className="w-full rounded-xl glass-subtle px-3.5 py-2.5 text-sm"
              />
              <input
                type="email"
                dir="ltr"
                required
                placeholder={t.email}
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="w-full rounded-xl glass-subtle px-3.5 py-2.5 text-sm"
              />
              <input
                type="date"
                required
                value={resetBirth}
                onChange={(e) => setResetBirth(e.target.value)}
                className="w-full rounded-xl glass-subtle px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder={t.newPassword}
                value={resetPass}
                onChange={(e) => setResetPass(e.target.value)}
                className="w-full rounded-xl glass-subtle px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder={t.confirmNewPassword}
                value={resetConfirm}
                onChange={(e) => setResetConfirm(e.target.value)}
                className="w-full rounded-xl glass-subtle px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={resetLoading}
                className="btn-primary-glow w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {resetLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.resetPasswordBtn}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
