import express, { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'zaker-db.json');
const SESSION_COOKIE_NAME = 'zaker_session';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ServerUserRecord {
  userId: string;
  name: string;
  phone: string;
  email: string;
  birthDate: string;
  grade: string;
  passwordHash: string;
  language: 'ar' | 'en';
  theme: 'dark' | 'light';
  daysOffCount: number;
  daysOff: string[];
  dailyReminderTime: string;
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
  xp: number;
  linkedBookIds?: string[];
  createdAt: string;
  updatedAt: string;
}

interface ServerDbShape {
  users: Record<string, ServerUserRecord>;
  phoneIndex: Record<string, string>;
  emailIndex: Record<string, string>;
  tasks: Record<string, Record<string, unknown>>;
  studySessions: Record<string, Record<string, unknown>>;
  achievements: Record<string, Record<string, unknown>>;
}

function ensureDb(): ServerDbShape {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  if (!fs.existsSync(DB_FILE)) {
    const empty: ServerDbShape = {
      users: {},
      phoneIndex: {},
      emailIndex: {},
      tasks: {},
      studySessions: {},
      achievements: {},
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2), { mode: 0o600 });
    return empty;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerDbShape>;
    return {
      users: parsed.users || {},
      phoneIndex: parsed.phoneIndex || {},
      emailIndex: parsed.emailIndex || {},
      tasks: parsed.tasks || {},
      studySessions: parsed.studySessions || {},
      achievements: parsed.achievements || {},
    };
  } catch {
    return {
      users: {},
      phoneIndex: {},
      emailIndex: {},
      tasks: {},
      studySessions: {},
      achievements: {},
    };
  }
}

function saveDb(db: ServerDbShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, DB_FILE);
}

function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;
  return cleaned;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15 && /^\+?\d{8,15}$/.test(phone);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 150;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface SessionPayload {
  uid: string;
  exp: number;
}

function signSessionToken(uid: string): string {
  const payload: SessionPayload = {
    uid,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx === -1) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.uid || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${60 * 60 * 24 * 30}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function sanitizePublicUser(user: ServerUserRecord) {
  const { passwordHash: _omit, ...safeUser } = user;
  return { ...safeUser, authMethod: 'phone' as const };
}

interface AuthenticatedRequest extends Request {
  sessionUid?: string;
}

function requirePhoneAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token = '';
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies[SESSION_COOKIE_NAME] || '';
    if (token && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
        res.status(403).json({ error: 'Missing CSRF header for cookie-authenticated request.' });
        return;
      }
    }
  }
  const session = token ? verifySessionToken(token) : null;
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.sessionUid = session.uid;
  next();
}

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isValidTaskId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '18mb' }));

  // --- Health check ---
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(getGeminiClient()) });
  });

function sanitizeBookIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (
      typeof item === 'string' &&
      item.length >= 1 &&
      item.length <= 128 &&
      /^[a-zA-Z0-9_\-]+$/.test(item)
    ) {
      unique.add(item);
      if (unique.size >= 30) break;
    }
  }
  return Array.from(unique);
}

  // --- Phone + Password Auth Routes ---
  app.post('/api/auth/register', (req, res) => {
    const { name, phone, birthDate, grade, email, password, confirmPassword, language, linkedBookIds } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof phone !== 'string' ||
      typeof birthDate !== 'string' ||
      typeof grade !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof confirmPassword !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid input payload.' });
      return;
    }

    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    const cleanEmail = email.trim().toLowerCase();
    const cleanGrade = grade.trim();
    const cleanBirthDate = birthDate.trim();
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';

    if (!cleanName || cleanName.length > 100 || !cleanGrade || cleanGrade.length > 80 || !cleanBirthDate) {
      res.status(400).json({
        error: lang === 'ar' ? 'يرجى تعبئة جميع الحقول الأساسية بشكل صحيح.' : 'Please complete all required fields.',
      });
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      res.status(400).json({
        error: lang === 'ar' ? 'رقم الهاتف غير صالح.' : 'Invalid phone number.',
      });
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({
        error: lang === 'ar' ? 'البريد الإلكتروني غير صالح.' : 'Invalid email address.',
      });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({
        error: lang === 'ar' ? 'كلمة المرور يجب أن لا تقل عن 8 أحرف.' : 'Password must be at least 8 characters.',
      });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({
        error: lang === 'ar' ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.',
      });
      return;
    }

    const db = ensureDb();
    if (db.phoneIndex[cleanPhone] || db.emailIndex[cleanEmail]) {
      res.status(409).json({
        error:
          lang === 'ar'
            ? 'يوجد حساب مسجل بالفعل برقم الهاتف أو البريد الإلكتروني هذا.'
            : 'An account with this phone number or email already exists.',
      });
      return;
    }

    const userId = `ph_${crypto.randomUUID().replace(/-/g, '')}`;
    const nowIso = new Date().toISOString();
    const newUser: ServerUserRecord = {
      userId,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      birthDate: cleanBirthDate,
      grade: cleanGrade,
      passwordHash: hashPassword(password),
      language: lang,
      theme: 'dark',
      daysOffCount: 1,
      daysOff: ['fri'],
      dailyReminderTime: '16:00',
      notificationsEnabled: false,
      onboardingCompleted: false,
      xp: 0,
      linkedBookIds: sanitizeBookIds(linkedBookIds),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.users[userId] = newUser;
    db.phoneIndex[cleanPhone] = userId;
    db.emailIndex[cleanEmail] = userId;
    saveDb(db);

    const token = signSessionToken(userId);
    setSessionCookie(req, res, token);
    res.status(201).json({ user: sanitizePublicUser(newUser), token });
  });

  app.post('/api/auth/login', (req, res) => {
    const { phone, password, language } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    if (typeof phone !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: lang === 'ar' ? 'بيانات غير صالحة.' : 'Invalid credentials format.' });
      return;
    }
    const cleanPhone = normalizePhone(phone);
    const db = ensureDb();
    const userId = db.phoneIndex[cleanPhone];
    const user = userId ? db.users[userId] : undefined;

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({
        error: lang === 'ar' ? 'رقم الهاتف أو كلمة المرور غير صحيحة.' : 'Invalid phone number or password.',
      });
      return;
    }

    const token = signSessionToken(user.userId);
    setSessionCookie(req, res, token);
    res.json({ user: sanitizePublicUser(user), token });
  });

  app.get('/api/auth/me', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const db = ensureDb();
    const user = req.sessionUid ? db.users[req.sessionUid] : undefined;
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: sanitizePublicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { phone, email, birthDate, newPassword, confirmPassword, language } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    if (
      typeof phone !== 'string' ||
      typeof email !== 'string' ||
      typeof birthDate !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string'
    ) {
      res.status(400).json({ error: lang === 'ar' ? 'بيانات غير صالحة.' : 'Invalid input.' });
      return;
    }
    if (newPassword.length < 8 || newPassword !== confirmPassword) {
      res.status(400).json({
        error:
          lang === 'ar'
            ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل ومتطابقة.'
            : 'Password must be at least 8 characters and match.',
      });
      return;
    }
    const db = ensureDb();
    const userId = db.phoneIndex[normalizePhone(phone)];
    const user = userId ? db.users[userId] : undefined;
    if (
      !user ||
      user.email.toLowerCase() !== email.trim().toLowerCase() ||
      user.birthDate !== birthDate.trim()
    ) {
      res.status(403).json({
        error:
          lang === 'ar'
            ? 'البيانات المدخلة لا تطابق أي حساب مسجل.'
            : 'Entered details do not match any registered account.',
      });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const { currentPassword, newPassword, confirmPassword, language } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid input.' });
      return;
    }
    if (newPassword.length < 8 || newPassword !== confirmPassword) {
      res.status(400).json({
        error:
          lang === 'ar'
            ? 'كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل ومتطابقة.'
            : 'New password must be at least 8 characters and match.',
      });
      return;
    }
    const db = ensureDb();
    const user = req.sessionUid ? db.users[req.sessionUid] : undefined;
    if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
      res.status(401).json({
        error: lang === 'ar' ? 'كلمة المرور الحالية غير صحيحة.' : 'Current password is incorrect.',
      });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ ok: true });
  });

  app.delete('/api/auth/account', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const db = ensureDb();
    const user = db.users[uid];
    if (user) {
      delete db.phoneIndex[user.phone];
      delete db.emailIndex[user.email.toLowerCase()];
      delete db.users[uid];
    }
    for (const [id, t] of Object.entries(db.tasks)) {
      if ((t as { userId?: string }).userId === uid) delete db.tasks[id];
    }
    for (const [id, s] of Object.entries(db.studySessions)) {
      if ((s as { userId?: string }).userId === uid) delete db.studySessions[id];
    }
    for (const [id, a] of Object.entries(db.achievements)) {
      if ((a as { userId?: string }).userId === uid) delete db.achievements[id];
    }
    saveDb(db);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // --- Phone User Workspace CRUD Routes ---
  app.patch('/api/workspace/profile', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const db = ensureDb();
    const user = db.users[uid];
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const patch = req.body || {};
    if (typeof patch.name === 'string' && patch.name.trim().length > 0 && patch.name.trim().length <= 100) {
      user.name = patch.name.trim();
    }
    if (typeof patch.grade === 'string' && patch.grade.trim().length <= 80) {
      user.grade = patch.grade.trim();
    }
    if (typeof patch.birthDate === 'string' && patch.birthDate.length <= 20) {
      user.birthDate = patch.birthDate;
    }
    if (patch.language === 'ar' || patch.language === 'en') {
      user.language = patch.language;
    }
    if (patch.theme === 'dark' || patch.theme === 'light') {
      user.theme = patch.theme;
    }
    if (typeof patch.daysOffCount === 'number' && patch.daysOffCount >= 0 && patch.daysOffCount <= 2) {
      user.daysOffCount = patch.daysOffCount;
    }
    if (Array.isArray(patch.daysOff) && patch.daysOff.length <= 2) {
      const validDays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      user.daysOff = patch.daysOff.filter((d: unknown) => typeof d === 'string' && validDays.includes(d));
    }
    if (typeof patch.dailyReminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(patch.dailyReminderTime)) {
      user.dailyReminderTime = patch.dailyReminderTime;
    }
    if (typeof patch.notificationsEnabled === 'boolean') {
      user.notificationsEnabled = patch.notificationsEnabled;
    }
    if (typeof patch.onboardingCompleted === 'boolean') {
      user.onboardingCompleted = patch.onboardingCompleted;
    }
    if (typeof patch.xp === 'number' && patch.xp >= user.xp && patch.xp <= user.xp + 1000) {
      user.xp = patch.xp;
    }
    if ('linkedBookIds' in patch) {
      user.linkedBookIds = sanitizeBookIds(patch.linkedBookIds);
    }
    if (typeof patch.photoURL === 'string' && patch.photoURL.length <= 450000) {
      (user as Record<string, unknown>).photoURL = patch.photoURL;
    }
    if (typeof patch.photoRemoved === 'boolean') {
      (user as Record<string, unknown>).photoRemoved = patch.photoRemoved;
    }
    if (
      typeof patch.xpSpent === 'number' &&
      patch.xpSpent >= ((user as Record<string, unknown>).xpSpent as number || 0) &&
      patch.xpSpent <= user.xp
    ) {
      (user as Record<string, unknown>).xpSpent = patch.xpSpent;
    }
    if (typeof patch.streakFreezes === 'number' && patch.streakFreezes >= 0 && patch.streakFreezes <= 20) {
      (user as Record<string, unknown>).streakFreezes = patch.streakFreezes;
    }
    if (typeof patch.doubleXpUntil === 'number' && patch.doubleXpUntil >= 0) {
      (user as Record<string, unknown>).doubleXpUntil = patch.doubleXpUntil;
    }
    if (Array.isArray(patch.unlockedItems)) {
      (user as Record<string, unknown>).unlockedItems = patch.unlockedItems
        .filter((id: unknown): id is string => typeof id === 'string' && id.length <= 64)
        .slice(0, 80);
    }
    if (Array.isArray(patch.giftsOwned)) {
      (user as Record<string, unknown>).giftsOwned = patch.giftsOwned
        .filter((id: unknown): id is string => typeof id === 'string' && id.length <= 64)
        .slice(0, 40);
    }
    if (patch.avatarConfig && typeof patch.avatarConfig === 'object' && !Array.isArray(patch.avatarConfig)) {
      const ac = patch.avatarConfig as Record<string, unknown>;
      (user as Record<string, unknown>).avatarConfig = {
        skinColor: String(ac.skinColor || '#F3C6A5').slice(0, 24),
        hairStyle: String(ac.hairStyle || 'spiky').slice(0, 32),
        hairColor: String(ac.hairColor || '#1E293B').slice(0, 24),
        outfit: String(ac.outfit || 'hoodie').slice(0, 32),
        outfitColor: String(ac.outfitColor || '#49C5FF').slice(0, 24),
        accessory: String(ac.accessory || 'none').slice(0, 32),
        bgColor: String(ac.bgColor || '#0E2544').slice(0, 24),
        expression: String(ac.expression || 'happy').slice(0, 24),
      };
    }
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ user: sanitizePublicUser(user) });
  });

  app.get('/api/workspace/data', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const db = ensureDb();
    const tasks = Object.values(db.tasks).filter((t) => (t as { userId?: string }).userId === uid);
    const studySessions = Object.values(db.studySessions).filter(
      (s) => (s as { userId?: string }).userId === uid
    );
    const achievements = Object.values(db.achievements).filter(
      (a) => (a as { userId?: string }).userId === uid
    );
    res.json({ tasks, studySessions, achievements });
  });

  app.post('/api/workspace/tasks', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const task = req.body || {};
    if (
      !isValidTaskId(task.taskId) ||
      typeof task.subject !== 'string' ||
      !task.subject.trim() ||
      typeof task.title !== 'string' ||
      !task.title.trim()
    ) {
      res.status(400).json({ error: 'Invalid task payload.' });
      return;
    }
    const db = ensureDb();
    const nowIso = new Date().toISOString();
    const record = {
      ...task,
      userId: uid,
      subject: task.subject.trim().slice(0, 80),
      lesson: typeof task.lesson === 'string' ? task.lesson.trim().slice(0, 120) : '',
      title: task.title.trim().slice(0, 160),
      goal: typeof task.goal === 'string' ? task.goal.trim().slice(0, 500) : '',
      beforePhoto: typeof task.beforePhoto === 'string' ? task.beforePhoto.slice(0, 450000) : '',
      afterPhoto: typeof task.afterPhoto === 'string' ? task.afterPhoto.slice(0, 450000) : '',
      aiVerificationStatus:
        task.aiVerificationStatus === 'verified' || task.aiVerificationStatus === 'needs_work'
          ? task.aiVerificationStatus
          : 'none',
      aiVerificationFeedback:
        typeof task.aiVerificationFeedback === 'string'
          ? task.aiVerificationFeedback.slice(0, 2000)
          : '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.tasks[task.taskId] = record;
    saveDb(db);
    res.status(201).json({ task: record });
  });

  app.patch('/api/workspace/tasks/:taskId', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const { taskId } = req.params;
    if (!isValidTaskId(taskId)) {
      res.status(400).json({ error: 'Invalid taskId.' });
      return;
    }
    const db = ensureDb();
    const existing = db.tasks[taskId] as Record<string, unknown> | undefined;
    if (!existing || existing.userId !== uid) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    const patch = req.body || {};
    const allowedFields = [
      'subject',
      'lesson',
      'title',
      'goal',
      'dueDate',
      'dueTime',
      'priority',
      'status',
      'beforePhoto',
      'afterPhoto',
      'reminderStatus',
      'reminderTime',
      'reminderStartedAt',
      'reminderNotifiedAt',
      'snoozeCount',
      'completedAt',
      'aiVerificationStatus',
      'aiVerificationFeedback',
    ];
    const updated: Record<string, unknown> = { ...existing };
    for (const key of allowedFields) {
      if (key in patch && patch[key] !== undefined) {
        updated[key] = patch[key];
      }
    }
    updated.updatedAt = new Date().toISOString();
    db.tasks[taskId] = updated;
    saveDb(db);
    res.json({ task: updated });
  });

  app.delete('/api/workspace/tasks/:taskId', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const { taskId } = req.params;
    const db = ensureDb();
    const existing = db.tasks[taskId] as { userId?: string } | undefined;
    if (!existing || existing.userId !== uid) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    delete db.tasks[taskId];
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/workspace/sessions', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const session = req.body || {};
    if (!isValidTaskId(session.sessionId) || typeof session.duration !== 'number') {
      res.status(400).json({ error: 'Invalid session payload.' });
      return;
    }
    const db = ensureDb();
    const record = {
      ...session,
      userId: uid,
      duration: Math.max(1, Math.min(180, Math.round(session.duration))),
      createdAt: new Date().toISOString(),
    };
    db.studySessions[session.sessionId] = record;
    saveDb(db);
    res.status(201).json({ session: record });
  });

  app.post('/api/workspace/achievements', requirePhoneAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.sessionUid!;
    const ach = req.body || {};
    if (!isValidTaskId(ach.achievementId) || typeof ach.type !== 'string') {
      res.status(400).json({ error: 'Invalid achievement payload.' });
      return;
    }
    const db = ensureDb();
    const duplicate = Object.values(db.achievements).find(
      (a) => (a as { userId?: string; type?: string }).userId === uid && (a as { type?: string }).type === ach.type
    );
    if (duplicate) {
      res.json({ achievement: duplicate });
      return;
    }
    const xpEarned = typeof ach.xpEarned === 'number' ? Math.max(1, Math.min(1000, ach.xpEarned)) : 50;
    const record = {
      achievementId: ach.achievementId,
      userId: uid,
      type: ach.type,
      xpEarned,
      earnedAt: new Date().toISOString(),
    };
    db.achievements[ach.achievementId] = record;
    if (db.users[uid]) {
      db.users[uid].xp = Math.min(1000000, (db.users[uid].xp || 0) + xpEarned);
      db.users[uid].updatedAt = new Date().toISOString();
    }
    saveDb(db);
    res.status(201).json({ achievement: record, xp: db.users[uid]?.xp ?? 0 });
  });

  // --- Server-Side Gemini AI Study Assistant Routes ---
  app.post('/api/ai/study-plan', async (req, res) => {
    const ai = getGeminiClient();
    const { tasks = [], daysOff = [], dailyReminderTime = '16:00', language = 'ar', grade = '' } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';

    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ar'
            ? 'خدمة الذكاء الاصطناعي غير مفعّلة بعد. يرجى إضافة مفتاح GEMINI_API_KEY في إعدادات الأسرار (Settings > Secrets).'
            : 'Gemini AI is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const compactTasks = Array.isArray(tasks)
        ? tasks.slice(0, 40).map((t: Record<string, unknown>) => ({
            subject: t.subject,
            lesson: t.lesson,
            title: t.title,
            goal: t.goal,
            dueDate: t.dueDate,
            dueTime: t.dueTime,
            priority: t.priority,
            status: t.status,
          }))
        : [];

      const systemInstruction =
        lang === 'ar'
          ? 'أنت مساعد تعليمي ذكي داخل منصة ZAKER. قم بإنشاء خطة مذاكرة عملية واضحة باللغة العربية تناسب الطالب حسب مهامه ومواعيده وأولوياته وأيام الإجازة.'
          : 'You are ZAKER AI, a smart student study coach. Create a practical, prioritized study plan in English tailored to the student tasks, deadlines, priorities, and days off.';

      const prompt = JSON.stringify({
        today: new Date().toISOString().slice(0, 10),
        grade,
        daysOff,
        dailyReminderTime,
        tasks: compactTasks,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          lang === 'ar'
            ? `رتب هذه المهام وأنشئ خطة مذاكرة ذكية مع تقسيم أوقات المذاكرة والراحة ومراجعة المهام المتأخرة:\n${prompt}`
            : `Prioritize these tasks and build a smart study plan with study/break intervals and overdue task review:\n${prompt}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              scheduleBlocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    order: { type: Type.INTEGER },
                    subject: { type: Type.STRING },
                    taskTitle: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    studyMinutes: { type: Type.INTEGER },
                    breakMinutes: { type: Type.INTEGER },
                    recommendedTime: { type: Type.STRING },
                    tip: { type: Type.STRING },
                  },
                },
              },
              overdueReview: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              breakAdvice: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ plan: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error:
          lang === 'ar'
            ? `تعذر الاتصال بخدمة الذكاء الاصطناعي: ${message}`
            : `Failed to generate AI study plan: ${message}`,
      });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    const { messages = [], language = 'ar', grade = '' } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';

    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ar'
            ? 'خدمة الذكاء الاصطناعي غير مفعّلة بعد. يرجى إضافة مفتاح GEMINI_API_KEY في إعدادات الأسرار (Settings > Secrets).'
            : 'Gemini AI is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    try {
      const historyText = messages
        .slice(-12)
        .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'Student' : 'ZAKER AI'}: ${String(m.text || '').slice(0, 4000)}`)
        .join('\n\n');

      const systemInstruction =
        lang === 'ar'
          ? `أنت معلم ذكي ومساعد مذاكرة مجاني (Gemini AI) في منصة ZAKER. الصف الدراسي للطالب: ${grade || 'غير محدد'}. يمكنك مساعدته في كتب ومناهج مدرستنا بلس ووزارة التربية والتعليم المصرية، شرح الدروس ببساطة، تلخيص الكتب بنقاط منظمة، وعمل اختبارات مراجعة والإجابة عن الأسئلة الدراسية بدقة وتشجيع.`
          : `You are ZAKER's Free Gemini AI study tutor. Student grade: ${grade || 'Unspecified'}. Help with Madrasetna Plus & official Egyptian curriculum textbooks, explain lessons clearly, summarize books into structured study guides, quiz the student, and answer academic questions accurately.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: historyText,
        config: {
          systemInstruction,
        },
      });

      res.json({ reply: response.text || '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error: lang === 'ar' ? `خطأ من خدمة الذكاء الاصطناعي: ${message}` : `AI Tutor error: ${message}`,
      });
    }
  });

  app.post('/api/ai/analyze-image', async (req, res) => {
    const ai = getGeminiClient();
    const { imageDataUrl, prompt = '', language = 'ar' } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';

    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ar'
            ? 'خدمة تحليل الصور غير متاحة لأن مفتاح GEMINI_API_KEY غير مضبوط في الإعدادات.'
            : 'Image analysis is unavailable because GEMINI_API_KEY is not configured in Secrets.',
      });
      return;
    }

    if (typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }

    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl);
    if (!match) {
      res.status(400).json({
        error: lang === 'ar' ? 'صيغة الصورة غير مدعومة (استخدم JPEG أو PNG أو WebP).' : 'Unsupported image format.',
      });
      return;
    }

    const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const base64Data = match[2];

    try {
      const userPrompt =
        typeof prompt === 'string' && prompt.trim()
          ? prompt.trim()
          : lang === 'ar'
            ? 'اقرأ هذه الورقة أو السؤال الدراسي بعناية، واشرح خطوات الحل والفهم بوضوح للطالب.'
            : 'Read this homework paper or study question carefully and explain the concepts and step-by-step solution clearly.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: userPrompt },
          ],
        },
        config: {
          systemInstruction:
            lang === 'ar'
              ? 'أنت مساعد تعليمي ذكي تحلل صور الأسئلة والأوراق الدراسية وتشرحها خطوة بخطوة باللغة العربية الواضحة.'
              : 'You are an expert study assistant analyzing homework papers and questions step-by-step.',
        },
      });

      res.json({ analysis: response.text || '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error: lang === 'ar' ? `تعذر تحليل الصورة: ${message}` : `Failed to analyze image: ${message}`,
      });
    }
  });

  app.post('/api/ai/analyze-file', async (req, res) => {
    const ai = getGeminiClient();
    const {
      fileName = 'document',
      fileDataUrl = '',
      textContent = '',
      prompt = '',
      language = 'ar',
      grade = '',
    } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';

    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ar'
            ? 'خدمة الذكاء الاصطناعي غير مفعّلة بعد. يرجى إضافة مفتاح GEMINI_API_KEY في الإعدادات.'
            : 'Gemini AI is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (typeof fileDataUrl === 'string' && fileDataUrl.startsWith('data:')) {
      const match = /^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/.exec(fileDataUrl);
      if (!match) {
        res.status(400).json({ error: lang === 'ar' ? 'تعذر قراءة الملف المرفوع.' : 'Invalid file data.' });
        return;
      }
      const rawMime = match[1].toLowerCase();
      const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
      if (
        mimeType !== 'application/pdf' &&
        !mimeType.startsWith('image/')
      ) {
        res.status(400).json({
          error:
            lang === 'ar'
              ? 'يرجى رفع ملف PDF أو نص (TXT/MD) أو صورة.'
              : 'Please upload a PDF, text file (TXT/MD), or image.',
        });
        return;
      }
      parts.push({ inlineData: { mimeType, data: match[2] } });
    }

    const trimmedText = typeof textContent === 'string' ? textContent.slice(0, 60000).trim() : '';
    const userInstruction =
      typeof prompt === 'string' && prompt.trim()
        ? prompt.trim().slice(0, 2000)
        : lang === 'ar'
          ? 'لخّص هذا الملف التعليمي في نقاط واضحة ومنظمة، واستخرج أهم المفاهيم والأسئلة المتوقعة لمساعدة الطالب.'
          : 'Summarize this study document into clear key points, core concepts, and practice questions for the student.';

    const combinedText = trimmedText
      ? `${userInstruction}\n\n[File: ${String(fileName).slice(0, 120)}]\n${trimmedText}`
      : `${userInstruction}\n[File: ${String(fileName).slice(0, 120)}]`;
    parts.push({ text: combinedText });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            lang === 'ar'
              ? `أنت معلم ذكي داخل منصة ZAKER. الصف الدراسي: ${grade || 'عام'}. لخص الملفات الدراسية واشرحها وساعد الطالب في فهم واجباته بأسلوب مبسط ومرتب.`
              : `You are ZAKER AI tutor. Student grade: ${grade || 'General'}. Summarize study files cleanly and help the student understand homework step-by-step.`,
        },
      });
      res.json({ reply: response.text || '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error: lang === 'ar' ? `تعذر تحليل الملف: ${message}` : `Failed to analyze file: ${message}`,
      });
    }
  });

  app.post('/api/ai/verify-homework', async (req, res) => {
    const ai = getGeminiClient();
    const {
      beforePhoto = '',
      afterPhoto = '',
      subject = '',
      title = '',
      goal = '',
      language = 'ar',
    } = req.body || {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';

    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ar'
            ? 'خدمة التحقق بالذكاء الاصطناعي غير متاحة لأن GEMINI_API_KEY غير مضبوط.'
            : 'AI homework verification is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const imgRegex = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
    const mBefore = typeof beforePhoto === 'string' ? imgRegex.exec(beforePhoto) : null;
    const mAfter = typeof afterPhoto === 'string' ? imgRegex.exec(afterPhoto) : null;

    if (!mBefore || !mAfter) {
      res.status(400).json({
        error:
          lang === 'ar'
            ? 'يلزم وجود صورة الورقة قبل الحل وصورة الورقة بعد الحل للتحقق بالذكاء الاصطناعي.'
            : 'Both before-solving and after-solving photos are required for AI verification.',
      });
      return;
    }

    const beforeMime = mBefore[1] === 'image/jpg' ? 'image/jpeg' : mBefore[1];
    const afterMime = mAfter[1] === 'image/jpg' ? 'image/jpeg' : mAfter[1];

    try {
      const promptText =
        lang === 'ar'
          ? `قارن بين الصورتين التاليتين لواجب مادة (${subject || 'دراسية'}) بعنوان "${title || 'واجب'}" (الهدف: ${goal || 'حل الورقة'}).\nالصورة الأولى هي الورقة قبل الحل، والصورة الثانية هي الورقة بعد 30 دقيقة من الحل.\nتحقق بدقة هل قام الطالب فعلاً بحل الواجب المكتوب في الورقة أم لا يزال غير محلول أو ناقصاً أو عبارة عن ورقة مختلفة/فارغة. أعطِ نسبة إكمال من 0 إلى 100 وتغذية راجعة تشجيعية ونصائح واضحة باللغة العربية.`
          : `Compare these two homework images for subject (${subject || 'Study'}), task "${title || 'Homework'}" (Goal: ${goal || 'Complete paper'}).\nImage 1 is BEFORE solving, Image 2 is AFTER 30 minutes.\nDetermine carefully whether the student genuinely solved the questions on the same paper or if it remains unsolved/incomplete/blank. Return completionPercent (0-100), clear encouraging feedback, and any missing items or helpful hints in English.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: beforeMime, data: mBefore[2] } },
            { inlineData: { mimeType: afterMime, data: mAfter[2] } },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            lang === 'ar'
              ? 'أنت مصحح ومعلم ذكي دقيق وعادل تتحقق من حل الواجب عبر مقارنة صورة الورقة قبل الحل وبعده.'
              : 'You are a fair and accurate AI study coach verifying whether homework was genuinely solved by comparing before and after paper photos.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              solved: { type: Type.BOOLEAN },
              completionPercent: { type: Type.INTEGER },
              feedback: { type: Type.STRING },
              missingOrHints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        verification: {
          solved: Boolean(parsed.solved),
          completionPercent: Math.max(0, Math.min(100, Number(parsed.completionPercent) || 0)),
          feedback: String(parsed.feedback || ''),
          missingOrHints: Array.isArray(parsed.missingOrHints)
            ? parsed.missingOrHints.map((x: unknown) => String(x)).slice(0, 6)
            : [],
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error:
          lang === 'ar'
            ? `تعذر التحقق من الواجب بالذكاء الاصطناعي: ${message}`
            : `Failed to verify homework with AI: ${message}`,
      });
    }
  });

  const httpServer = http.createServer(app);

  // --- Vite / Static Frontend Serving ---
  if (!IS_PROD) {
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZAKER server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ZAKER server:', err);
  process.exit(1);
});
