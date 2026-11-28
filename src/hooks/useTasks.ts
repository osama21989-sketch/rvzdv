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
import { StudyTask } from '../types';
import { generateId } from '../utils/helpers';

export type NewTaskInput = {
  subject: string;
  lesson: string;
  title: string;
  goal: string;
  dueDate: string;
  dueTime: string;
  priority: StudyTask['priority'];
  status: StudyTask['status'];
};

export function useTasks(userId: string | null | undefined) {
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setTasks([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    const tasksQuery = query(collection(db, 'tasks'), where('userId', '==', userId));

    const unsubscribe = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const list: StudyTask[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as StudyTask);
        });
        setTasks(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Failed to sync tasks');
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'tasks');
      }
    );

    return () => unsubscribe();
  }, [userId]);

  const addTask = useCallback(
    async (input: NewTaskInput): Promise<StudyTask> => {
      if (!userId) {
        throw new Error('User must be authenticated to add a task.');
      }
      const taskId = generateId('tsk');
      const taskRecord: StudyTask = {
        taskId,
        userId,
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

      try {
        await setDoc(doc(db, 'tasks', taskId), {
          ...taskRecord,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return taskRecord;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `tasks/${taskId}`);
      }
    },
    [userId]
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<StudyTask>): Promise<void> => {
      if (!userId) {
        throw new Error('User must be authenticated to update a task.');
      }
      const taskRef = doc(db, 'tasks', taskId);
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const [key, val] of Object.entries(patch)) {
        if (val !== undefined && key !== 'taskId' && key !== 'userId' && key !== 'createdAt') {
          cleanPatch[key] = val;
        }
      }
      try {
        await updateDoc(taskRef, cleanPatch);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `tasks/${taskId}`);
      }
    },
    [userId]
  );

  const deleteTask = useCallback(
    async (taskId: string): Promise<void> => {
      if (!userId) {
        throw new Error('User must be authenticated to delete a task.');
      }
      try {
        await deleteDoc(doc(db, 'tasks', taskId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `tasks/${taskId}`);
      }
    },
    [userId]
  );

  return {
    tasks,
    loading,
    error,
    addTask,
    updateTask,
    deleteTask,
  };
}
