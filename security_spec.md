# ZAKER Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation (PII Protection)**: A user can only read, list, create, update, or delete their own `/users/{userId}` document (`userId == request.auth.uid`) and only when email-verified. No user may read or enumerate another user's phone, email, or birthDate.
2. **Task Ownership & Field Integrity**: Every `/tasks/{taskId}` document must have `taskId == taskId` and `userId == request.auth.uid`. `createdAt` and `userId` and `taskId` are immutable after creation.
3. **Study Session Integrity**: Every `/studySessions/{sessionId}` document must have `sessionId == sessionId`, `userId == request.auth.uid`, valid duration (`1..180`), and `createdAt == request.time`.
4. **Achievement Integrity**: Every `/achievements/{achievementId}` document must have `achievementId == achievementId`, `userId == request.auth.uid`, valid enum `type`, bounded `xpEarned` (`1..1000`), and `earnedAt == request.time`.
5. **No Shadow Fields / No Value Poisoning**: All creates enforce exact `keys().hasAll(...)` and `keys().hasOnly(...)`; all updates enforce `affectedKeys().hasOnly(...)` inside explicit action branches wrapped by `isValid[Entity](incoming())`.
6. **Books Catalog Integrity**: `/Books/{bookId}` holds non-PII Madrasetna Plus study books (`isCatalogBook == true`). Only verified users can create missing catalog entries under strict schema bounds; updates and deletes are denied. `UserProfile.linkedBookIds` is bounded to `<= 30` string IDs.
7. **AI Conversation Thread & Message Isolation**: Every `/aiConversations/{conversationId}` document must have `conversationId == conversationId`, `userId == request.auth.uid`, bounded `title` (`1..160`), and server timestamps. Every `/aiConversations/{conversationId}/messages/{messageId}` subcollection document must match the parent `conversationId`, enforce `userId == request.auth.uid`, pass the Master Gate check on the parent thread (`get(...).data.userId == request.auth.uid`) on single-doc create/get/delete, enforce `resource.data.userId == request.auth.uid` on `list` without `get()`, and cap `text` at `16000` characters.
8. **XP Shop & Avatar Integrity**: `xpSpent` on `/users/{userId}` can only increase (`incoming().xpSpent >= existing().xpSpent`) and can never exceed total earned `xp` (`incoming().xpSpent <= incoming().xp`). `streakFreezes` (`0..20`), `unlockedItems` (`<= 80`), `giftsOwned` (`<= 40`), and `avatarConfig` fields are strictly bounded.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read on `/users/{uid}`**: `request.auth == null` -> DENIED.
2. **Cross-user PII read on `/users/otherUid`**: `request.auth.uid != otherUid` -> DENIED.
3. **Unverified email write**: `request.auth.token.email_verified == false` -> DENIED.
4. **Shadow field on user create**: `{ ..., isAdmin: true }` -> DENIED (`hasOnly` check).
5. **Client-spoofed `createdAt` on user create**: `{ ..., createdAt: Timestamp.fromDate(...) }` -> DENIED (`createdAt == request.time`).
6. **Immutable `userId` hijack on task update**: updating `userId` to another UID -> DENIED.
7. **ID poisoning on task create**: creating `/tasks/bad$id` with non-matching regex -> DENIED (`isValidId`).
8. **Oversized string DoS on task title**: 500-char `title` -> DENIED (`title.size() <= 160`).
9. **Unrestricted `list` query scraping `/tasks`**: `getDocs(collection(db, 'tasks'))` without `where('userId', '==', uid)` -> DENIED (`resource.data.userId == request.auth.uid`).
10. **Invalid Pomodoro duration**: `duration: 99999` on `/studySessions/{id}` -> DENIED (`duration >= 1 && duration <= 180`).
11. **Invalid achievement type / XP inflation**: `type: 'hacked_xp', xpEarned: 999999` -> DENIED.
12. **Array overflow on `daysOff` or `linkedBookIds`**: `daysOff.size() > 2` or `linkedBookIds.size() > 30` -> DENIED.
13. **Cross-user AI thread message injection**: creating `/aiConversations/otherConv/messages/m1` -> DENIED (Master Gate `get()` verifies parent `userId == request.auth.uid`).
14. **XP overspend exploit**: setting `xpSpent > xp` or decrementing `xpSpent` to refund infinitely -> DENIED.
