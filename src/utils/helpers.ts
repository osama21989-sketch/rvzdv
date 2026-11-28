import { DayCode, StudySession, StudyTask } from '../types';

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayCode(date: Date = new Date()): DayCode {
  const map: DayCode[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[date.getDay()];
}

export function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function validatePhoneClient(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  const normalized = cleaned.startsWith('00') ? `+${cleaned.slice(2)}` : cleaned;
  const digits = normalized.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15 && /^\+?\d{8,15}$/.test(normalized);
}

export function validateEmailClient(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 150;
}

export function isTaskOverdue(task: StudyTask, now: Date = new Date()): boolean {
  if (task.status === 'completed') return false;
  const todayKey = getDateKey(now);
  if (task.dueDate < todayKey) return true;
  if (task.dueDate === todayKey) {
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return task.dueTime < nowTime;
  }
  return false;
}

export function computeStudyStreak(
  tasks: StudyTask[],
  sessions: StudySession[],
  daysOff: DayCode[]
): number {
  const activeDates = new Set<string>();
  for (const t of tasks) {
    if (t.status === 'completed' && t.completedAt > 0) {
      activeDates.add(getDateKey(new Date(t.completedAt)));
    }
  }
  for (const s of sessions) {
    if (s.completed && s.dateKey) {
      activeDates.add(s.dateKey);
    }
  }

  let streak = 0;
  const cursor = new Date();
  const todayKey = getDateKey(cursor);

  // If today isn't logged yet, allow checking from yesterday so streak doesn't prematurely zero mid-day
  if (!activeDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const key = getDateKey(cursor);
    const dayCode = getDayCode(cursor);
    if (activeDates.has(key)) {
      streak++;
    } else if (daysOff.includes(dayCode)) {
      // Scheduled day off preserves streak without breaking it
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export async function compressImageFile(file: File | Blob, maxWidth = 960, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        let result = canvas.toDataURL('image/jpeg', quality);
        if (result.length > 420000) {
          result = canvas.toDataURL('image/jpeg', 0.5);
        }
        if (result.length > 445000) {
          reject(new Error('PHOTO_TOO_LARGE'));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function playGentleChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.12 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.5);
    });
  } catch {
    // Ignore audio context block before user gesture
  }
}

export function playHighPriorityAlarm(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([350, 150, 350, 150, 500]);
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const pattern = [880, 1046.5, 880, 1174.66, 880, 1318.5];
    pattern.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.22;
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.55, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.21);
    });
  } catch {
    // Fallback ignored if audio gesture not unlocked yet
  }
}

export async function showSystemNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: `zaker-${Date.now()}`,
          requireInteraction: true,
        });
        return;
      }
    }
    new Notification(title, { body, icon: '/pwa-192x192.png', requireInteraction: true });
  } catch {
    // Fallback ignored cleanly
  }
}
