import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Camera,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTranslations } from '../i18n';
import { StudyTask, TaskPriority, TaskStatus } from '../types';
import { compressImageFile, getDateKey } from '../utils/helpers';
import { CameraModal } from './CameraModal';

interface TaskFormModalProps {
  isOpen: boolean;
  editingTask: StudyTask | null;
  onClose: () => void;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  isOpen,
  editingTask,
  onClose,
}) => {
  const { language, createTask, updateTask, notifyToast } = useApp();
  const t = getTranslations(language);

  const [subject, setSubject] = useState('');
  const [lesson, setLesson] = useState('');
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [dueDate, setDueDate] = useState(getDateKey());
  const [dueTime, setDueTime] = useState('17:00');
  const [priority, setPriority] = useState<TaskPriority>('important');
  const [status, setStatus] = useState<TaskStatus>('not_started');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setSubject(editingTask.subject);
      setLesson(editingTask.lesson);
      setTitle(editingTask.title);
      setGoal(editingTask.goal);
      setDueDate(editingTask.dueDate);
      setDueTime(editingTask.dueTime);
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
    } else {
      setSubject('');
      setLesson('');
      setTitle('');
      setGoal('');
      setDueDate(getDateKey());
      setDueTime('17:00');
      setPriority('important');
      setStatus('not_started');
    }
  }, [isOpen, editingTask]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !title.trim() || !dueDate || !dueTime) {
      notifyToast('error', t.errRequiredFields);
      return;
    }
    setSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.taskId, {
          subject: subject.trim(),
          lesson: lesson.trim(),
          title: title.trim(),
          goal: goal.trim(),
          dueDate,
          dueTime,
          priority,
          status,
          completedAt: status === 'completed' ? editingTask.completedAt || Date.now() : 0,
        });
      } else {
        await createTask({
          subject,
          lesson,
          title,
          goal,
          dueDate,
          dueTime,
          priority,
          status,
        });
      }
      notifyToast('success', t.savedSuccess);
      onClose();
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="glass-card w-full max-w-lg rounded-3xl p-6 space-y-5 my-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">
            {editingTask ? t.taskModalEdit : t.taskModalAdd}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.subject} *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.lesson}
              </label>
              <input
                type="text"
                maxLength={120}
                value={lesson}
                onChange={(e) => setLesson(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t.taskTitle} *
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t.goal}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#49C5FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.dueDate} *
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.dueTime} *
              </label>
              <input
                type="time"
                required
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.priority}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['normal', 'important', 'urgent'] as TaskPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition cursor-pointer min-h-[40px] ${
                      priority === p ? 'btn-primary-glow' : 'glass-subtle hover:bg-white/10'
                    }`}
                  >
                    {t.priorities[p]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.status}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-2xl glass-subtle px-3.5 py-2.5 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-[#49C5FF] min-h-[40px]"
              >
                <option value="not_started" className="bg-[#0E2544] text-white">
                  {t.statuses.not_started}
                </option>
                <option value="in_progress" className="bg-[#0E2544] text-white">
                  {t.statuses.in_progress}
                </option>
                <option value="completed" className="bg-[#0E2544] text-white">
                  {t.statuses.completed}
                </option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl glass-subtle hover:bg-white/10 text-sm font-semibold cursor-pointer min-h-[44px]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 btn-primary-glow py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer min-h-[44px]"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{saving ? t.loading : t.save}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface TaskDetailModalProps {
  task: StudyTask | null;
  onClose: () => void;
  onEdit: (task: StudyTask) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  onClose,
  onEdit,
}) => {
  const {
    language,
    tasks,
    attachHomeworkPhoto,
    verifyHomeworkWithAi,
    snoozeTaskReminder,
    updateTask,
    notifyToast,
  } = useApp();
  const t = getTranslations(language);

  const liveTask = task ? tasks.find((x) => x.taskId === task.taskId) || task : null;
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);
  const [uploadingKind, setUploadingKind] = useState<'before' | 'after' | null>(null);
  const [verifyingAi, setVerifyingAi] = useState(false);
  const [snoozing, setSnoozing] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  const beforeFileRef = useRef<HTMLInputElement | null>(null);
  const afterFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!liveTask) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [liveTask]);

  if (!liveTask) return null;

  const handleVerificationOutcome = (res: {
    verification?: { solved: boolean };
    aiError?: string;
  }) => {
    if (res.aiError) {
      notifyToast('info', res.aiError);
      return;
    }
    if (res.verification) {
      notifyToast(
        res.verification.solved ? 'success' : 'info',
        res.verification.solved ? t.aiVerifiedBadge : t.aiNeedsWorkBadge
      );
    }
  };

  const handleGalleryPick = async (kind: 'before' | 'after', file: File | undefined) => {
    if (!file) return;
    setUploadingKind(kind);
    if (kind === 'after' && liveTask.beforePhoto) setVerifyingAi(true);
    try {
      const compressed = await compressImageFile(file);
      const outcome = await attachHomeworkPhoto(liveTask.taskId, kind, compressed);
      if (outcome.verification || outcome.aiError) {
        handleVerificationOutcome(outcome);
      } else {
        notifyToast('success', t.savedSuccess);
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'PHOTO_TOO_LARGE') {
        notifyToast('error', t.errPhotoTooLarge);
      } else {
        notifyToast('error', err instanceof Error ? err.message : String(err));
      }
    } finally {
      setUploadingKind(null);
      setVerifyingAi(false);
    }
  };

  const handleCameraCapture = async (dataUrl: string) => {
    if (!cameraTarget) return;
    const kind = cameraTarget;
    setUploadingKind(kind);
    if (kind === 'after' && liveTask.beforePhoto) setVerifyingAi(true);
    try {
      const outcome = await attachHomeworkPhoto(liveTask.taskId, kind, dataUrl);
      if (outcome.verification || outcome.aiError) {
        handleVerificationOutcome(outcome);
      } else {
        notifyToast('success', t.savedSuccess);
      }
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setUploadingKind(null);
      setVerifyingAi(false);
    }
  };

  const handleManualAiVerify = async () => {
    if (!liveTask.beforePhoto || !liveTask.afterPhoto || verifyingAi) return;
    setVerifyingAi(true);
    try {
      const outcome = await verifyHomeworkWithAi(liveTask.taskId);
      handleVerificationOutcome(outcome);
    } finally {
      setVerifyingAi(false);
    }
  };

  const handleSnooze = async () => {
    setSnoozing(true);
    try {
      await snoozeTaskReminder(liveTask.taskId);
      notifyToast('success', t.savedSuccess);
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setSnoozing(false);
    }
  };

  const formatDuration = (ms: number) => {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const FIFTEEN_MIN_MS = 15 * 60 * 1000;
  const isNotified = liveTask.reminderStatus === 'notified';
  const snoozeUnlockRemaining =
    isNotified && liveTask.reminderNotifiedAt > 0
      ? liveTask.reminderNotifiedAt + FIFTEEN_MIN_MS - nowMs
      : 0;
  const canSnoozeNow = isNotified && snoozeUnlockRemaining <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="glass-card w-full max-w-2xl rounded-3xl p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#74E5ED] font-semibold">
              <span>{liveTask.subject}</span>
              {liveTask.lesson && (
                <>
                  <span>·</span>
                  <span className="truncate">{liveTask.lesson}</span>
                </>
              )}
              <span>·</span>
              <span className="font-mono tabular-nums">
                {liveTask.dueDate} {liveTask.dueTime}
              </span>
            </div>
            <h2 className="text-xl font-extrabold">{liveTask.title}</h2>
            {liveTask.goal && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {liveTask.goal}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status & Edit bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-white/10">
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span>{t.priority}: {t.priorities[liveTask.priority]}</span>
            <span>·</span>
            <span>{t.status}: {t.statuses[liveTask.status]}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(liveTask);
              }}
              className="px-3.5 py-2 rounded-xl glass-subtle hover:bg-white/15 text-xs font-bold cursor-pointer min-h-[40px]"
            >
              {t.edit}
            </button>
            <button
              type="button"
              onClick={() =>
                updateTask(liveTask.taskId, {
                  status: liveTask.status === 'completed' ? 'not_started' : 'completed',
                  completedAt: liveTask.status === 'completed' ? 0 : Date.now(),
                })
              }
              className="btn-primary-glow px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer min-h-[40px]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {liveTask.status === 'completed' ? t.reopenTask : t.completeTask}
              </span>
            </button>
          </div>
        </div>

        {/* Independent Reminder Status Panel */}
        <div className="glass-subtle rounded-2xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {liveTask.reminderStatus === 'stopped' ? (
                <BellOff className="w-5 h-5 text-[#B7F36B] shrink-0" />
              ) : (
                <Bell className="w-5 h-5 text-[#49C5FF] shrink-0" />
              )}
              <div>
                <h3 className="text-sm font-bold">{t.homeworkPhotosTitle}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {t.reminderStatusLabels[liveTask.reminderStatus]}
                </p>
              </div>
            </div>
            {(liveTask.reminderStatus === 'scheduled' || liveTask.reminderStatus === 'snoozed') &&
              liveTask.reminderTime > nowMs && (
                <span className="font-mono tabular-nums text-sm font-bold text-[#74E5ED] flex items-center gap-1.5 shrink-0">
                  <Clock className="w-4 h-4" />
                  {formatDuration(liveTask.reminderTime - nowMs)}
                </span>
              )}
          </div>

          {isNotified && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <span className="text-xs font-mono tabular-nums text-amber-300">
                {canSnoozeNow
                  ? t.snoozeReady
                  : `${t.snoozeUnlockIn} ${formatDuration(snoozeUnlockRemaining)}`}
              </span>
              <button
                type="button"
                disabled={!canSnoozeNow || snoozing}
                onClick={handleSnooze}
                className="btn-secondary-glow px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer min-h-[40px]"
              >
                {snoozing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t.snoozeBtn}</span>
              </button>
            </div>
          )}

          {/* AI Homework Before/After Verification Panel */}
          {(verifyingAi || (liveTask.beforePhoto && liveTask.afterPhoto)) && (
            <div className="pt-3 border-t border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  {verifyingAi ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#9B83FF]" />
                      <span className="text-[#9B83FF]">{t.aiVerifying}</span>
                    </>
                  ) : liveTask.aiVerificationStatus === 'verified' ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-[#B7F36B]" />
                      <span className="text-[#B7F36B]">{t.aiVerifiedBadge}</span>
                    </>
                  ) : liveTask.aiVerificationStatus === 'needs_work' ? (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-300" />
                      <span className="text-amber-300">{t.aiNeedsWorkBadge}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#9B83FF]" />
                      <span className="text-[#74E5ED]">{t.aiVerifyBtn}</span>
                    </>
                  )}
                </div>

                {liveTask.beforePhoto && liveTask.afterPhoto && !verifyingAi && (
                  <button
                    type="button"
                    onClick={handleManualAiVerify}
                    className="px-3 py-1.5 rounded-xl btn-secondary-glow text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[34px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.aiVerifyBtn}</span>
                  </button>
                )}
              </div>

              {liveTask.aiVerificationFeedback && (
                <div className="rounded-xl bg-black/25 border border-white/10 p-3 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {liveTask.aiVerificationFeedback}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Before & After Photos Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(['before', 'after'] as const).map((kind) => {
            const photoUrl = kind === 'before' ? liveTask.beforePhoto : liveTask.afterPhoto;
            const fileInputRef = kind === 'before' ? beforeFileRef : afterFileRef;
            const isUploading = uploadingKind === kind;

            return (
              <div key={kind} className="glass-subtle rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    {kind === 'before' ? t.beforePhotoLabel : t.afterPhotoLabel}
                  </span>
                  {photoUrl && (
                    <span className="text-[11px] font-semibold text-[#B7F36B]">✓</span>
                  )}
                </div>

                {photoUrl ? (
                  <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-black/30 border border-white/10">
                    <img
                      src={photoUrl}
                      alt={kind === 'before' ? t.beforePhotoLabel : t.afterPhotoLabel}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl aspect-[4/3] border border-dashed border-white/20 flex flex-col items-center justify-center text-slate-400 gap-2 p-4 text-center">
                    <ImageIcon className="w-7 h-7 opacity-60" />
                    <span className="text-xs">
                      {kind === 'before' ? t.beforePhotoLabel : t.afterPhotoLabel}
                    </span>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    handleGalleryPick(kind, f);
                    e.target.value = '';
                  }}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setCameraTarget(kind)}
                    className="py-2.5 px-3 rounded-xl glass-card hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px]"
                  >
                    {isUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5 text-[#49C5FF]" />
                    )}
                    <span>{photoUrl ? t.replacePhoto : t.openCamera}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-xl glass-card hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px]"
                  >
                    {photoUrl ? (
                      <RefreshCw className="w-3.5 h-3.5 text-[#74E5ED]" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-[#74E5ED]" />
                    )}
                    <span>{t.chooseFromGallery}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <CameraModal
        isOpen={cameraTarget !== null}
        language={language}
        onClose={() => setCameraTarget(null)}
        onCapture={handleCameraCapture}
      />
    </div>
  );
};
