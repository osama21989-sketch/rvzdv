import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { StudyPlanResult } from '../types';
import { formatGradeLabel, getAllFirestoreBooks, getLocalBooksForGrade } from '../data/madrasetnaBooks';
import { compressImageFile } from '../utils/helpers';
import { CameraModal } from '../components/CameraModal';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachmentName?: string;
}

interface AttachedStudyFile {
  name: string;
  fileDataUrl?: string;
  textContent?: string;
}

export const AIAssistantPage: React.FC = () => {
  const {
    language,
    user,
    tasks,
    unlockAchievement,
    notifyToast,
    pendingAiTopic,
    setPendingAiTopic,
  } = useApp();
  const t = getTranslations(language);

  const [activeTab, setActiveTab] = useState<'plan' | 'chat' | 'vision'>(
    pendingAiTopic ? 'chat' : 'chat'
  );

  // Study Plan state
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState('');
  const [planResult, setPlanResult] = useState<StudyPlanResult | null>(null);

  // Free Tutor Chat + File Upload state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<AttachedStudyFile | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const docFileInputRef = useRef<HTMLInputElement | null>(null);

  // Vision Analysis state
  const [visionImage, setVisionImage] = useState('');
  const [visionPrompt, setVisionPrompt] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionError, setVisionError] = useState('');
  const [visionResult, setVisionResult] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const gradeLabel = formatGradeLabel(user?.grade, language);

  const quickSummarizeBooks = useMemo(() => {
    const linkedIds = Array.isArray(user?.linkedBookIds) ? user.linkedBookIds : [];
    if (linkedIds.length > 0) {
      const idSet = new Set(linkedIds);
      const matched = getAllFirestoreBooks().filter((b) => idSet.has(b.bookId));
      if (matched.length > 0) return matched.slice(0, 4);
    }
    return getLocalBooksForGrade(user?.grade || 'primary_5').slice(0, 4);
  }, [user?.linkedBookIds, user?.grade]);

  const autoSentPromptRef = useRef<string>('');

  const submitChatPrompt = async (
    rawPrompt: string,
    fileToSend: AttachedStudyFile | null = null,
    historySnapshot: ChatMessage[] = messages
  ) => {
    const promptText = rawPrompt.trim() || (fileToSend ? t.summarizeFilePrompt : '');
    if (!promptText) return;

    const userMsg: ChatMessage = {
      id: `m_${Date.now()}`,
      role: 'user',
      text: promptText,
      attachmentName: fileToSend?.name,
    };

    const nextHistory = [...historySnapshot, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setAttachedFile(null);
    setChatError('');
    setChatLoading(true);

    try {
      let replyText = '';
      if (fileToSend) {
        const res = await fetch('/api/ai/analyze-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: fileToSend.name,
            fileDataUrl: fileToSend.fileDataUrl,
            textContent: fileToSend.textContent,
            prompt: promptText,
            grade: gradeLabel,
            language,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'AI file analysis unavailable');
        }
        replyText = data.reply || '';
      } else {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            grade: gradeLabel,
            language,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'AI service unavailable');
        }
        replyText = data.reply || '';
      }

      setMessages((prev) => [
        ...prev,
        { id: `m_${Date.now()}_ai`, role: 'model', text: replyText },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : String(err));
    } finally {
      setChatLoading(false);
    }
  };

  // Handle deep link from Dashboard Quick AI Chat, Library, or Files
  useEffect(() => {
    if (!pendingAiTopic) return;
    const topic = pendingAiTopic;
    setActiveTab('chat');
    setPendingAiTopic(null);

    if (topic.autoSend && topic.prompt.trim()) {
      const dedupeKey = `${topic.subject}:${topic.prompt}`;
      if (autoSentPromptRef.current !== dedupeKey) {
        autoSentPromptRef.current = dedupeKey;
        void submitChatPrompt(topic.prompt, null, []);
      }
    } else {
      setChatInput(topic.prompt);
    }
  }, [pendingAiTopic, setPendingAiTopic]);

  const handleGeneratePlan = async () => {
    setPlanError('');
    setPlanLoading(true);
    try {
      const res = await fetch('/api/ai/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: tasks.filter((tk) => tk.status !== 'completed'),
          daysOff: user?.daysOff || [],
          dailyReminderTime: user?.dailyReminderTime || '16:00',
          grade: gradeLabel,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI service unavailable');
      }
      setPlanResult(data.plan);
      await unlockAchievement('ai_planner', 75);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : String(err));
    } finally {
      setPlanLoading(false);
    }
  };

  const handleAttachStudyFile = async (file: File | undefined) => {
    if (!file) return;
    setChatError('');
    try {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImageFile(file, 1024, 0.8);
        setAttachedFile({ name: file.name, fileDataUrl: compressed });
      } else if (
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
      ) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(
            language === 'ar'
              ? 'حجم ملف PDF كبير جداً (الحد الأقصى 10 ميجابايت).'
              : 'PDF file is too large (max 10 MB).'
          );
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read PDF'));
          reader.readAsDataURL(file);
        });
        setAttachedFile({ name: file.name, fileDataUrl: dataUrl });
      } else {
        const text = await file.text();
        setAttachedFile({ name: file.name, textContent: text.slice(0, 60000) });
      }
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!chatInput.trim() && !attachedFile) || chatLoading) return;
    await submitChatPrompt(chatInput, attachedFile, messages);
  };

  const handleImageSelect = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1024, 0.78);
      setVisionImage(compressed);
      setVisionError('');
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleAnalyzeImage = async () => {
    if (!visionImage || visionLoading) return;
    setVisionError('');
    setVisionLoading(true);
    try {
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: visionImage,
          prompt: visionPrompt,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Image analysis failed');
      }
      setVisionResult(data.analysis || '');
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : String(err));
    } finally {
      setVisionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Sparkles className="w-6 h-6 text-[#9B83FF] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold truncate">{t.aiTitle}</h1>
            {user?.name && (
              <p className="text-xs text-[#74E5ED] font-semibold truncate">
                {language === 'ar'
                  ? `مساعدك الشخصي يا ${user.name} · ${gradeLabel}`
                  : `Personal tutor for ${user.name} · ${gradeLabel}`}
              </p>
            )}
          </div>
        </div>
        <span className="text-xs font-extrabold text-[#B7F36B] shrink-0">
          {t.freeAiLabel}
        </span>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 p-1.5 rounded-2xl glass-card gap-1.5">
        {[
          { id: 'chat', label: t.aiChatTab },
          { id: 'plan', label: t.aiPlanTab },
          { id: 'vision', label: t.aiVisionTab },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as 'plan' | 'chat' | 'vision')}
            className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer min-h-[44px] truncate ${
              activeTab === tab.id ? 'btn-secondary-glow' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Smart Study Plan */}
      {activeTab === 'plan' && (
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl">
              {t.aiPlanEmpty}
            </p>
            <button
              type="button"
              disabled={planLoading}
              onClick={handleGeneratePlan}
              className="btn-secondary-glow px-5 py-3 rounded-2xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer min-h-[44px]"
            >
              {planLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{planLoading ? t.generatingPlan : t.generatePlanBtn}</span>
            </button>
          </div>

          {planError && (
            <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 p-4 text-xs sm:text-sm text-rose-200">
              {planError}
            </div>
          )}

          {planResult && (
            <div className="space-y-5 pt-2">
              {planResult.summary && (
                <div className="glass-subtle rounded-2xl p-4 text-sm leading-relaxed">
                  {planResult.summary}
                </div>
              )}

              {Array.isArray(planResult.scheduleBlocks) && planResult.scheduleBlocks.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#74E5ED]">{t.scheduleBlocksTitle}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {planResult.scheduleBlocks.map((b, idx) => (
                      <div key={idx} className="glass-subtle rounded-2xl p-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-[#49C5FF]">
                          <span>
                            {b.order}. {b.subject}
                          </span>
                          <span className="font-mono tabular-nums">{b.recommendedTime}</span>
                        </div>
                        <p className="text-sm font-bold">{b.taskTitle}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-300">{b.tip}</p>
                        <div className="text-[11px] font-mono tabular-nums text-[#B7F36B] pt-1">
                          {b.studyMinutes}m {t.focusPhase} · {b.breakMinutes}m {t.shortBreakPhase}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(planResult.overdueReview) && planResult.overdueReview.length > 0 && (
                <div className="glass-subtle rounded-2xl p-4 space-y-2">
                  <h3 className="text-sm font-bold text-[#FF648E]">{t.overdueReviewTitle}</h3>
                  <ul className="space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {planResult.overdueReview.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {planResult.breakAdvice && (
                <div className="glass-subtle rounded-2xl p-4 space-y-1">
                  <h3 className="text-sm font-bold text-[#B7F36B]">{t.breakAdviceTitle}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {planResult.breakAdvice}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Free AI Study Tutor Chat + File Summarizer */}
      {activeTab === 'chat' && (
        <div className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4 min-h-[460px]">
          <input
            ref={docFileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv,image/*"
            className="hidden"
            onChange={(e) => {
              handleAttachStudyFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[460px] pe-1">
            {messages.length === 0 && (
              <div className="py-8 text-center space-y-4 max-w-xl mx-auto">
                <Sparkles className="w-9 h-9 text-[#9B83FF] mx-auto opacity-80" />
                <div className="space-y-1.5">
                  <p className="text-base font-extrabold text-[#74E5ED]">
                    {language === 'ar'
                      ? `أهلاً بك يا ${user?.name || 'بطل'} في Gemini AI المجاني!`
                      : `Welcome ${user?.name || 'Student'} to Free Gemini AI!`}
                  </p>
                  <p className="text-sm font-bold">{t.askAiPlaceholder}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t.supportedFilesHint}
                  </p>
                </div>

                {quickSummarizeBooks.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <p className="text-[11px] font-bold text-[#74E5ED]">
                      {language === 'ar'
                        ? 'اضغط لتلخيص كتاب من منهجك مباشرة:'
                        : 'Tap to summarize one of your textbooks:'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {quickSummarizeBooks.map((bk) => {
                        const title = language === 'ar' ? bk.bookTitleAr : bk.bookTitleEn;
                        const prompt =
                          language === 'ar'
                            ? `لخّص لي كتاب "${bk.bookTitleAr}" (${bk.descriptionAr}) في نقاط منظمة وسهلة الحفظ.`
                            : `Summarize "${bk.bookTitleEn}" (${bk.descriptionEn}) into clear, easy-to-study key points.`;
                        return (
                          <button
                            key={bk.bookId}
                            type="button"
                            onClick={() => setChatInput(prompt)}
                            className="px-3 py-2 rounded-xl glass-subtle hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer min-h-[38px]"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-[#49C5FF] shrink-0" />
                            <span className="truncate max-w-[200px]">{title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap space-y-1.5 ${
                    m.role === 'user' ? 'btn-primary-glow font-medium' : 'glass-subtle'
                  }`}
                >
                  {m.attachmentName && (
                    <div className="flex items-center gap-1.5 text-xs font-bold opacity-90 pb-1 border-b border-white/20">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{m.attachmentName}</span>
                    </div>
                  )}
                  <div>{m.text}</div>
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="glass-subtle rounded-2xl px-4 py-3 flex items-center gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-[#49C5FF]" />
                  <span>{t.loading}</span>
                </div>
              </div>
            )}
          </div>

          {chatError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-3 text-xs text-rose-200">
              {chatError}
            </div>
          )}

          {attachedFile && (
            <div className="glass-subtle rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0 font-bold text-[#74E5ED]">
                <FileText className="w-4 h-4 shrink-0" />
                <span className="truncate">{attachedFile.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                aria-label={t.close}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => docFileInputRef.current?.click()}
              title={t.attachFileBtn}
              aria-label={t.attachFileBtn}
              className="p-3 rounded-2xl glass-subtle hover:bg-white/15 text-[#74E5ED] cursor-pointer min-h-[46px] min-w-[46px] flex items-center justify-center shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={t.askAiPlaceholder}
              className="flex-1 rounded-2xl glass-subtle px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-w-0"
            />
            <button
              type="submit"
              disabled={chatLoading || (!chatInput.trim() && !attachedFile)}
              className="btn-primary-glow px-5 py-3 rounded-2xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer min-h-[46px] shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.send}</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Homework Paper / Question Vision Analyzer */}
      {activeTab === 'vision' && (
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleImageSelect(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            <div className="space-y-3">
              {visionImage ? (
                <div className="rounded-2xl overflow-hidden aspect-[4/3] bg-black/30 border border-white/10">
                  <img
                    src={visionImage}
                    alt="Question preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-2xl aspect-[4/3] border border-dashed border-white/20 flex flex-col items-center justify-center p-6 text-center text-slate-400 gap-2">
                  <ImageIcon className="w-8 h-8 opacity-60" />
                  <span className="text-xs sm:text-sm">{t.uploadQuestionImage}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="py-3 px-4 rounded-2xl glass-subtle hover:bg-white/15 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[44px]"
                >
                  <Camera className="w-4 h-4 text-[#49C5FF]" />
                  <span>{t.openCamera}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-3 px-4 rounded-2xl glass-subtle hover:bg-white/15 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[44px]"
                >
                  <ImageIcon className="w-4 h-4 text-[#74E5ED]" />
                  <span>{t.chooseFromGallery}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <textarea
                rows={4}
                value={visionPrompt}
                onChange={(e) => setVisionPrompt(e.target.value)}
                placeholder={t.analyzeImagePromptPlaceholder}
                className="w-full rounded-2xl glass-subtle p-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
              />

              <button
                type="button"
                disabled={!visionImage || visionLoading}
                onClick={handleAnalyzeImage}
                className="btn-secondary-glow w-full py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer min-h-[48px]"
              >
                {visionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{visionLoading ? t.loading : t.analyzeImageBtn}</span>
              </button>

              {visionError && (
                <div className="rounded-2xl bg-rose-500/15 border border-rose-400/35 p-4 text-xs sm:text-sm text-rose-200">
                  {visionError}
                </div>
              )}

              {visionResult && (
                <div className="glass-subtle rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap max-h-80 overflow-y-auto">
                  {visionResult}
                </div>
              )}
            </div>
          </div>

          <CameraModal
            isOpen={cameraOpen}
            language={language}
            onClose={() => setCameraOpen(false)}
            onCapture={(url) => setVisionImage(url)}
          />
        </div>
      )}
    </div>
  );
};
