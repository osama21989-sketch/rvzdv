import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckSquare,
  Clock,
  Crown,
  FolderOpen,
  Home,
  Library,
  Loader2,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ProPlanModal } from './components/ProPlanModal';
import { ZakerLogo } from './components/ZakerLogo';
import { getTranslations } from './i18n';
import { AppRoute } from './types';
import { OnboardingPage } from './pages/OnboardingPage';
import { AuthPage } from './pages/AuthPage';
import { InitialSetupPage } from './pages/InitialSetupPage';
import { DashboardPage } from './pages/DashboardPage';
import { TasksPage } from './pages/TasksPage';
import { LibraryPage } from './pages/LibraryPage';
import { FilesPage } from './pages/FilesPage';
import { PomodoroPage } from './pages/PomodoroPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ReportsPage } from './pages/ReportsPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { MorePage } from './pages/MorePage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const MainShell: React.FC = () => {
  const {
    isBooting,
    hasSeenOnboarding,
    user,
    language,
    route,
    setRoute,
    setProModalOpen,
    logout,
    toasts,
    dismissToast,
  } = useApp();
  const t = getTranslations(language);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleSidebarLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  if (isBooting) {
    return (
      <div className="min-h-dvh zaker-canvas flex flex-col items-center justify-center gap-4">
        <ZakerLogo size={64} />
        <Loader2 className="w-6 h-6 text-[#49C5FF] animate-spin" />
      </div>
    );
  }

  if (!hasSeenOnboarding && !user) {
    return (
      <>
        <OnboardingPage />
        <OfflineIndicator language={language} />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage />
        <OfflineIndicator language={language} />
      </>
    );
  }

  if (!user.onboardingCompleted) {
    return (
      <>
        <InitialSetupPage />
        <OfflineIndicator language={language} />
      </>
    );
  }

  const desktopNav: { id: AppRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Home },
    { id: 'tasks', label: t.nav.tasks, icon: CheckSquare },
    { id: 'library', label: t.nav.library, icon: Library },
    { id: 'files', label: t.nav.files, icon: FolderOpen },
    { id: 'pomodoro', label: t.nav.pomodoro, icon: Clock },
    { id: 'ai', label: t.nav.ai, icon: Sparkles },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'achievements', label: t.nav.achievements, icon: Award },
    { id: 'profile', label: t.nav.profile, icon: User },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const mobileBottomNav: { id: AppRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Home },
    { id: 'tasks', label: t.nav.tasks, icon: CheckSquare },
    { id: 'ai', label: t.nav.aiShort, icon: Sparkles },
    { id: 'profile', label: t.nav.profileShort, icon: User },
    { id: 'more', label: t.nav.more, icon: Menu },
  ];

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'tasks':
        return <TasksPage />;
      case 'library':
        return <LibraryPage />;
      case 'files':
        return <FilesPage />;
      case 'pomodoro':
        return <PomodoroPage />;
      case 'ai':
        return <AIAssistantPage />;
      case 'reports':
        return <ReportsPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'more':
        return <MorePage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  const isMoreSubRoute =
    route === 'more' ||
    route === 'library' ||
    route === 'files' ||
    route === 'reports' ||
    route === 'pomodoro' ||
    route === 'achievements' ||
    route === 'settings';

  return (
    <div className="min-h-dvh zaker-canvas flex">
      {/* Desktop Glass Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-e border-white/10 glass-card rounded-none p-5 justify-between sticky top-0 h-dvh">
        <div className="space-y-6 min-h-0 flex flex-col">
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className="flex items-center gap-3 text-start cursor-pointer"
          >
            <ZakerLogo size={40} />
            <div>
              <span className="text-base font-extrabold block leading-tight">{t.appTitleFull}</span>
              <span className="text-[11px] text-[#74E5ED]">{t.taglineEn}</span>
            </div>
          </button>

          <nav className="space-y-1.5 overflow-y-auto pe-1">
            {desktopNav.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition cursor-pointer min-h-[44px] ${
                    active
                      ? 'btn-primary-glow'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setProModalOpen(true)}
            className="w-full py-2.5 px-3 rounded-2xl btn-secondary-glow text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <Crown className="w-4 h-4" />
            <span>{t.upgradeToProBtn}</span>
          </button>
          <PWAInstallButton language={language} />
          <button
            type="button"
            onClick={() => setRoute('profile')}
            className="w-full glass-subtle hover:bg-white/15 rounded-2xl p-3 flex items-center justify-between text-xs transition cursor-pointer min-h-[42px]"
          >
            <span className="font-bold truncate">{user.name}</span>
            <span className="font-mono tabular-nums text-[#B7F36B] font-bold shrink-0">
              {user.xp || 0} XP
            </span>
          </button>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleSidebarLogout}
            className="w-full py-2.5 px-3 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-200 hover:bg-rose-500/25 text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer min-h-[40px]"
          >
            {loggingOut ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogOut className="w-3.5 h-3.5" />
            )}
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-3 sm:px-4 flex items-center justify-between gap-2 glass-card rounded-none border-b border-white/10">
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className="flex items-center gap-2 cursor-pointer shrink-0"
          >
            <ZakerLogo size={32} />
            <span className="text-sm font-extrabold tracking-wide whitespace-nowrap">
              {t.appTitleFull}
            </span>
          </button>

          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setRoute('profile')}
              className="px-2.5 py-1.5 rounded-xl glass-subtle hover:bg-white/15 text-[11px] font-bold inline-flex items-center gap-1.5 min-w-0 max-w-[125px] cursor-pointer"
              title={user.name}
            >
              <User className="w-3.5 h-3.5 text-[#49C5FF] shrink-0" />
              <span className="truncate">{user.name}</span>
            </button>
            <button
              type="button"
              onClick={() => setRoute('ai')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                route === 'ai'
                  ? 'btn-primary-glow'
                  : 'glass-subtle hover:bg-white/15 text-[#9B83FF]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>AI</span>
            </button>
            <button
              type="button"
              onClick={() => setProModalOpen(true)}
              className="px-2.5 py-1.5 rounded-xl btn-secondary-glow text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{t.proBadge}</span>
            </button>
            <PWAInstallButton language={language} compact />
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {renderPage()}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (5 Tabs) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 glass-card rounded-none border-t border-white/15 grid grid-cols-5 items-center"
      >
        {mobileBottomNav.map((item) => {
          const Icon = item.icon;
          const active =
            item.id === 'more' ? isMoreSubRoute : route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                active ? 'text-[#49C5FF]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-bold truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Stack */}
      <div className="fixed top-16 lg:top-5 end-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold shadow-xl backdrop-blur-md flex items-center justify-between gap-2 border ${
              toast.type === 'error'
                ? 'bg-rose-950/90 border-rose-400/40 text-rose-100'
                : toast.type === 'success'
                  ? 'bg-[#0E2544]/95 border-[#B7F36B]/45 text-[#B7F36B]'
                  : 'bg-[#0E2544]/95 border-[#49C5FF]/40 text-white'
            }`}
          >
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
              aria-label={t.close}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <ProPlanModal />
      <OfflineIndicator language={language} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
