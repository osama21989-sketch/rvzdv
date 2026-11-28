import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Camera,
  Check,
  ExternalLink,
  Library,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { FirestoreBook } from '../types';
import { useBooks } from '../hooks/useBooks';
import { MADRASETNA_GRADES, StageId, findGradeDefinition } from '../data/madrasetnaBooks';
import { getDateKey } from '../utils/helpers';

export const LibraryPage: React.FC = () => {
  const {
    user,
    language,
    createTask,
    toggleLinkedBook,
    setRoute,
    setPendingAiTopic,
    notifyToast,
  } = useApp();
  const t = getTranslations(language);

  const initialGradeDef = findGradeDefinition(user?.grade);
  const [selectedStage, setSelectedStage] = useState<'all' | StageId>(
    () => initialGradeDef?.stage || 'all'
  );
  const [selectedGradeId, setSelectedGradeId] = useState<string>(
    () => initialGradeDef?.id || 'all'
  );
  const [onlyLinked, setOnlyLinked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [creatingBookId, setCreatingBookId] = useState<string | null>(null);
  const [togglingBookId, setTogglingBookId] = useState<string | null>(null);

  const { books, loading } = useBooks(selectedGradeId === 'all' ? 'all' : selectedGradeId);

  const linkedBookIds = useMemo(
    () => new Set(Array.isArray(user?.linkedBookIds) ? user.linkedBookIds : []),
    [user?.linkedBookIds]
  );

  const visibleGrades = useMemo(() => {
    if (selectedStage === 'all') return MADRASETNA_GRADES;
    return MADRASETNA_GRADES.filter((g) => g.stage === selectedStage);
  }, [selectedStage]);

  const handleStageSelect = (stage: 'all' | StageId) => {
    setSelectedStage(stage);
    if (stage === 'all') {
      return;
    }
    const currentGrade = findGradeDefinition(selectedGradeId);
    if (!currentGrade || currentGrade.stage !== stage) {
      setSelectedGradeId('all');
    }
  };

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedStage !== 'all' && b.stage !== selectedStage) return false;
      if (selectedGradeId !== 'all' && b.gradeId !== selectedGradeId) return false;
      if (onlyLinked && !linkedBookIds.has(b.bookId)) return false;
      if (!q) return true;
      return `${b.subjectAr} ${b.subjectEn} ${b.bookTitleAr} ${b.bookTitleEn} ${b.descriptionAr} ${b.descriptionEn} ${b.gradeLabelAr} ${b.gradeLabelEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [books, selectedStage, selectedGradeId, onlyLinked, linkedBookIds, searchQuery]);

  const handleToggleLink = async (book: FirestoreBook) => {
    setTogglingBookId(book.bookId);
    try {
      await toggleLinkedBook(book.bookId);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setTogglingBookId(null);
    }
  };

  const handleAddBookTask = async (book: FirestoreBook) => {
    setCreatingBookId(book.bookId);
    try {
      const subject = language === 'ar' ? book.subjectAr : book.subjectEn;
      const title =
        language === 'ar' ? `مذاكرة ${book.bookTitleAr}` : `Study ${book.bookTitleEn}`;
      const goal = language === 'ar' ? book.descriptionAr : book.descriptionEn;
      await createTask({
        subject,
        lesson: language === 'ar' ? book.gradeLabelAr : book.gradeLabelEn,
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

  const handleAskAiBook = (book: FirestoreBook) => {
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2.5">
            <Library className="w-6 h-6 text-[#49C5FF] shrink-0" />
            <span>{t.libraryTitle}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t.librarySubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRoute('files')}
            className="px-3.5 py-2.5 rounded-2xl glass-card hover:bg-white/15 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer min-h-[42px]"
          >
            <Camera className="w-4 h-4 text-[#74E5ED]" />
            <span>{t.photosTab}</span>
          </button>

          <a
            href="https://elearnningcontent.moe.gov.eg/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 rounded-2xl glass-card hover:bg-white/15 text-xs sm:text-sm font-bold inline-flex items-center gap-2 text-[#74E5ED] min-h-[42px]"
          >
            <ExternalLink className="w-4 h-4" />
            <span className="hidden sm:inline">{t.openMoePortal}</span>
          </a>
        </div>
      </div>

      {/* Filter Card */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-4">
        {/* Stage Tabs + My Linked Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: t.allStagesFilter },
                { id: 'primary', label: t.stageNames.primary },
                { id: 'prep', label: t.stageNames.prep },
                { id: 'secondary', label: t.stageNames.secondary },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => handleStageSelect(st.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer min-h-[40px] ${
                  selectedStage === st.id
                    ? 'btn-primary-glow'
                    : 'glass-subtle hover:bg-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyLinked((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer min-h-[40px] ${
              onlyLinked
                ? 'bg-[#B7F36B] text-[#071426] shadow-md'
                : 'glass-subtle hover:bg-white/15 text-[#B7F36B]'
            }`}
          >
            <BookMarked className="w-4 h-4" />
            <span>{t.myLinkedBooksFilter}</span>
            <span className="font-mono tabular-nums">({linkedBookIds.size})</span>
          </button>
        </div>

        {/* Grade Dropdown + Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedGradeId}
            onChange={(e) => setSelectedGradeId(e.target.value)}
            className="sm:w-72 rounded-2xl glass-subtle px-4 py-2.5 text-sm font-bold bg-transparent focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[44px]"
          >
            <option value="all" className="bg-[#0E2544] text-white">
              {t.allGradesFilter}
            </option>
            {visibleGrades.map((g) => (
              <option key={g.id} value={g.id} className="bg-[#0E2544] text-white">
                {language === 'ar' ? g.labelAr : g.labelEn}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'ابحث باسم الكتاب أو المادة أو الصف الدراسي...'
                  : 'Search by book title, subject, or grade...'
              }
              className="w-full rounded-2xl glass-subtle ps-10 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[44px]"
            />
          </div>
        </div>
      </div>

      {/* Results Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-400 px-1">
        <span>
          {selectedGradeId === 'all'
            ? t.allGradesFilter
            : language === 'ar'
              ? findGradeDefinition(selectedGradeId)?.labelAr
              : findGradeDefinition(selectedGradeId)?.labelEn}
        </span>
        <span className="font-mono tabular-nums text-[#B7F36B]">
          {filteredBooks.length} {t.availableBooksCount} · {linkedBookIds.size} {t.linkedBooksCountLabel}
        </span>
      </div>

      {/* Books Grid */}
      {loading && filteredBooks.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#49C5FF]" />
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-[#49C5FF] mx-auto opacity-75" />
          <p className="text-sm text-slate-500 dark:text-slate-300">
            {onlyLinked
              ? t.noLinkedBooksYet
              : language === 'ar'
                ? 'لا توجد كتب مطابقة للبحث الحالي.'
                : 'No books match your current filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooks.map((book) => {
            const isLinked = linkedBookIds.has(book.bookId);
            return (
              <div
                key={book.bookId}
                className={`glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 transition ${
                  isLinked ? 'border-[#B7F36B]/45 bg-[#102B4C]/75' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className="text-xs font-extrabold block truncate"
                        style={{ color: book.accent }}
                      >
                        {language === 'ar' ? book.subjectAr : book.subjectEn}
                      </span>
                      <span className="text-[11px] text-slate-400 font-semibold block truncate mt-0.5">
                        {language === 'ar' ? book.gradeLabelAr : book.gradeLabelEn}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={togglingBookId === book.bookId}
                      onClick={() => handleToggleLink(book)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition shrink-0 cursor-pointer min-h-[34px] ${
                        isLinked
                          ? 'bg-[#B7F36B] text-[#071426]'
                          : 'glass-subtle hover:bg-white/15 text-slate-200'
                      }`}
                    >
                      {togglingBookId === book.bookId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isLinked ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>{isLinked ? t.linkedBookActive : t.linkBookBtn}</span>
                    </button>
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
                    disabled={creatingBookId === book.bookId}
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
            );
          })}
        </div>
      )}
    </div>
  );
};
