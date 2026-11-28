import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Camera, Clock, Sparkles, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { ZakerLogo } from '../components/ZakerLogo';

export const OnboardingPage: React.FC = () => {
  const { language, setLanguage, completeOnboardingSplash } = useApp();
  const t = getTranslations(language);
  const isRtl = language === 'ar';

  const highlights = [
    {
      icon: CheckCircle2,
      color: 'text-[#B7F36B]',
      title: isRtl ? 'تنظيم الواجبات والجدول' : 'Smart Task & Homework Organizer',
      desc: isRtl ? 'رتب مهامك الدراسية حسب الأولوية والموعد' : 'Track assignments by subject, due time, and priority',
    },
    {
      icon: Camera,
      color: 'text-[#49C5FF]',
      title: isRtl ? 'تصوير الورقة وتذكير مستقل' : 'Homework Photos & Independent Alerts',
      desc: isRtl ? 'تذكير تلقائي بعد 30 دقيقة يتوقف عند حل الورقة' : '30-min reminders per task that stop once solved',
    },
    {
      icon: Clock,
      color: 'text-[#74E5ED]',
      title: isRtl ? 'مؤقت تركيز Pomodoro' : 'Pomodoro Focus Engine',
      desc: isRtl ? 'جلسات تركيز مع استراحات ذكية وحفظ للساعات' : '15/25/50m or custom sessions with break cycles',
    },
    {
      icon: Sparkles,
      color: 'text-[#9B83FF]',
      title: isRtl ? 'مساعد ذكاء اصطناعي' : 'AI Study Coach',
      desc: isRtl ? 'خطط مذاكرة ذكية، شرح دروس وتحليل أوراق الأسئلة' : 'Personalized plans, lesson tutoring, and image analysis',
    },
  ];

  return (
    <div className="min-h-dvh zaker-canvas flex flex-col justify-center items-center px-4 py-8 sm:px-6 lg:px-10">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left/Main Hero Card */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-7 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <ZakerLogo size={54} />
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.appTitleFull}</h1>
                  <p className="text-xs sm:text-sm text-[#74E5ED] font-medium">{t.taglineEn}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight text-balance">
                {t.tagline}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t.onboardingDesc}
              </p>
            </div>

            {/* Language Selector */}
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.chooseLang}
              </p>
              <div className="inline-flex p-1.5 rounded-2xl glass-subtle gap-1.5">
                <button
                  type="button"
                  onClick={() => setLanguage('ar')}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer min-h-[44px] whitespace-nowrap ${
                    language === 'ar'
                      ? 'btn-primary-glow'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {t.arabic}
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer min-h-[44px] whitespace-nowrap ${
                    language === 'en'
                      ? 'btn-primary-glow'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {t.english}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={completeOnboardingSplash}
              className="btn-primary-glow w-full sm:w-auto px-8 py-4 rounded-2xl text-base font-bold inline-flex items-center justify-center gap-3 cursor-pointer min-h-[48px]"
            >
              <span>{t.getStarted}</span>
              {isRtl ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Right Feature Grid */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-center gap-4">
          {highlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="glass-subtle rounded-2xl p-4 flex items-start gap-3.5 transition-transform hover:-translate-y-0.5"
              >
                <div className="p-2.5 rounded-xl bg-white/5 shrink-0">
                  <Icon className={`w-5 h-5 ${item.color}`} />
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-bold">{item.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
