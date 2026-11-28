import React from 'react';
import { BookOpen, ExternalLink, Plus, Search, Sparkles, X } from 'lucide-react';
import { FirestoreBook, Language } from '../types';

interface BookReaderModalProps {
  book: FirestoreBook | null;
  language: Language;
  onClose: () => void;
  onAskAi: (book: FirestoreBook) => void;
  onAddTask: (book: FirestoreBook) => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  book,
  language,
  onClose,
  onAskAi,
  onAddTask,
}) => {
  if (!book) return null;

  const isAr = language === 'ar';
  const title = isAr ? book.bookTitleAr : book.bookTitleEn;
  const subject = isAr ? book.subjectAr : book.subjectEn;
  const gradeLabel = isAr ? book.gradeLabelAr : book.gradeLabelEn;
  const desc = isAr ? book.descriptionAr : book.descriptionEn;
  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `مدرستنا بلس ${book.bookTitleAr}`
  )}`;

  const units = isAr
    ? [
        `الوحدة الأولى: المفاهيم والأساسيات في ${book.subjectAr}`,
        'الوحدة الثانية: التدريبات التطبيقية والمسائل النموذجية',
        'الوحدة الثالثة: مراجعة شاملة ونماذج امتحانات الوزارة',
      ]
    : [
        `Unit 1: Core Concepts & Foundations in ${book.subjectEn}`,
        'Unit 2: Guided Exercises & Worked Problems',
        'Unit 3: Full Revision & Official Practice Tests',
      ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="glass-card w-full max-w-xl rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="p-3 rounded-2xl shrink-0"
              style={{ backgroundColor: `${book.accent}22`, color: book.accent }}
            >
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#74E5ED]">
                {gradeLabel} · {subject}
              </p>
              <h3 className="text-lg sm:text-xl font-extrabold leading-snug mt-0.5">
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 cursor-pointer shrink-0"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed glass-subtle rounded-2xl p-4">
          {desc}
        </p>

        {/* Units Outline */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-extrabold text-[#B7F36B]">
            {isAr ? 'محاور ووحدات الكتاب المقترحة للمذاكرة:' : 'Book Units & Study Outline:'}
          </h4>
          <div className="space-y-2">
            {units.map((u, i) => (
              <div
                key={i}
                className="glass-subtle rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3"
              >
                <span>{u}</span>
                <button
                  type="button"
                  onClick={() => {
                    onAskAi(book);
                    onClose();
                  }}
                  className="text-xs font-bold text-[#49C5FF] hover:underline shrink-0 cursor-pointer"
                >
                  {isAr ? 'شرح بالـ AI' : 'Explain'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Official Madrasetna Plus & MOE Book Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <a
            href={book.moeUrl || 'https://elearnningcontent.moe.gov.eg/'}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 px-4 rounded-2xl glass-subtle hover:bg-white/15 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition min-h-[44px]"
          >
            <ExternalLink className="w-4 h-4 text-[#74E5ED] shrink-0" />
            <span>{isAr ? 'بوابة الكتب الرسمية PDF' : 'Official MOE Textbooks'}</span>
          </a>
          <a
            href={googleSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 px-4 rounded-2xl glass-subtle hover:bg-white/15 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition min-h-[44px]"
          >
            <Search className="w-4 h-4 text-[#49C5FF] shrink-0" />
            <span>{isAr ? 'مدرستنا بلس على Google' : 'Madrasetna Plus on Google'}</span>
          </a>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              onAskAi(book);
              onClose();
            }}
            className="flex-1 btn-secondary-glow py-3 px-4 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer min-h-[46px]"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'شرح وتلخيص الكتاب مع Gemini AI' : 'Explain & Summarize with Gemini AI'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onAddTask(book);
              onClose();
            }}
            className="btn-primary-glow py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[46px]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'إضافة مهمة' : 'Add Task'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
