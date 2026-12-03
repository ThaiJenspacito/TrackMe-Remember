'use client';

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  sanitizeDailyLogPayload,
  sanitizeDocumentId,
  sanitizeHealthProfilePayload,
  sanitizeReflectionSummaryPayload,
  sanitizeSupplementPayload,
  sanitizeSymptomLogPayload,
  sanitizeUserAccountPayload,
} from './firebase-sync-engine';
import type { SupplementItem } from '@/types/supplement';
import type { SymptomLogEntry } from './quick-health-log-engine';
import type { HealthVitalsSnapshot } from './health-import-engine';
import type { PsychoanalysisSessionRecord } from './psychoanalysis-engine';

/**
 * Ensures the parent Master Gate document `/users/{uid}` exists before any subcollection write.
 */
export async function ensureUserMasterGate(user: User): Promise<void> {
  const uid = sanitizeDocumentId(user.uid, 'user');
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const sanitized = sanitizeUserAccountPayload({
    uid,
    displayName: user.displayName,
    photoURL: user.photoURL,
  });

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const updatePayload: Record<string, unknown> = {
        displayName: sanitized.displayName,
        updatedAt: serverTimestamp(),
      };
      if (sanitized.photoURL) {
        updatePayload.photoURL = sanitized.photoURL;
      }
      await updateDoc(userRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertSupplementToCloud(
  uid: string,
  item: SupplementItem
): Promise<void> {
  const safeUid = sanitizeDocumentId(uid, 'user');
  const sanitized = sanitizeSupplementPayload(safeUid, item);
  const path = `users/${safeUid}/supplements/${sanitized.id}`;
  const ref = doc(db, 'users', safeUid, 'supplements', sanitized.id);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const patch: Record<string, unknown> = {
        name: sanitized.name,
        brand: sanitized.brand,
        dosage: sanitized.dosage,
        form: sanitized.form,
        recommendedTime: sanitized.recommendedTime,
        slot: sanitized.slot,
        ingredients: sanitized.ingredients,
        rationale: sanitized.rationale,
        reminderEnabled: sanitized.reminderEnabled,
        updatedAt: serverTimestamp(),
      };
      if (sanitized.daysOfWeek) {
        patch.daysOfWeek = sanitized.daysOfWeek;
      }
      await updateDoc(ref, patch);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSupplementFromCloud(uid: string, supplementId: string): Promise<void> {
  const safeUid = sanitizeDocumentId(uid, 'user');
  const safeId = sanitizeDocumentId(supplementId, 'supp-item');
  const path = `users/${safeUid}/supplements/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'supplements', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertDailyLogToCloud(params: {
  uid: string;
  dateKey: string;
  takenIds: string[];
  totalCount: number;
  waterMl: number;
  waterGoalMl: number;
  weightKg?: number | null;
  fastingProtocol?: string | null;
  mood?: string | null;
  routinesCompletedIds: string[];
  sportCompletedIds: string[];
}): Promise<void> {
  const sanitized = sanitizeDailyLogPayload({
    ownerId: params.uid,
    dateKey: params.dateKey,
    takenIds: params.takenIds,
    totalCount: params.totalCount,
    waterMl: params.waterMl,
    waterGoalMl: params.waterGoalMl,
    weightKg: params.weightKg,
    fastingProtocol: params.fastingProtocol,
    mood: params.mood,
    routinesCompletedIds: params.routinesCompletedIds,
    sportCompletedIds: params.sportCompletedIds,
  });
  const path = `users/${sanitized.ownerId}/dailyLogs/${sanitized.dateKey}`;
  const ref = doc(db, 'users', sanitized.ownerId, 'dailyLogs', sanitized.dateKey);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const patch: Record<string, unknown> = {
        takenCount: sanitized.takenCount,
        totalCount: sanitized.totalCount,
        takenIds: sanitized.takenIds,
        waterMl: sanitized.waterMl,
        waterGoalMl: sanitized.waterGoalMl,
        routinesCompletedIds: sanitized.routinesCompletedIds,
        sportCompletedIds: sanitized.sportCompletedIds,
        updatedAt: serverTimestamp(),
      };
      if (sanitized.weightKg !== undefined) patch.weightKg = sanitized.weightKg;
      if (sanitized.fastingProtocol !== undefined) patch.fastingProtocol = sanitized.fastingProtocol;
      if (sanitized.mood !== undefined) patch.mood = sanitized.mood;
      await updateDoc(ref, patch);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertSymptomLogToCloud(uid: string, entry: SymptomLogEntry): Promise<void> {
  const sanitized = sanitizeSymptomLogPayload(uid, entry);
  const path = `users/${sanitized.ownerId}/symptomLogs/${sanitized.id}`;
  const ref = doc(db, 'users', sanitized.ownerId, 'symptomLogs', sanitized.id);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        intensity: sanitized.intensity,
        severityLabel: sanitized.severityLabel,
        tags: sanitized.tags,
        note: sanitized.note,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertHealthProfileToCloud(params: {
  uid: string;
  platformStyle: 'ios' | 'android';
  hapticsEnabled: boolean;
  waterGoalMl: number;
  weightGoalKg: number;
  bodyHeightCm: number;
  supplementViewMode: 'cards' | 'list';
  healthVitals: HealthVitalsSnapshot | null;
}): Promise<void> {
  const sanitized = sanitizeHealthProfilePayload({
    ownerId: params.uid,
    platformStyle: params.platformStyle,
    hapticsEnabled: params.hapticsEnabled,
    waterGoalMl: params.waterGoalMl,
    weightGoalKg: params.weightGoalKg,
    bodyHeightCm: params.bodyHeightCm,
    supplementViewMode: params.supplementViewMode,
    healthVitals: params.healthVitals,
  });
  const path = `users/${sanitized.ownerId}/healthProfile/state`;
  const ref = doc(db, 'users', sanitized.ownerId, 'healthProfile', 'state');

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const patch: Record<string, unknown> = {
        platformStyle: sanitized.platformStyle,
        hapticsEnabled: sanitized.hapticsEnabled,
        waterGoalMl: sanitized.waterGoalMl,
        weightGoalKg: sanitized.weightGoalKg,
        bodyHeightCm: sanitized.bodyHeightCm,
        supplementViewMode: sanitized.supplementViewMode,
        updatedAt: serverTimestamp(),
      };
      if (sanitized.latestSystolic !== undefined) patch.latestSystolic = sanitized.latestSystolic;
      if (sanitized.latestDiastolic !== undefined) patch.latestDiastolic = sanitized.latestDiastolic;
      if (sanitized.latestRestingBpm !== undefined) patch.latestRestingBpm = sanitized.latestRestingBpm;
      if (sanitized.latestSpo2Percent !== undefined) patch.latestSpo2Percent = sanitized.latestSpo2Percent;
      if (sanitized.latestSleepMinutes !== undefined) patch.latestSleepMinutes = sanitized.latestSleepMinutes;
      await updateDoc(ref, patch);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertReflectionSummaryToCloud(
  uid: string,
  session: PsychoanalysisSessionRecord
): Promise<void> {
  const sanitized = sanitizeReflectionSummaryPayload(uid, session);
  const path = `users/${sanitized.ownerId}/reflections/${sanitized.id}`;
  const ref = doc(db, 'users', sanitized.ownerId, 'reflections', sanitized.id);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      // Respect terminal state lock: never mutate an already closed reflection session
      if (existing.data()?.status === 'closed') return;
      if (sanitized.status === 'closed') {
        await updateDoc(ref, {
          status: 'closed',
          entryCount: sanitized.entryCount,
          pauseCount: sanitized.pauseCount,
          closingNote: sanitized.closingNote,
          motifTags: sanitized.motifTags,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          entryCount: sanitized.entryCount,
          pauseCount: sanitized.pauseCount,
          motifTags: sanitized.motifTags,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CloudSyncCallbacks {
  onSupplements: (items: SupplementItem[]) => void;
  onSymptomLogs: (entries: SymptomLogEntry[]) => void;
  onError: (err: Error) => void;
}

/**
 * Subscribes to live Firestore updates for an authenticated user.
 * Uses explicit `where('ownerId', '==', uid)` to satisfy rule-side list query enforcement.
 */
export function subscribeToUserCloudData(
  uid: string,
  callbacks: CloudSyncCallbacks
): () => void {
  const safeUid = sanitizeDocumentId(uid, 'user');
  const unsubscribers: Unsubscribe[] = [];

  const suppPath = `users/${safeUid}/supplements`;
  const suppQuery = query(
    collection(db, 'users', safeUid, 'supplements'),
    where('ownerId', '==', safeUid)
  );
  unsubscribers.push(
    onSnapshot(
      suppQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const items: SupplementItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          const rawIngredients: string[] = Array.isArray(data.ingredients)
            ? data.ingredients.map((entry: unknown) => String(entry))
            : [];
          const parsedIngredients = rawIngredients.map((entry) => {
            const [namePart, ...amountParts] = entry.split(':');
            return {
              name: namePart.trim() || entry,
              amount: amountParts.join(':').trim() || '1 Portion',
            };
          });
          const dosage = String(data.dosage ?? '1 Portion');
          const slot = (data.slot ?? 'breakfast') as SupplementItem['timeSlot'];
          const accentTone: SupplementItem['accentTone'] =
            slot === 'before_sleep' ? 'cyan' : slot === 'morning_fasted' ? 'amber' : 'emerald';

          return {
            id: String(data.id ?? d.id),
            name: String(data.name ?? 'Supplement'),
            brand: String(data.brand ?? ''),
            dosageForm: (data.form ?? 'Kapsel') as SupplementItem['dosageForm'],
            dosagePerServing: dosage,
            servingInstruction: dosage,
            ingredients: parsedIngredients,
            additives: [],
            timeSlot: slot,
            recommendedTime: String(data.recommendedTime ?? '08:00'),
            ...(Array.isArray(data.daysOfWeek) ? { daysOfWeek: data.daysOfWeek } : {}),
            whyThisTime: String(data.rationale ?? ''),
            conflictResolution: null,
            synergies: [],
            reminderEnabled: Boolean(data.reminderEnabled),
            accentTone,
            createdAt:
              typeof data.createdAt?.toDate === 'function'
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
          };
        });
        callbacks.onSupplements(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, suppPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const symPath = `users/${safeUid}/symptomLogs`;
  const symQuery = query(
    collection(db, 'users', safeUid, 'symptomLogs'),
    where('ownerId', '==', safeUid)
  );
  unsubscribers.push(
    onSnapshot(
      symQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const entries: SymptomLogEntry[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data.id ?? d.id),
              recordedAt: String(data.recordedAt ?? new Date().toISOString()),
              backdateLabel: String(data.backdateLabel ?? 'Jetzt'),
              intensity: Number(data.intensity ?? 0),
              severityLabel: String(data.severityLabel ?? 'Ruhig'),
              tags: Array.isArray(data.tags) ? data.tags : [],
              note: String(data.note ?? ''),
            };
          })
          .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
        callbacks.onSymptomLogs(entries);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, symPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}
