import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { formatGradeLabel } from '../data/madrasetnaBooks';

const SUBSCRIPTION_PHONE = '01283326737';
const WHATSAPP_INTL_PHONE = '201283326737';

export const ProPlanModal: React.FC = () => {
  const { language, user, proModalOpen, setProModalOpen, notifyToast } = useApp();
  const t = getTranslations(language);

  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'term'>('monthly');
  const [studentName, setStudentName] = useState(user?.name || '');
  const [studentPhone, setStudentPhone] = useState(user?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState<'vodafone' | 'instapay'>('vodafone');
  const [copied, setCopied] = useState(false);

  const gradeText = formatGradeLabel(user?.grade, language);

  const whatsappUrl = useMemo(() => {
    const planText =
      selectedPlan === 'monthly'
        ? language === 'ar'
          ? 'اشتراك شهري (49 ج.م)'
          : 'Monthly Plan (49 EGP)'
        : language === 'ar'
          ? 'اشتراك ترم كامل (199 ج.م)'
          : 'Full Term Plan (199 EGP)';
    const methodText =
      paymentMethod === 'vodafone'
        ? language === 'ar'
          ? 'فودافون كاش'
          : 'Vodafone Cash'
        : language === 'ar'
          ? 'إنستا باي InstaPay'
          : 'InstaPay';

    const message =
      language === 'ar'
        ? `مرحباً، أرغب في الاشتراك في خطة ZAKER Pro\nالاسم: ${studentName || user?.name || ''}\nالصف الدراسي: ${gradeText}\nرقم الهاتف: ${studentPhone || user?.phone || ''}\nالباقة: ${planText}\nطريقة الدفع: ${methodText}`
        : `Hello, I want to subscribe to ZAKER Pro\nName: ${studentName || user?.name || ''}\nGrade: ${gradeText}\nPhone: ${studentPhone || user?.phone || ''}\nPlan: ${planText}\nPayment Method: ${methodText}`;

    return `https://wa.me/${WHATSAPP_INTL_PHONE}?text=${encodeURIComponent(message)}`;
  }, [selectedPlan, studentName, studentPhone, paymentMethod, gradeText, language, user]);

  if (!proModalOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUBSCRIPTION_PHONE);
      setCopied(true);
      notifyToast('success', `${t.copiedNumber}: ${SUBSCRIPTION_PHONE}`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notifyToast('info', SUBSCRIPTION_PHONE);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="glass-card w-full max-w-3xl rounded-3xl p-6 sm:p-8 space-y-6 my-auto border border-[#9B83FF]/35">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl btn-secondary-glow flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">{t.proTitle}</h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mt-0.5">
                {t.proSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setProModalOpen(false)}
            className="p-2 rounded-xl hover:bg-white/10 cursor-pointer shrink-0"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free vs Pro Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-subtle rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#74E5ED]">{t.freePlanTitle}</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {t.freeFeatures.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#B7F36B] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl p-5 space-y-3 bg-gradient-to-br from-[#9B83FF]/20 via-[#49C5FF]/15 to-[#0E2544]/80 border border-[#9B83FF]/45">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2 text-white">
                <Sparkles className="w-4 h-4 text-[#B7F36B]" />
                <span>{t.proPlanTitle}</span>
              </h3>
              <span className="text-xs font-extrabold font-mono text-[#B7F36B]">
                {selectedPlan === 'monthly' ? '49 EGP' : '199 EGP'}
              </span>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-200">
              {t.proFeatures.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Crown className="w-4 h-4 text-[#B7F36B] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Plan Duration + Transfer Number */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-300">
              {t.proPlanTitle}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedPlan('monthly')}
                className={`py-3 px-3 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer min-h-[46px] ${
                  selectedPlan === 'monthly' ? 'btn-secondary-glow' : 'glass-subtle'
                }`}
              >
                {t.monthlyPlan}
              </button>
              <button
                type="button"
                onClick={() => setSelectedPlan('term')}
                className={`py-3 px-3 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer min-h-[46px] ${
                  selectedPlan === 'term' ? 'btn-secondary-glow' : 'glass-subtle'
                }`}
              >
                {t.termPlan}
              </button>
            </div>
          </div>

          <div className="glass-subtle rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-400">
                {t.transferNumberLabel}
              </p>
              <p dir="ltr" className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#B7F36B]">
                {SUBSCRIPTION_PHONE}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl glass-card hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[40px]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#B7F36B]" /> : <Copy className="w-3.5 h-3.5 text-[#49C5FF]" />}
              <span>{copied ? t.copiedNumber : t.copyNumber}</span>
            </button>
          </div>
        </div>

        {/* Subscriber Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder={t.fullName}
            className="rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#9B83FF]"
          />
          <input
            type="tel"
            dir="ltr"
            value={studentPhone}
            onChange={(e) => setStudentPhone(e.target.value)}
            placeholder={t.phone}
            className="rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#9B83FF]"
          />
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as 'vodafone' | 'instapay')}
            className="rounded-2xl glass-subtle px-3.5 py-2.5 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-[#9B83FF]"
          >
            <option value="vodafone" className="bg-[#0E2544] text-white">
              {language === 'ar' ? 'فودافون كاش (01283326737)' : 'Vodafone Cash (01283326737)'}
            </option>
            <option value="instapay" className="bg-[#0E2544] text-white">
              {language === 'ar' ? 'إنستا باي InstaPay (01283326737)' : 'InstaPay (01283326737)'}
            </option>
          </select>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary-glow w-full py-3.5 px-5 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2.5 min-h-[50px]"
        >
          <MessageCircle className="w-5 h-5" />
          <span>{t.sendToWhatsapp}</span>
        </a>
      </div>
    </div>
  );
};
