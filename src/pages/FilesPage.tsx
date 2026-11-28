import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  Download,
  ExternalLink,
  Eye,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { StudyTask } from '../types';
import { MADRASETNA_GRADES, MadrasetnaBook, findGradeDefinition } from '../data/madrasetnaBooks';
import { getDateKey } from '../utils/helpers';
import { TaskDetailModal, TaskFormModal } from '../components/TaskModals';

export const FilesPage: React.FC = () => {
  const {
    user,
    language,
    tasks,
    createTask,
    setRoute,
    setPendingAiTopic,
    notifyToast,
  } = useApp();
  const t = getTranslations(language);

  const [activeTab, setActiveTab] = useState<'books' | 'photos'>('books');
  const [selectedGradeId, setSelectedGradeId] = useState<string>(
    () => findGradeDefinition(user?.grade)?.id || 'prep_1'
  );
  const [bookSearch, setBookSearch] = useState('');
  const [creatingBookId, setCreatingBookId] = useState<string | null>(null);

  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [detailTask, setDetailTask] = useState<StudyTask | null>(null);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);

  const tasksWithPhotos = tasks.filter((tk) => tk.beforePhoto || tk.afterPhoto);

  const activeGrade = useMemo(
    () => MADRASETNA_GRADES.find((g) => g.id === selectedGradeId) || MADRASETNA_GRADES[6],
    [selectedGradeId]
  );

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return activeGrade.books;
    return activeGrade.books.filter((b) =>
      `${b.subjectAr} ${b.subjectEn} ${b.bookTitleAr} ${b.bookTitleEn} ${b.descriptionAr} ${b.descriptionEn}`
        .toLowerCase()
        .includes(q)
    );
  }, [activeGrade, bookSearch]);

  const handleAddBookTask = async (book: MadrasetnaBook) => {
    setCreatingBookId(book.id);
    try {
      const subject = language === 'ar' ? book.subjectAr : book.subjectEn;
      const title = language === 'ar' ? `مذاكرة ${book.bookTitleAr}` : `Study ${book.bookTitleEn}`;
      const goal = language === 'ar' ? book.descriptionAr : book.descriptionEn;
      await createTask({
        subject,
        lesson: language === 'ar' ? activeGrade.labelAr : activeGrade.labelEn,
        title,
        goal,
        dueDate: getDateKey(),
        dueTime: user?.dailyReminderTime || '17:00',
        priority: 'important',
        status: 'not_started',
      });
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setCreatingBookId(null);
    }
  };

  const handleAskAiBook = (book: MadrasetnaBook) => {
    const subject = language === 'ar' ? book.subjectAr : book.subjectEn;
    const bookName = language === 'ar' ? book.bookTitleAr : book.bookTitleEn;
    const prompt =
      language === 'ar'
        ? `ساعدني في مذاكرة "${bookName}" (${book.descriptionAr}). لخّص لي أهم محاور المنهج واقترح خطة فهم سريعة.`
        : `Help me study "${bookName}" (${book.descriptionEn}). Summarize the main units and suggest a clear study plan.`;
    setPendingAiTopic({ subject, prompt });
    setRoute('ai');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            {activeTab === 'books' ? t.madrasetnaTitle : t.filesTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            {activeTab === 'books' ? t.madrasetnaSubtitle : t.filesSubtitle}
          </p>
        </div>
      </div>

      {/* Tab Switcher: Madrasetna Plus Books | Homework Photos */}
      <div className="grid grid-cols-2 p-1.5 rounded-2xl glass-card gap-1.5 max-w-md">
        <button
          type="button"
          onClick={() => setActiveTab('books')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer min-h-[44px] ${
            activeTab === 'books' ? 'btn-primary-glow' : 'text-slate-500 dark:text-slate-300'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.booksTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('photos')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer min-h-[44px] ${
            activeTab === 'photos' ? 'btn-primary-glow' : 'text-slate-500 dark:text-slate-300'
          }`}
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.photosTab}</span>
        </button>
      </div>

      {/* Tab 1: Madrasetna Plus Official Curriculum & Books */}
      {activeTab === 'books' && (
        <div className="space-y-5">
          <div className="glass-card rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex-1 flex flex-col sm:flex-row gap-3">
              <select
                value={selectedGradeId}
                onChange={(e) => setSelectedGradeId(e.target.value)}
                className="rounded-2xl glass-subtle px-4 py-2.5 text-sm font-bold bg-transparent focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[44px]"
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

              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder={language === 'ar' ? 'ابحث في كتب ومواد الصف...' : 'Search subjects or books...'}
                  className="w-full rounded-2xl glass-subtle ps-10 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[44px]"
                />
              </div>
            </div>

            <a
              href={activeGrade.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-2xl glass-subtle hover:bg-white/15 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 text-[#74E5ED] min-h-[44px] shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{t.openMoePortal}</span>
            </a>
          </div>

          <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
            <span>
              {language === 'ar' ? activeGrade.stageAr : activeGrade.stageEn} ·{' '}
              <span className="text-[#74E5ED]">
                {language === 'ar' ? activeGrade.labelAr : activeGrade.labelEn}
              </span>
            </span>
            <span className="font-mono tabular-nums text-[#B7F36B]">
              {filteredBooks.length} {t.availableBooksCount}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBooks.map((book) => (
              <div
                key={book.id}
                className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-extrabold"
                      style={{ color: book.accent }}
                    >
                      {language === 'ar' ? book.subjectAr : book.subjectEn}
                    </span>
                    <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                  <h3 className="text-base font-extrabold leading-snug">
                    {language === 'ar' ? book.bookTitleAr : book.bookTitleEn}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                    {language === 'ar' ? book.descriptionAr : book.descriptionEn}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    disabled={creatingBookId === book.id}
                    onClick={() => handleAddBookTask(book)}
                    className="py-2.5 px-2.5 rounded-xl glass-subtle hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#B7F36B]" />
                    <span className="truncate">{t.addBookTaskBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskAiBook(book)}
                    className="py-2.5 px-2.5 rounded-xl btn-secondary-glow text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="truncate">{t.askAiBookBtn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Homework Before/After Photos */}
      {activeTab === 'photos' && (
        <>
          {tasksWithPhotos.length === 0 ? (
            <div className="glass-card rounded-3xl p-12 text-center space-y-3">
              <Camera className="w-10 h-10 text-[#49C5FF] mx-auto opacity-70" />
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.noFilesYet}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tasksWithPhotos.map((tk) => (
                <div key={tk.taskId} className="glass-card rounded-3xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#74E5ED]">{tk.subject}</p>
                      <h3 className="text-base font-bold truncate">{tk.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailTask(tk)}
                      className="px-3 py-1.5 rounded-xl glass-subtle hover:bg-white/15 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {t.openTask}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: t.beforePhotoLabel, src: tk.beforePhoto, suffix: 'before' },
                      { label: t.afterPhotoLabel, src: tk.afterPhoto, suffix: 'after' },
                    ].map((item) => (
                      <div key={item.suffix} className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {item.label}
                        </p>
                        {item.src ? (
                          <div className="relative group rounded-2xl overflow-hidden aspect-[4/3] bg-black/30 border border-white/10">
                            <img
                              src={item.src}
                              alt={item.label}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => setLightboxSrc(item.src)}
                                className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                                aria-label="Preview"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <a
                                href={item.src}
                                download={`zaker-${tk.subject}-${item.suffix}.jpg`}
                                className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white"
                                aria-label="Download"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-2xl aspect-[4/3] border border-dashed border-white/15 flex items-center justify-center text-xs text-slate-500">
                            —
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            className="absolute top-4 end-4 p-3 rounded-2xl bg-white/15 text-white cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Homework paper"
            className="max-w-full max-h-[85dvh] rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <TaskDetailModal
        task={detailTask}
        onClose={() => setDetailTask(null)}
        onEdit={(tk) => setEditingTask(tk)}
      />

      <TaskFormModal
        isOpen={editingTask !== null}
        editingTask={editingTask}
        onClose={() => setEditingTask(null)}
      />
    </div>
  );
};
