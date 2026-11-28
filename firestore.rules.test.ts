/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Run against Firebase Emulator Suite when testing locally with @firebase/rules-unit-testing.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated read on /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user PII read on /users/otherUid', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email write', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field isAdmin on user create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Client-spoofed createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Immutable userId hijack on task update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'ID poisoning with invalid characters', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized string DoS on task title (>160 chars)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Unrestricted list query scraping /tasks', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Invalid Pomodoro duration (>180 min)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Invalid achievement type or XP inflation', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Array overflow on daysOff (>2 elements)', expected: 'PERMISSION_DENIED' },
] as const;
