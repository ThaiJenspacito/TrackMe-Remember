'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '@/lib/firebase';
import { ensureUserMasterGate } from '@/lib/firebase-cloud-store';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  cloudReachable: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  setSyncStatus: (status: CloudSyncStatus) => void;
  setLastSyncedAt: (iso: string | null) => void;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudReachable, setCloudReachable] = useState(true);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void testFirestoreConnection().then((ok) => {
      if (active) setCloudReachable(ok);
    });

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setSyncStatus('syncing');
        void ensureUserMasterGate(nextUser)
          .then(() => {
            if (active) {
              setSyncStatus('synced');
              setLastSyncedAt(new Date().toISOString());
            }
          })
          .catch((err) => {
            if (active) {
              setSyncStatus('error');
              setAuthError(
                err instanceof Error
                  ? err.message
                  : 'Konto-Profil konnte nicht synchronisiert werden.'
              );
            }
          });
      } else {
        setSyncStatus('local');
        setLastSyncedAt(null);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await ensureUserMasterGate(result.user);
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Anmeldung abgebrochen. Du kannst jederzeit erneut anmelden.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup wurde vom Browser blockiert. Bitte Popups kurz erlauben.');
      } else {
        setAuthError(
          error instanceof Error
            ? `Google-Anmeldung fehlgeschlagen: ${error.message}`
            : 'Google-Anmeldung fehlgeschlagen.'
        );
      }
      return false;
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async (): Promise<void> => {
    setAuthError(null);
    try {
      await signOut(auth);
      setSyncStatus('local');
      setLastSyncedAt(null);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Abmelden fehlgeschlagen.'
      );
    }
  };

  return (
    <FirebaseAuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        cloudReachable,
        syncStatus,
        lastSyncedAt,
        setSyncStatus,
        setLastSyncedAt,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseProvider');
  }
  return ctx;
}
