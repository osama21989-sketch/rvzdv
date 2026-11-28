import React from 'react';
import { Award, BarChart3, Clock, Crown, FolderOpen, Library, Settings, Sparkles, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const MorePage: React.FC = () => {
  const { language, setRoute, setProModalOpen, user } = useApp();
  const t = getTranslations(language);

  const items = [
    {
      route: 'profile' as const,
      icon: User,
      color: 'text-[#B7F36B]',
      title: t.nav.profile,
      subtitle: `${user?.name || ''} · ${user?.xp || 0} XP`,
    },
    {
      route: 'library' as const,
      icon: Library,
      color: 'text-[#49C5FF]',
      title: t.nav.library,
      subtitle: t.libraryTitle,
    },
    {
      route: 'reports' as const,
      icon: BarChart3,
      color: 'text-[#B7F36B]',
      title: t.nav.reports,
      subtitle: t.reportsTitle,
    },
    {
      route: 'files' as const,
      icon: FolderOpen,
      color: 'text-[#74E5ED]',
      title: t.photosTab,
      subtitle: t.filesSubtitle,
    },
    {
      route: 'pomodoro' as const,
      icon: Clock,
      color: 'text-[#74E5ED]',
      title: t.nav.pomodoro,
      subtitle: t.pomodoroTitle,
    },
    {
      route: 'ai' as const,
      icon: Sparkles,
      color: 'text-[#9B83FF]',
      title: t.nav.ai,
      subtitle: t.aiTitle,
    },
    {
      route: 'achievements' as const,
      icon: Award,
      color: 'text-[#B7F36B]',
      title: t.nav.achievements,
      subtitle: t.achievementsTitle,
    },
    {
      route: 'settings' as const,
      icon: Settings,
      color: 'text-[#49C5FF]',
      title: t.nav.settings,
      subtitle: t.settingsTitle,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold">{t.nav.more}</h1>
        <PWAInstallButton language={language} compact />
      </div>

      {/* ZAKER Pro Banner */}
      <button
        type="button"
        onClick={() => setProModalOpen(true)}
        className="w-full rounded-3xl p-5 bg-gradient-to-r from-[#9B83FF]/25 via-[#49C5FF]/20 to-[#0E2544]/90 border border-[#9B83FF]/45 flex items-center justify-between gap-4 text-start hover:brightness-110 transition cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-3.5 rounded-2xl btn-secondary-glow shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold truncate">{t.proTitle}</h2>
            <p className="text-xs text-slate-300 truncate">{t.proSubtitle}</p>
          </div>
        </div>
        <span className="text-xs font-extrabold font-mono text-[#B7F36B] shrink-0">
          01283326737
        </span>
      </button>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => setRoute(item.route)}
              className="glass-card hover:bg-white/15 rounded-3xl p-5 flex items-center gap-4 text-start transition cursor-pointer min-h-[76px]"
            >
              <div className="p-3.5 rounded-2xl glass-subtle shrink-0">
                <Icon className={`w-6 h-6 ${item.color}`} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold">{item.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
