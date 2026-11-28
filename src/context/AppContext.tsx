import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User as FirebaseUser,
  deleteUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  syncRealtimeStudyState,
} from '../lib/firebase';
import { getTranslations } from '../i18n';
import { useTasks } from '../hooks/useTasks';
import {
  AchievementRecord,
  AchievementType,
  AppNotification,
  AppRoute,
  AvatarConfig,
  DayCode,
  HomeworkVerificationResult,
  Language,
  PomodoroMode,
  StudySession,
  StudyTask,
  ThemeMode,
  UserProfile,
} from '../types';
import {
  computeStudyStreak,
  generateId,
  getDateKey,
  getDayCode,
  playGentleChime,
  playHighPriorityAlarm,
  showSystemNotification,
} from '../utils/helpers';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface RegisterPayload {
  name: string;
  phone: string;
  birthDate: string;
  grade: string;
  email: string;
  password: string;
  confirmPassword: string;
  linkedBookIds?: string[];
}

interface LoginPayload {
  phone: string;
  password: string;
}

interface OfflineMutation {
  id: string;
  kind: 'createTask' | 'updateTask' | 'deleteTask' | 'logSession';
  payload: unknown;
}

interface AppContextValue {
  isBooting: boolean;
  hasSeenOnboarding: boolean;
  completeOnboardingSplash: () => void;
  user: UserProfile | null;
  tasks: StudyTask[];
  sessions: StudySession[];
  achievements: AchievementRecord[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  language: Language;
  theme: ThemeMode;
  route: AppRoute;
  setRoute: (r: AppRoute) => void;
  setLanguage: (lang: Language) => Promise<void>;
  setTheme: (mode: ThemeMode) => Promise<void>;
  notifyToast: (type: 'success' | 'error' | 'info', text: string) => void;
  dismissToast: (id: string) => void;
  markNotificationsRead: () => void;
  requestNotificationPermission: () => Promise<boolean>;
  // Auth
  signInWithGoogle: () => Promise<void>;
  registerWithPhone: (payload: RegisterPayload) => Promise<void>;
  loginWithPhone: (payload: LoginPayload) => Promise<void>;
  resetPhonePassword: (payload: {
    phone: string;
    email: string;
    birthDate: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
  changePhonePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  // Profile & Setup
  saveInitialSetup: (daysOffCount: number, daysOff: DayCode[], dailyReminderTime: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updateProfilePhoto: (photoDataUrl: string | null) => Promise<void>;
  updateAvatarConfig: (config: AvatarConfig) => Promise<void>;
  spendXpAndBuy: (input: {
    cost: number;
    unlockItemKey?: string;
    giftId?: string;
    addStreakFreeze?: number;
    doubleXpMinutes?: number;
    avatarConfig?: AvatarConfig;
  }) => Promise<void>;
  toggleLinkedBook: (bookId: string) => Promise<void>;
  setLinkedBooks: (bookIds: string[]) => Promise<void>;
  isFirestoreAuth: boolean;
  availableXp: number;
  // Tasks & Reminders
  createTask: (input: {
    subject: string;
    lesson: string;
    title: string;
    goal: string;
    dueDate: string;
    dueTime: string;
    priority: StudyTask['priority'];
    status: StudyTask['status'];
  }) => Promise<StudyTask>;
  updateTask: (taskId: string, patch: Partial<StudyTask>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  attachHomeworkPhoto: (
    taskId: string,
    kind: 'before' | 'after',
    dataUrl: string
  ) => Promise<{ verification?: HomeworkVerificationResult; aiError?: string }>;
  verifyHomeworkWithAi: (
    taskId: string,
    overrideBefore?: string,
    overrideAfter?: string
  ) => Promise<{ verification?: HomeworkVerificationResult; aiError?: string }>;
  snoozeTaskReminder: (taskId: string) => Promise<void>;
  // Pomodoro & Achievements
  logStudySession: (input: {
    taskId: string;
    subject: string;
    mode: PomodoroMode;
    duration: number;
  }) => Promise<void>;
  unlockAchievement: (type: AchievementType, xpEarned: number) => Promise<void>;
  awardXp: (amount: number) => Promise<void>;
  studyStreak: number;
  pendingAiTopic: { subject: string; prompt: string; autoSend?: boolean } | null;
  setPendingAiTopic: (topic: { subject: string; prompt: string; autoSend?: boolean } | null) => void;
  proModalOpen: boolean;
  setProModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THIRTY_MIN_MS = 30 * 60 * 1000;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('zaker_lang');
    return saved === 'en' ? 'en' : 'ar';
  });
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('zaker_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean>(
    () => localStorage.getItem('zaker_onboarding_seen') === '1'
  );

  const [isBooting, setIsBooting] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [phoneTasks, setPhoneTasks] = useState<StudyTask[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [pendingAiTopic, setPendingAiTopic] = useState<{ subject: string; prompt: string; autoSend?: boolean } | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);

  const fbTasksHook = useTasks(firebaseUser?.uid || null);
  const tasks = firebaseUser ? fbTasksHook.tasks : phoneTasks;

  const phoneTokenRef = useRef<string>('');
  const dailyRemindedDateRef = useRef<string>(localStorage.getItem('zaker_last_daily_rem') || '');
  const lastAlarmPulseRef = useRef<number>(0);
  const unlockingRef = useRef<Set<AchievementType>>(new Set());

  const t = useMemo(() => getTranslations(language), [language]);

  // Apply dir/lang/dark class on <html>
  useEffect(() => {
    const html = document.documentElement;
    html.lang = language;
    html.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('zaker_lang', language);
  }, [language]);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    localStorage.setItem('zaker_theme', theme);
  }, [theme]);

  const notifyToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const completeOnboardingSplash = useCallback(() => {
    localStorage.setItem('zaker_onboarding_seen', '1');
    setHasSeenOnboarding(true);
  }, []);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers || {});
      headers.set('Content-Type', 'application/json');
      headers.set('X-Requested-With', 'XMLHttpRequest');
      if (phoneTokenRef.current) {
        headers.set('Authorization', `Bearer ${phoneTokenRef.current}`);
      }
      const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    },
    []
  );

  // Cache data locally for offline availability
  useEffect(() => {
    if (!user?.userId) return;
    try {
      localStorage.setItem(
        `zaker_cache_${user.userId}`,
        JSON.stringify({ user, tasks, sessions, achievements })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [user, tasks, sessions, achievements]);

  const loadPhoneWorkspace = useCallback(async () => {
    const data = await apiFetch('/api/workspace/data', { method: 'GET' });
    setPhoneTasks(Array.isArray(data.tasks) ? data.tasks : []);
    setSessions(Array.isArray(data.studySessions) ? data.studySessions : []);
    setAchievements(Array.isArray(data.achievements) ? data.achievements : []);
  }, [apiFetch]);

  // Boot auth: check Firebase Auth + Phone Session Cookie
  useEffect(() => {
    let resolvedInitial = false;
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setHasSeenOnboarding(true);
        localStorage.setItem('zaker_onboarding_seen', '1');
        setIsBooting(false);
        resolvedInitial = true;
        return;
      }

      if (!resolvedInitial) {
        try {
          const meData = await apiFetch('/api/auth/me', { method: 'GET' });
          if (meData.user) {
            setUser(meData.user);
            if (meData.user.language) setLanguageState(meData.user.language);
            if (meData.user.theme) setThemeState(meData.user.theme);
            setHasSeenOnboarding(true);
            localStorage.setItem('zaker_onboarding_seen', '1');
            await loadPhoneWorkspace();
          }
        } catch {
          // Not signed in via phone session
        } finally {
          setIsBooting(false);
          resolvedInitial = true;
        }
      }
    });

    return () => unsubAuth();
  }, [apiFetch, loadPhoneWorkspace]);

  // Firestore real-time listeners for Google Auth users
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const userRef = doc(db, 'users', uid);

    const unsubUser = onSnapshot(
      userRef,
      async (snap) => {
        if (!snap.exists()) {
          let pendingBooks: string[] = [];
          let pendingGrade = '';
          try {
            const rawBooks = localStorage.getItem('zaker_pending_books');
            if (rawBooks) {
              const parsed = JSON.parse(rawBooks);
              if (Array.isArray(parsed)) {
                pendingBooks = parsed
                  .filter((id): id is string => typeof id === 'string' && /^[a-zA-Z0-9_\-]+$/.test(id))
                  .slice(0, 30);
              }
            }
            const rawGrade = localStorage.getItem('zaker_pending_grade');
            if (rawGrade && rawGrade.length <= 80) pendingGrade = rawGrade;
          } catch {
            // ignore storage errors
          }

          const initialProfile = {
            userId: uid,
            name: (firebaseUser.displayName || 'Student').slice(0, 100),
            phone: '',
            email: (firebaseUser.email || '').slice(0, 150),
            birthDate: '',
            grade: pendingGrade,
            language,
            theme,
            daysOffCount: 1,
            daysOff: ['fri'] as DayCode[],
            dailyReminderTime: '16:00',
            notificationsEnabled: false,
            onboardingCompleted: false,
            xp: 0,
            linkedBookIds: pendingBooks,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userRef, initialProfile);
            localStorage.removeItem('zaker_pending_books');
            localStorage.removeItem('zaker_pending_grade');
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
          }
        } else {
          const data = snap.data() as UserProfile;
          setUser({
            ...data,
            authMethod: 'google',
            photoURL: data.photoRemoved ? undefined : (data.photoURL || firebaseUser.photoURL || undefined),
          });
          if (data.language && data.language !== language) setLanguageState(data.language);
          if (data.theme && data.theme !== theme) setThemeState(data.theme);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const sessionsQ = query(collection(db, 'studySessions'), where('userId', '==', uid));
    const unsubSessions = onSnapshot(
      sessionsQ,
      (snap) => {
        const list: StudySession[] = [];
        snap.forEach((d) => list.push(d.data() as StudySession));
        setSessions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'studySessions')
    );

    const achQ = query(collection(db, 'achievements'), where('userId', '==', uid));
    const unsubAch = onSnapshot(
      achQ,
      (snap) => {
        const list: AchievementRecord[] = [];
        snap.forEach((d) => list.push(d.data() as AchievementRecord));
        setAchievements(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'achievements')
    );

    return () => {
      unsubUser();
      unsubSessions();
      unsubAch();
    };
  }, [firebaseUser]);

  // Offline Queue Sync for Phone Users
  useEffect(() => {
    if (!user || user.authMethod !== 'phone') return;
    const queueKey = `zaker_queue_${user.userId}`;

    const flushQueue = async () => {
      if (!navigator.onLine) return;
      const raw = localStorage.getItem(queueKey);
      if (!raw) return;
      let items: OfflineMutation[] = [];
      try {
        items = JSON.parse(raw);
      } catch {
        localStorage.removeItem(queueKey);
        return;
      }
      if (!Array.isArray(items) || items.length === 0) return;

      const remaining: OfflineMutation[] = [];
      for (const item of items) {
        try {
          if (item.kind === 'createTask') {
            await apiFetch('/api/workspace/tasks', {
              method: 'POST',
              body: JSON.stringify(item.payload),
            });
          } else if (item.kind === 'updateTask') {
            const p = item.payload as { taskId: string; patch: Partial<StudyTask> };
            await apiFetch(`/api/workspace/tasks/${p.taskId}`, {
              method: 'PATCH',
              body: JSON.stringify(p.patch),
            });
          } else if (item.kind === 'deleteTask') {
            const p = item.payload as { taskId: string };
            await apiFetch(`/api/workspace/tasks/${p.taskId}`, { method: 'DELETE' });
          } else if (item.kind === 'logSession') {
            await apiFetch('/api/workspace/sessions', {
              method: 'POST',
              body: JSON.stringify(item.payload),
            });
          }
        } catch {
          remaining.push(item);
        }
      }
      if (remaining.length === 0) {
        localStorage.removeItem(queueKey);
        loadPhoneWorkspace().catch(() => undefined);
      } else {
        localStorage.setItem(queueKey, JSON.stringify(remaining));
      }
    };

    flushQueue();
    window.addEventListener('online', flushQueue);
    return () => window.removeEventListener('online', flushQueue);
  }, [user, apiFetch, loadPhoneWorkspace]);

  const enqueueOfflineMutation = useCallback(
    (mutation: OfflineMutation) => {
      if (!user) return;
      const queueKey = `zaker_queue_${user.userId}`;
      const existingRaw = localStorage.getItem(queueKey);
      const list: OfflineMutation[] = existingRaw ? JSON.parse(existingRaw) : [];
      list.push(mutation);
      localStorage.setItem(queueKey, JSON.stringify(list));
    },
    [user]
  );

  // --- Profile & Preferences ---
  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return;
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const allowedPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        const keys = [
          'name',
          'phone',
          'email',
          'birthDate',
          'grade',
          'language',
          'theme',
          'daysOffCount',
          'daysOff',
          'dailyReminderTime',
          'notificationsEnabled',
          'onboardingCompleted',
          'linkedBookIds',
          'photoURL',
          'photoRemoved',
        ] as const;
        for (const k of keys) {
          if (k in patch && patch[k] !== undefined) {
            allowedPatch[k] = patch[k];
          }
        }
        try {
          await updateDoc(userRef, allowedPatch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      } else {
        const res = await apiFetch('/api/workspace/profile', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        if (res.user) setUser(res.user);
      }
    },
    [user, firebaseUser, apiFetch]
  );

  const availableXp = useMemo(
    () => Math.max(0, (user?.xp || 0) - (user?.xpSpent || 0)),
    [user?.xp, user?.xpSpent]
  );

  const updateProfilePhoto = useCallback(
    async (photoDataUrl: string | null) => {
      if (!user) return;
      if (photoDataUrl === null) {
        await updateProfile({ photoURL: '', photoRemoved: true });
      } else {
        await updateProfile({ photoURL: photoDataUrl, photoRemoved: false });
      }
    },
    [user, updateProfile]
  );

  const updateAvatarConfig = useCallback(
    async (config: AvatarConfig) => {
      if (!user) return;
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            avatarConfig: config,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      } else {
        const res = await apiFetch('/api/workspace/profile', {
          method: 'PATCH',
          body: JSON.stringify({ avatarConfig: config }),
        });
        if (res.user) setUser(res.user);
      }
    },
    [user, firebaseUser, apiFetch]
  );

  const spendXpAndBuy = useCallback(
    async (input: {
      cost: number;
      unlockItemKey?: string;
      giftId?: string;
      addStreakFreeze?: number;
      doubleXpMinutes?: number;
      avatarConfig?: AvatarConfig;
    }) => {
      if (!user) return;
      const currentSpent = user.xpSpent || 0;
      const currentAvailable = Math.max(0, (user.xp || 0) - currentSpent);
      if (input.cost > currentAvailable) {
        throw new Error(
          language === 'ar' ? 'رصيد XP المتاح لا يكفي للشراء.' : 'Not enough spendable XP.'
        );
      }

      const nextSpent = currentSpent + input.cost;
      const currentUnlocked = Array.isArray(user.unlockedItems) ? user.unlockedItems : [];
      const nextUnlocked =
        input.unlockItemKey && !currentUnlocked.includes(input.unlockItemKey)
          ? [...currentUnlocked, input.unlockItemKey].slice(0, 80)
          : currentUnlocked;

      const currentGifts = Array.isArray(user.giftsOwned) ? user.giftsOwned : [];
      const nextGifts =
        input.giftId && !currentGifts.includes(input.giftId)
          ? [...currentGifts, input.giftId].slice(0, 40)
          : currentGifts;

      const nextFreezes = Math.min(
        20,
        (user.streakFreezes || 0) + (input.addStreakFreeze || 0)
      );
      const nowMs = Date.now();
      const baseDoubleUntil = Math.max(nowMs, user.doubleXpUntil || 0);
      const nextDoubleUntil = input.doubleXpMinutes
        ? baseDoubleUntil + input.doubleXpMinutes * 60 * 1000
        : user.doubleXpUntil || 0;

      const payload: Record<string, unknown> = {
        xpSpent: nextSpent,
        unlockedItems: nextUnlocked,
        giftsOwned: nextGifts,
        streakFreezes: nextFreezes,
        doubleXpUntil: nextDoubleUntil,
      };
      if (input.avatarConfig) {
        payload.avatarConfig = input.avatarConfig;
      }

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      } else {
        const res = await apiFetch('/api/workspace/profile', {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        if (res.user) setUser(res.user);
      }
      playGentleChime();
    },
    [user, firebaseUser, apiFetch, language]
  );

  const setLanguage = useCallback(
    async (lang: Language) => {
      setLanguageState(lang);
      if (user) {
        await updateProfile({ language: lang });
      }
    },
    [user, updateProfile]
  );

  const setTheme = useCallback(
    async (mode: ThemeMode) => {
      setThemeState(mode);
      if (user) {
        await updateProfile({ theme: mode });
      }
    },
    [user, updateProfile]
  );

  const saveInitialSetup = useCallback(
    async (daysOffCount: number, daysOff: DayCode[], dailyReminderTime: string) => {
      await updateProfile({
        daysOffCount,
        daysOff: daysOff.slice(0, daysOffCount),
        dailyReminderTime,
        onboardingCompleted: true,
      });
    },
    [updateProfile]
  );

  const setLinkedBooks = useCallback(
    async (bookIds: string[]) => {
      const sanitized = Array.from(
        new Set(bookIds.filter((id) => typeof id === 'string' && /^[a-zA-Z0-9_\-]+$/.test(id)))
      ).slice(0, 30);
      await updateProfile({ linkedBookIds: sanitized });
    },
    [updateProfile]
  );

  const toggleLinkedBook = useCallback(
    async (bookId: string) => {
      if (!user) return;
      const current = Array.isArray(user.linkedBookIds) ? user.linkedBookIds : [];
      const exists = current.includes(bookId);
      const next = exists
        ? current.filter((id) => id !== bookId)
        : current.length >= 30
          ? current
          : [...current, bookId];
      await updateProfile({ linkedBookIds: next });
    },
    [user, updateProfile]
  );

  // --- Auth Methods ---
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setHasSeenOnboarding(true);
    localStorage.setItem('zaker_onboarding_seen', '1');
  }, []);

  const registerWithPhone = useCallback(
    async (payload: RegisterPayload) => {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...payload, language }),
      });
      if (data.token) phoneTokenRef.current = data.token;
      setUser(data.user);
      setPhoneTasks([]);
      setSessions([]);
      setAchievements([]);
      setHasSeenOnboarding(true);
      localStorage.setItem('zaker_onboarding_seen', '1');
    },
    [apiFetch, language]
  );

  const loginWithPhone = useCallback(
    async (payload: LoginPayload) => {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ ...payload, language }),
      });
      if (data.token) phoneTokenRef.current = data.token;
      setUser(data.user);
      if (data.user?.language) setLanguageState(data.user.language);
      if (data.user?.theme) setThemeState(data.user.theme);
      setHasSeenOnboarding(true);
      localStorage.setItem('zaker_onboarding_seen', '1');
      await loadPhoneWorkspace();
    },
    [apiFetch, language, loadPhoneWorkspace]
  );

  const resetPhonePassword = useCallback(
    async (payload: {
      phone: string;
      email: string;
      birthDate: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ ...payload, language }),
      });
    },
    [apiFetch, language]
  );

  const changePhonePassword = useCallback(
    async (payload: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ ...payload, language }),
      });
    },
    [apiFetch, language]
  );

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    } else {
      await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    }
    phoneTokenRef.current = '';
    setUser(null);
    setPhoneTasks([]);
    setSessions([]);
    setAchievements([]);
    setNotifications([]);
    setRoute('dashboard');
  }, [firebaseUser, apiFetch]);

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    const uid = user.userId;
    if (firebaseUser) {
      const batch = writeBatch(db);
      tasks.forEach((tk) => batch.delete(doc(db, 'tasks', tk.taskId)));
      sessions.forEach((s) => batch.delete(doc(db, 'studySessions', s.sessionId)));
      achievements.forEach((a) => batch.delete(doc(db, 'achievements', a.achievementId)));
      batch.delete(doc(db, 'users', uid));
      try {
        await batch.commit();
        await deleteUser(firebaseUser);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      }
    } else {
      await apiFetch('/api/auth/account', { method: 'DELETE' });
    }
    localStorage.removeItem(`zaker_cache_${uid}`);
    localStorage.removeItem(`zaker_queue_${uid}`);
    phoneTokenRef.current = '';
    setUser(null);
    setPhoneTasks([]);
    setSessions([]);
    setAchievements([]);
    setRoute('dashboard');
  }, [user, firebaseUser, tasks, sessions, achievements, apiFetch]);

  const awardXp = useCallback(
    async (amount: number) => {
      if (!user || amount <= 0) return;
      const multiplier = (user.doubleXpUntil || 0) > Date.now() ? 2 : 1;
      const safeGain = Math.min(1000, Math.round(amount * multiplier));
      const nextXp = Math.min(1000000, (user.xp || 0) + safeGain);
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            xp: nextXp,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      } else {
        const res = await apiFetch('/api/workspace/profile', {
          method: 'PATCH',
          body: JSON.stringify({ xp: nextXp }),
        });
        if (res.user) setUser(res.user);
      }
    },
    [user, firebaseUser, apiFetch]
  );

  // --- Tasks CRUD (uses Firestore useTasks hook for Firebase users & Express API for Phone users) ---
  const createTask = useCallback(
    async (input: {
      subject: string;
      lesson: string;
      title: string;
      goal: string;
      dueDate: string;
      dueTime: string;
      priority: StudyTask['priority'];
      status: StudyTask['status'];
    }) => {
      if (!user) throw new Error('Not authenticated');
      if (firebaseUser) {
        return fbTasksHook.addTask(input);
      }
      const taskId = generateId('tsk');
      const baseTask: StudyTask = {
        taskId,
        userId: user.userId,
        subject: input.subject.trim().slice(0, 80),
        lesson: input.lesson.trim().slice(0, 120),
        title: input.title.trim().slice(0, 160),
        goal: input.goal.trim().slice(0, 500),
        dueDate: input.dueDate,
        dueTime: input.dueTime,
        priority: input.priority,
        status: input.status,
        beforePhoto: '',
        afterPhoto: '',
        reminderStatus: 'none',
        reminderTime: 0,
        reminderStartedAt: 0,
        reminderNotifiedAt: 0,
        snoozeCount: 0,
        completedAt: input.status === 'completed' ? Date.now() : 0,
        aiVerificationStatus: 'none',
        aiVerificationFeedback: '',
      };

      setPhoneTasks((prev) => [baseTask, ...prev]);
      if (navigator.onLine) {
        await apiFetch('/api/workspace/tasks', {
          method: 'POST',
          body: JSON.stringify(baseTask),
        });
      } else {
        enqueueOfflineMutation({ id: generateId('mut'), kind: 'createTask', payload: baseTask });
      }
      return baseTask;
    },
    [user, firebaseUser, fbTasksHook, apiFetch, enqueueOfflineMutation]
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<StudyTask>) => {
      if (!user) return;
      if (firebaseUser) {
        await fbTasksHook.updateTask(taskId, patch);
        return;
      }
      setPhoneTasks((prev) => prev.map((tk) => (tk.taskId === taskId ? { ...tk, ...patch } : tk)));
      if (navigator.onLine) {
        await apiFetch(`/api/workspace/tasks/${taskId}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
      } else {
        enqueueOfflineMutation({
          id: generateId('mut'),
          kind: 'updateTask',
          payload: { taskId, patch },
        });
      }
    },
    [user, firebaseUser, fbTasksHook, apiFetch, enqueueOfflineMutation]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) return;
      if (firebaseUser) {
        await fbTasksHook.deleteTask(taskId);
        return;
      }
      setPhoneTasks((prev) => prev.filter((tk) => tk.taskId !== taskId));
      if (navigator.onLine) {
        await apiFetch(`/api/workspace/tasks/${taskId}`, { method: 'DELETE' });
      } else {
        enqueueOfflineMutation({
          id: generateId('mut'),
          kind: 'deleteTask',
          payload: { taskId },
        });
      }
    },
    [user, firebaseUser, fbTasksHook, apiFetch, enqueueOfflineMutation]
  );

  // --- Homework Photo & AI Before/After Verification Logic ---
  const verifyHomeworkWithAi = useCallback(
    async (
      taskId: string,
      overrideBefore?: string,
      overrideAfter?: string
    ): Promise<{ verification?: HomeworkVerificationResult; aiError?: string }> => {
      const target = tasks.find((tk) => tk.taskId === taskId);
      if (!target) return {};
      const beforePhoto = overrideBefore ?? target.beforePhoto;
      const afterPhoto = overrideAfter ?? target.afterPhoto;
      if (!beforePhoto || !afterPhoto) return {};

      try {
        const res = await fetch('/api/ai/verify-homework', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            beforePhoto,
            afterPhoto,
            subject: target.subject,
            title: target.title,
            goal: target.goal,
            language,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { aiError: data.error || 'AI verification failed' };
        }
        const verification = data.verification as HomeworkVerificationResult;
        const formattedFeedback = [
          verification.feedback,
          ...(verification.missingOrHints?.length ? verification.missingOrHints.map((h) => `• ${h}`) : []),
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 2000);

        if (verification.solved) {
          await updateTask(taskId, {
            aiVerificationStatus: 'verified',
            aiVerificationFeedback: formattedFeedback,
            reminderStatus: 'stopped',
            reminderTime: 0,
          });
          if (target.aiVerificationStatus !== 'verified') {
            await awardXp(25).catch(() => undefined);
          }
        } else {
          const now = Date.now();
          await updateTask(taskId, {
            aiVerificationStatus: 'needs_work',
            aiVerificationFeedback: formattedFeedback,
            reminderStatus: 'scheduled',
            reminderTime: now + THIRTY_MIN_MS,
          });
        }
        return { verification };
      } catch (err) {
        return { aiError: err instanceof Error ? err.message : String(err) };
      }
    },
    [tasks, language, updateTask, awardXp]
  );

  const attachHomeworkPhoto = useCallback(
    async (
      taskId: string,
      kind: 'before' | 'after',
      dataUrl: string
    ): Promise<{ verification?: HomeworkVerificationResult; aiError?: string }> => {
      const target = tasks.find((tk) => tk.taskId === taskId);
      if (!target) return {};
      const now = Date.now();

      if (kind === 'before') {
        const shouldStartReminder = !target.afterPhoto;
        await updateTask(taskId, {
          beforePhoto: dataUrl,
          reminderStatus: shouldStartReminder ? 'scheduled' : 'stopped',
          reminderTime: shouldStartReminder ? now + THIRTY_MIN_MS : 0,
          reminderStartedAt: shouldStartReminder ? now : target.reminderStartedAt,
          reminderNotifiedAt: 0,
          snoozeCount: 0,
        });
        return {};
      }

      // After-solving photo attached -> stop reminder immediately and run AI before/after check if beforePhoto exists
      await updateTask(taskId, {
        afterPhoto: dataUrl,
        reminderStatus: 'stopped',
        reminderTime: 0,
      });

      if (target.beforePhoto) {
        return verifyHomeworkWithAi(taskId, target.beforePhoto, dataUrl);
      }
      return {};
    },
    [tasks, updateTask, verifyHomeworkWithAi]
  );

  const snoozeTaskReminder = useCallback(
    async (taskId: string) => {
      const target = tasks.find((tk) => tk.taskId === taskId);
      if (!target) return;
      const now = Date.now();
      await updateTask(taskId, {
        reminderStatus: 'snoozed',
        reminderTime: now + THIRTY_MIN_MS,
        snoozeCount: (target.snoozeCount || 0) + 1,
      });
      setNotifications((prev) => prev.filter((n) => n.taskId !== taskId));
    },
    [tasks, updateTask]
  );

  // --- Pomodoro Study Sessions & Achievements ---
  const logStudySession = useCallback(
    async (input: {
      taskId: string;
      subject: string;
      mode: PomodoroMode;
      duration: number;
    }) => {
      if (!user) return;
      const sessionId = generateId('ses');
      const session: StudySession = {
        sessionId,
        userId: user.userId,
        taskId: input.taskId,
        subject: input.subject.slice(0, 80),
        mode: input.mode,
        duration: Math.max(1, Math.min(180, Math.round(input.duration))),
        completed: true,
        dateKey: getDateKey(),
      };

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'studySessions', sessionId), {
            ...session,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `studySessions/${sessionId}`);
        }
      } else {
        setSessions((prev) => [session, ...prev]);
        if (navigator.onLine) {
          await apiFetch('/api/workspace/sessions', {
            method: 'POST',
            body: JSON.stringify(session),
          });
        } else {
          enqueueOfflineMutation({ id: generateId('mut'), kind: 'logSession', payload: session });
        }
      }
    },
    [user, firebaseUser, apiFetch, enqueueOfflineMutation]
  );

  const unlockAchievement = useCallback(
    async (type: AchievementType, xpEarned: number) => {
      if (!user) return;
      if (achievements.some((a) => a.type === type) || unlockingRef.current.has(type)) {
        return;
      }
      unlockingRef.current.add(type);
      const achievementId = generateId('ach');
      const record: AchievementRecord = {
        achievementId,
        userId: user.userId,
        type,
        xpEarned,
      };
      try {
        if (firebaseUser) {
          await setDoc(doc(db, 'achievements', achievementId), {
            ...record,
            earnedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', user.userId), {
            xp: Math.min(1000000, (user.xp || 0) + xpEarned),
            updatedAt: serverTimestamp(),
          });
        } else {
          const res = await apiFetch('/api/workspace/achievements', {
            method: 'POST',
            body: JSON.stringify(record),
          });
          if (res.achievement) {
            setAchievements((prev) => [...prev, res.achievement]);
          }
          if (typeof res.xp === 'number') {
            setUser((prev) => (prev ? { ...prev, xp: res.xp } : prev));
          }
        }
        const badgeTitle = t.achievementsMeta[type]?.title || type;
        notifyToast('success', `${badgeTitle} (+${xpEarned} XP)`);
      } catch {
        unlockingRef.current.delete(type);
      }
    },
    [user, achievements, firebaseUser, apiFetch, t.achievementsMeta, notifyToast]
  );

  const studyStreak = useMemo(
    () => computeStudyStreak(tasks, sessions, user?.daysOff || []),
    [tasks, sessions, user?.daysOff]
  );

  // Automatic real-activity Achievement Evaluator
  useEffect(() => {
    if (!user) return;
    const completedTasks = tasks.filter((tk) => tk.status === 'completed');
    const photoCompletedTasks = tasks.filter((tk) => Boolean(tk.beforePhoto && tk.afterPhoto));
    const todayKey = getDateKey();
    const todayTasks = tasks.filter((tk) => tk.dueDate === todayKey);

    if (completedTasks.length >= 1) unlockAchievement('first_task', 50);
    if (completedTasks.length >= 50) unlockAchievement('tasks_50', 500);
    if (sessions.filter((s) => s.completed).length >= 1) unlockAchievement('first_focus', 50);
    if (studyStreak >= 5) unlockAchievement('streak_5', 150);
    if (studyStreak >= 7) unlockAchievement('streak_7', 250);
    if (photoCompletedTasks.length >= 5) unlockAchievement('photo_master', 150);
    if (todayTasks.length > 0 && todayTasks.every((tk) => tk.status === 'completed')) {
      unlockAchievement('daily_sweep', 100);
    }
  }, [user, tasks, sessions, studyStreak, unlockAchievement]);

  // --- Independent Per-Task Background Reminder Ticker (single interval, zero duplicates) ---
  useEffect(() => {
    if (!user) return;

    const checkReminders = async () => {
      const now = Date.now();
      for (const task of tasks) {
        if (
          task.beforePhoto &&
          !task.afterPhoto &&
          (task.reminderStatus === 'scheduled' || task.reminderStatus === 'snoozed') &&
          task.reminderTime > 0 &&
          now >= task.reminderTime
        ) {
          await updateTask(task.taskId, {
            reminderStatus: 'notified',
            reminderNotifiedAt: now,
          });
          const title =
            language === 'ar' ? `تنبيه واجب: ${task.subject}` : `Homework Alarm: ${task.subject}`;
          const body =
            language === 'ar'
              ? `حان وقت حل "${task.title}" وتصوير الورقة بعد الحل لإيقاف الرنين.`
              : `Time to solve "${task.title}" and attach the solved paper to stop the alarm.`;
          playHighPriorityAlarm();
          lastAlarmPulseRef.current = now;
          showSystemNotification(title, body);
          setNotifications((prev) => [
            {
              id: generateId('notif'),
              taskId: task.taskId,
              title,
              body,
              createdAt: now,
              read: false,
            },
            ...prev,
          ]);
        } else if (
          task.beforePhoto &&
          !task.afterPhoto &&
          task.reminderStatus === 'notified' &&
          now - lastAlarmPulseRef.current >= 45000
        ) {
          // Persistent repeating high-priority alarm until solution photo is attached or snoozed
          lastAlarmPulseRef.current = now;
          playHighPriorityAlarm();
        }
      }

      // Daily Study Reminder check
      const todayKey = getDateKey();
      const todayCode = getDayCode();
      if (
        user.onboardingCompleted &&
        !user.daysOff.includes(todayCode) &&
        dailyRemindedDateRef.current !== todayKey
      ) {
        const nowTime = `${String(new Date().getHours()).padStart(2, '0')}:${String(
          new Date().getMinutes()
        ).padStart(2, '0')}`;
        if (nowTime >= user.dailyReminderTime) {
          dailyRemindedDateRef.current = todayKey;
          localStorage.setItem('zaker_last_daily_rem', todayKey);
          const title = language === 'ar' ? 'موعد المذاكرة اليومي — ZAKER' : 'Daily Study Time — ZAKER';
          const body =
            language === 'ar'
              ? 'حان وقت مراجعة مهامك وجلسة التركيز اليومية!'
              : 'Time for your daily study check-in and focus session!';
          showSystemNotification(title, body);
          setNotifications((prev) => [
            {
              id: generateId('notif'),
              title,
              body,
              createdAt: now,
              read: false,
            },
            ...prev,
          ]);
        }
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 10000);
    return () => window.clearInterval(timer);
  }, [user, tasks, language, updateTask]);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    const perm = await Notification.requestPermission();
    const granted = perm === 'granted';
    if (user) {
      await updateProfile({ notificationsEnabled: granted });
    }
    return granted;
  }, [user, updateProfile]);

  const value: AppContextValue = {
    isBooting,
    hasSeenOnboarding,
    completeOnboardingSplash,
    user,
    tasks,
    sessions,
    achievements,
    notifications,
    toasts,
    language,
    theme,
    route,
    setRoute,
    setLanguage,
    setTheme,
    notifyToast,
    dismissToast,
    markNotificationsRead,
    requestNotificationPermission,
    signInWithGoogle,
    registerWithPhone,
    loginWithPhone,
    resetPhonePassword,
    changePhonePassword,
    logout,
    deleteAccount,
    saveInitialSetup,
    updateProfile,
    updateProfilePhoto,
    updateAvatarConfig,
    spendXpAndBuy,
    toggleLinkedBook,
    setLinkedBooks,
    isFirestoreAuth: Boolean(firebaseUser),
    availableXp,
    createTask,
    updateTask,
    deleteTask,
    attachHomeworkPhoto,
    verifyHomeworkWithAi,
    snoozeTaskReminder,
    logStudySession,
    unlockAchievement,
    awardXp,
    studyStreak,
    pendingAiTopic,
    setPendingAiTopic,
    proModalOpen,
    setProModalOpen,
  };

  // Sync Firebase Realtime Database presence & live XP pulse when authenticated
  useEffect(() => {
    if (!firebaseUser || !user) return;
    const status = route === 'ai' ? 'ai_chat' : route === 'pomodoro' ? 'studying' : 'idle';
    void syncRealtimeStudyState(firebaseUser.uid, {
      status,
      xp: user.xp || 0,
      streak: studyStreak,
    });
  }, [firebaseUser, user?.xp, route, studyStreak]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
