'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useFirebaseAuth } from './FirebaseProvider';

interface FirebaseAccountModalProps {
  open: boolean;
  onClose: () => void;
  onSyncNow: () => Promise<void>;
  syncingNow: boolean;
  syncFeedback: string | null;
}

export default function FirebaseAccountModal({
  open,
  onClose,
  onSyncNow,
  syncingNow,
  syncFeedback,
}: FirebaseAccountModalProps) {
  const {
    user,
    authReady,
    signingIn,
    authError,
    cloudReachable,
    syncStatus,
    lastSyncedAt,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  const formattedLastSync = lastSyncedAt
    ? new Intl.DateTimeFormat('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="firebase-account-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#04070E]/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Firebase Konto und Cloud-Synchronisierung"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-[28px] bg-[#0D1424]/95 border border-white/[0.12] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] space-y-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-emerald-300 flex items-center gap-1.5">
                  <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Firebase Cloud-Sync</span>
                </p>
                <h2 className="font-display text-base font-semibold text-white mt-0.5">
                  {user ? 'Verbundenes Konto' : 'Sicher mit Google anmelden'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Konto-Ansicht schließen"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center touch-manipulation"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!cloudReachable && (
              <div className="rounded-2xl bg-amber-500/12 border border-amber-400/30 p-3 flex items-start gap-2.5 text-xs text-amber-200">
                <CloudOff className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Firestore ist aktuell offline. Deine Daten bleiben lokal auf diesem Gerät sicher gespeichert.
                </span>
              </div>
            )}

            {!authReady ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" aria-hidden="true" />
                <span>Anmeldestatus wird geprüft…</span>
              </div>
            ) : user ? (
              <div className="space-y-3.5">
                {/* User Identity Card */}
                <div className="rounded-2xl bg-[#070B14]/80 border border-emerald-400/25 p-3.5 flex items-center gap-3">
                  <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <UserCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">
                      {user.displayName || 'Health Planner Nutzer'}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{user.email}</p>
                    <p className="text-[11px] text-emerald-300 mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        {syncStatus === 'syncing' || syncingNow
                          ? 'Synchronisiert mit Firestore…'
                          : formattedLastSync
                            ? `Synchronisiert · ${formattedLastSync}`
                            : 'Cloud-Sync aktiv'}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Sync Now & Sign Out Actions */}
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={syncingNow}
                    onClick={() => {
                      void onSyncNow();
                    }}
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors touch-manipulation"
                  >
                    {syncingNow ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {syncingNow
                        ? 'Daten werden synchronisiert…'
                        : 'Alle Daten jetzt in die Cloud sichern'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void signOutUser();
                    }}
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 font-medium text-xs flex items-center justify-center gap-2 transition-colors touch-manipulation"
                  >
                    <LogOut className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <span>Abmelden (lokal weiterarbeiten)</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Melde dich mit deinem Google-Konto an, um deinen Supplement-Plan, Tages-Logs,
                  Symptom-Notizen und Reflexions-Zusammenfassungen sicher über alle Geräte in
                  Firestore zu synchronisieren.
                </p>

                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => {
                    void signInWithGoogle();
                  }}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors touch-manipulation"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{signingIn ? 'Anmeldung läuft…' : 'Mit Google anmelden'}</span>
                </button>
              </div>
            )}

            {syncFeedback && (
              <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3 py-2">
                {syncFeedback}
              </p>
            )}

            {authError && (
              <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2 leading-relaxed">
                {authError}
              </p>
            )}

            {/* Calm Privacy & Security Note */}
            <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-400 leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-emerald-300/80 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Privater Datenschutz: Alle Einträge sind über Firestore-Sicherheitsregeln strikt an
                deine persönliche Nutzer-ID gebunden und für andere unzugänglich.
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
