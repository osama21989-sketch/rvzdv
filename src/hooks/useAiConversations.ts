import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { AiConversationMessage, AiConversationThread } from '../types';
import { generateId } from '../utils/helpers';

const LOCAL_THREADS_KEY_PREFIX = 'zaker_ai_threads_';
const LOCAL_MSGS_KEY_PREFIX = 'zaker_ai_msgs_';

export function useAiConversations(
  userId: string | null | undefined,
  useFirestore: boolean
) {
  const [threads, setThreads] = useState<AiConversationThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<AiConversationMessage[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Load recent conversation threads (Firestore for Firebase users, localStorage fallback for phone users)
  useEffect(() => {
    if (!userId) {
      setThreads([]);
      setActiveThreadId(null);
      setActiveMessages([]);
      setLoadingThreads(false);
      return;
    }

    if (!useFirestore) {
      try {
        const raw = localStorage.getItem(`${LOCAL_THREADS_KEY_PREFIX}${userId}`);
        const parsed = raw ? (JSON.parse(raw) as AiConversationThread[]) : [];
        parsed.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
        setThreads(parsed.slice(0, 30));
      } catch {
        setThreads([]);
      }
      setLoadingThreads(false);
      return;
    }

    setLoadingThreads(true);
    const threadsQuery = query(
      collection(db, 'aiConversations'),
      where('userId', '==', userId)
    );

    const unsubscribe = onSnapshot(
      threadsQuery,
      (snapshot) => {
        const list: AiConversationThread[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as AiConversationThread);
        });
        list.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
        setThreads(list.slice(0, 30));
        setLoadingThreads(false);
      },
      (err) => {
        setLoadingThreads(false);
        handleFirestoreError(err, OperationType.LIST, 'aiConversations');
      }
    );

    return () => unsubscribe();
  }, [userId, useFirestore]);

  // Load ordered messages for selected conversation thread
  useEffect(() => {
    if (!userId || !activeThreadId) {
      setActiveMessages([]);
      setLoadingMessages(false);
      return;
    }

    if (!useFirestore) {
      try {
        const raw = localStorage.getItem(`${LOCAL_MSGS_KEY_PREFIX}${activeThreadId}`);
        const parsed = raw ? (JSON.parse(raw) as AiConversationMessage[]) : [];
        parsed.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
        setActiveMessages(parsed);
      } catch {
        setActiveMessages([]);
      }
      setLoadingMessages(false);
      return;
    }

    setLoadingMessages(true);
    const msgsQuery = query(
      collection(db, 'aiConversations', activeThreadId, 'messages'),
      where('userId', '==', userId)
    );

    const unsubscribe = onSnapshot(
      msgsQuery,
      (snapshot) => {
        const list: AiConversationMessage[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as AiConversationMessage);
        });
        list.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
        setActiveMessages(list);
        setLoadingMessages(false);
      },
      (err) => {
        setLoadingMessages(false);
        handleFirestoreError(
          err,
          OperationType.LIST,
          `aiConversations/${activeThreadId}/messages`
        );
      }
    );

    return () => unsubscribe();
  }, [userId, activeThreadId, useFirestore]);

  const startNewThread = useCallback(() => {
    setActiveThreadId(null);
    setActiveMessages([]);
  }, []);

  const selectThread = useCallback((conversationId: string) => {
    setActiveThreadId(conversationId);
  }, []);

  const saveConversationExchange = useCallback(
    async (input: {
      conversationId?: string | null;
      subject?: string;
      userText: string;
      modelText: string;
      attachmentName?: string;
      currentCount: number;
    }): Promise<string> => {
      if (!userId) return '';

      const nowMs = Date.now();
      const targetConvId = input.conversationId || generateId('conv');
      const userMsgId = generateId('msg');
      const modelMsgId = generateId('msg');

      const cleanTitle = input.userText.trim().slice(0, 140) || 'Study Session';
      const cleanSubject = (input.subject || '').trim().slice(0, 80);
      const preview = input.modelText.trim().slice(0, 220) || cleanTitle.slice(0, 220);
      const nextCount = Math.min(500, input.currentCount + 2);

      const userMsgRecord: AiConversationMessage = {
        messageId: userMsgId,
        conversationId: targetConvId,
        userId,
        role: 'user',
        text: input.userText.trim().slice(0, 15800) || 'File query',
        attachmentName: (input.attachmentName || '').slice(0, 160),
        orderIndex: input.currentCount,
      };

      const modelMsgRecord: AiConversationMessage = {
        messageId: modelMsgId,
        conversationId: targetConvId,
        userId,
        role: 'model',
        text: input.modelText.trim().slice(0, 15800) || '...',
        attachmentName: '',
        orderIndex: input.currentCount + 1,
      };

      if (!useFirestore) {
        try {
          const existingRaw = localStorage.getItem(`${LOCAL_THREADS_KEY_PREFIX}${userId}`);
          const existingThreads: AiConversationThread[] = existingRaw
            ? JSON.parse(existingRaw)
            : [];
          const idx = existingThreads.findIndex((t) => t.conversationId === targetConvId);
          const updatedThread: AiConversationThread =
            idx >= 0
              ? {
                  ...existingThreads[idx],
                  lastMessagePreview: preview,
                  messageCount: nextCount,
                  lastMessageAt: nowMs,
                }
              : {
                  conversationId: targetConvId,
                  userId,
                  title: cleanTitle,
                  subject: cleanSubject,
                  lastMessagePreview: preview,
                  messageCount: nextCount,
                  lastMessageAt: nowMs,
                };
          const nextThreads =
            idx >= 0
              ? existingThreads.map((t) =>
                  t.conversationId === targetConvId ? updatedThread : t
                )
              : [updatedThread, ...existingThreads];
          nextThreads.sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
          localStorage.setItem(
            `${LOCAL_THREADS_KEY_PREFIX}${userId}`,
            JSON.stringify(nextThreads.slice(0, 30))
          );

          const msgsRaw = localStorage.getItem(`${LOCAL_MSGS_KEY_PREFIX}${targetConvId}`);
          const existingMsgs: AiConversationMessage[] = msgsRaw ? JSON.parse(msgsRaw) : [];
          const nextMsgs = [...existingMsgs, userMsgRecord, modelMsgRecord];
          localStorage.setItem(`${LOCAL_MSGS_KEY_PREFIX}${targetConvId}`, JSON.stringify(nextMsgs));
          setThreads(nextThreads.slice(0, 30));
          setActiveThreadId(targetConvId);
          setActiveMessages(nextMsgs);
        } catch {
          // Ignore local storage quota errors
        }
        return targetConvId;
      }

      const convRef = doc(db, 'aiConversations', targetConvId);
      try {
        if (!input.conversationId) {
          await setDoc(convRef, {
            conversationId: targetConvId,
            userId,
            title: cleanTitle,
            subject: cleanSubject,
            lastMessagePreview: preview,
            messageCount: nextCount,
            lastMessageAt: nowMs,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(convRef, {
            lastMessagePreview: preview,
            messageCount: nextCount,
            lastMessageAt: nowMs,
            updatedAt: serverTimestamp(),
          });
        }

        await setDoc(doc(db, 'aiConversations', targetConvId, 'messages', userMsgId), {
          ...userMsgRecord,
          createdAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'aiConversations', targetConvId, 'messages', modelMsgId), {
          ...modelMsgRecord,
          createdAt: serverTimestamp(),
        });

        setActiveThreadId(targetConvId);
        return targetConvId;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `aiConversations/${targetConvId}`);
      }
    },
    [userId, useFirestore]
  );

  const deleteThread = useCallback(
    async (conversationId: string) => {
      if (!userId) return;
      if (activeThreadId === conversationId) {
        setActiveThreadId(null);
        setActiveMessages([]);
      }

      if (!useFirestore) {
        try {
          const existingRaw = localStorage.getItem(`${LOCAL_THREADS_KEY_PREFIX}${userId}`);
          const existingThreads: AiConversationThread[] = existingRaw
            ? JSON.parse(existingRaw)
            : [];
          const nextThreads = existingThreads.filter(
            (t) => t.conversationId !== conversationId
          );
          localStorage.setItem(`${LOCAL_THREADS_KEY_PREFIX}${userId}`, JSON.stringify(nextThreads));
          localStorage.removeItem(`${LOCAL_MSGS_KEY_PREFIX}${conversationId}`);
          setThreads(nextThreads);
        } catch {
          // ignore
        }
        return;
      }

      try {
        await deleteDoc(doc(db, 'aiConversations', conversationId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `aiConversations/${conversationId}`);
      }
    },
    [userId, useFirestore, activeThreadId]
  );

  return {
    threads,
    activeThreadId,
    activeMessages,
    loadingThreads,
    loadingMessages,
    selectThread,
    startNewThread,
    saveConversationExchange,
    deleteThread,
  };
}
