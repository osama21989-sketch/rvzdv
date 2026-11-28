export type Language = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';
export type DayCode = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type TaskPriority = 'normal' | 'important' | 'urgent';
export type TaskStatus = 'not_started' | 'in_progress' | 'completed';
export type ReminderStatus = 'none' | 'scheduled' | 'notified' | 'snoozed' | 'stopped';
export type AIVerificationStatus = 'none' | 'verified' | 'needs_work';
export type PomodoroMode = '15' | '25' | '50' | 'custom';
export type AchievementType =
  | 'first_task'
  | 'first_focus'
  | 'streak_5'
  | 'streak_7'
  | 'daily_sweep'
  | 'tasks_50'
  | 'photo_master'
  | 'ai_planner';

export type AppRoute =
  | 'dashboard'
  | 'tasks'
  | 'library'
  | 'files'
  | 'reports'
  | 'more'
  | 'pomodoro'
  | 'ai'
  | 'shop'
  | 'achievements'
  | 'profile'
  | 'settings';

export type AuthMethod = 'google' | 'phone';

export interface AvatarConfig {
  skinColor: string;
  hairStyle: string;
  hairColor: string;
  outfit: string;
  outfitColor: string;
  accessory: string;
  bgColor: string;
  expression?: string;
}

export const SCHEMA_LIMITS = {
  NAME_MAX: 100,
  PHONE_MAX: 30,
  EMAIL_MAX: 150,
  GRADE_MAX: 80,
  SUBJECT_MAX: 80,
  LESSON_MAX: 120,
  TITLE_MAX: 160,
  GOAL_MAX: 500,
  PHOTO_MAX: 450000,
  FEEDBACK_MAX: 2000,
} as const;

export interface UserProfile {
  userId: string;
  name: string;
  phone: string;
  email: string;
  birthDate: string;
  grade: string;
  language: Language;
  theme: ThemeMode;
  daysOffCount: number;
  daysOff: DayCode[];
  dailyReminderTime: string;
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
  xp: number;
  xpSpent?: number;
  streakFreezes?: number;
  doubleXpUntil?: number;
  unlockedItems?: string[];
  giftsOwned?: string[];
  avatarConfig?: AvatarConfig;
  linkedBookIds?: string[];
  authMethod?: AuthMethod;
  photoURL?: string;
  photoRemoved?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiConversationThread {
  conversationId: string;
  userId: string;
  title: string;
  subject: string;
  lastMessagePreview: string;
  messageCount: number;
  lastMessageAt: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiConversationMessage {
  messageId: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'model';
  text: string;
  attachmentName: string;
  orderIndex: number;
  createdAt?: unknown;
}

export interface FirestoreBook {
  bookId: string;
  gradeId: string;
  stage: 'primary' | 'prep' | 'secondary';
  gradeLabelAr: string;
  gradeLabelEn: string;
  subjectAr: string;
  subjectEn: string;
  bookTitleAr: string;
  bookTitleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  accent: string;
  moeUrl: string;
  term: 'both' | 'term1' | 'term2';
  isCatalogBook: boolean;
  createdAt?: unknown;
}

export interface StudyTask {
  taskId: string;
  userId: string;
  subject: string;
  lesson: string;
  title: string;
  goal: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  status: TaskStatus;
  beforePhoto: string;
  afterPhoto: string;
  reminderStatus: ReminderStatus;
  reminderTime: number;
  reminderStartedAt: number;
  reminderNotifiedAt: number;
  snoozeCount: number;
  completedAt: number;
  aiVerificationStatus?: AIVerificationStatus;
  aiVerificationFeedback?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  sessionId: string;
  userId: string;
  taskId: string;
  subject: string;
  mode: PomodoroMode;
  duration: number;
  completed: boolean;
  dateKey: string;
  createdAt?: unknown;
}

export interface AchievementRecord {
  achievementId: string;
  userId: string;
  type: AchievementType;
  xpEarned: number;
  earnedAt?: unknown;
}

export interface StudyPlanBlock {
  order: number;
  subject: string;
  taskTitle: string;
  priority: string;
  studyMinutes: number;
  breakMinutes: number;
  recommendedTime: string;
  tip: string;
}

export interface StudyPlanResult {
  summary: string;
  scheduleBlocks: StudyPlanBlock[];
  overdueReview: string[];
  breakAdvice: string;
}

export interface HomeworkVerificationResult {
  solved: boolean;
  completionPercent: number;
  feedback: string;
  missingOrHints: string[];
}

export interface AppNotification {
  id: string;
  taskId?: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  canSnooze?: boolean;
}
