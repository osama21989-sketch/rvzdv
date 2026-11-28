import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { FirestoreBook } from '../types';
import { getAllFirestoreBooks, getLocalBooksForGrade } from '../data/madrasetnaBooks';

let seedingPromise: Promise<void> | null = null;

/**
 * Ensures the official Madrasetna Plus study books are present in the Firestore `Books` collection
 * whenever a verified user session is active. Idempotent across batches.
 */
export async function ensureBooksSeededInFirestore(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    try {
      const booksCol = collection(db, 'Books');
      const existingSnap = await getDocs(
        query(booksCol, where('isCatalogBook', '==', true))
      );
      const existingIds = new Set<string>();
      existingSnap.forEach((d) => existingIds.add(d.id));

      const catalog = getAllFirestoreBooks();
      const missing = catalog.filter((b) => !existingIds.has(b.bookId));
      if (missing.length === 0) return;

      // Firestore batch write limit is 500; chunk cleanly in batches of 40
      for (let i = 0; i < missing.length; i += 40) {
        const chunk = missing.slice(i, i + 40);
        const batch = writeBatch(db);
        for (const book of chunk) {
          batch.set(doc(db, 'Books', book.bookId), {
            ...book,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'Books');
    } finally {
      seedingPromise = null;
    }
  })();

  return seedingPromise;
}

/**
 * Custom React hook to fetch and subscribe to study books categorized by academic grade
 * from the Firestore `Books` collection, falling back cleanly to the Madrasetna Plus catalog
 * while offline or before initial seeding.
 */
export function useBooks(gradeId?: string | null) {
  const [books, setBooks] = useState<FirestoreBook[]>(() => getLocalBooksForGrade(gradeId));
  const [loading, setLoading] = useState<boolean>(true);
  const [fromFirestore, setFromFirestore] = useState<boolean>(false);

  useEffect(() => {
    setLoading(true);
    const localFallback = getLocalBooksForGrade(gradeId);
    setBooks(localFallback);

    // Seed Firestore Books collection when a verified user is signed in
    ensureBooksSeededInFirestore().catch(() => undefined);

    const booksCol = collection(db, 'Books');
    const q =
      gradeId && gradeId !== 'all'
        ? query(booksCol, where('isCatalogBook', '==', true), where('gradeId', '==', gradeId))
        : query(booksCol, where('isCatalogBook', '==', true));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          setBooks(localFallback);
          setFromFirestore(false);
        } else {
          const list: FirestoreBook[] = [];
          snapshot.forEach((docSnap) => {
            list.push(docSnap.data() as FirestoreBook);
          });
          setBooks(list);
          setFromFirestore(true);
        }
        setLoading(false);
      },
      (err) => {
        // Keep local catalog available if network/permissions fail before verification
        setBooks(localFallback);
        setFromFirestore(false);
        setLoading(false);
        if (auth.currentUser) {
          handleFirestoreError(err, OperationType.LIST, 'Books');
        }
      }
    );

    return () => unsubscribe();
  }, [gradeId]);

  return {
    books,
    loading,
    fromFirestore,
  };
}
