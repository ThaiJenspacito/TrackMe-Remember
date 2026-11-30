'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  FileJson,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatBackupFilename,
  parseAndValidateBackupPayload,
  summarizeBackupPayload,
  type SupplementBackupPayload,
} from '@/lib/backup-engine';
import {
  getDriveAccessToken,
  initDriveAuth,
  signInWithGoogleDrive,
  signOutGoogleDrive,
} from '@/lib/google-drive-auth';

interface DriveBackupFile {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

type PendingAction =
  | {
      type: 'upload';
      filename: string;
      payload: SupplementBackupPayload;
    }
  | {
      type: 'restore';
      sourceLabel: string;
      filename: string;
      payload: SupplementBackupPayload;
    }
  | {
      type: 'delete';
      file: DriveBackupFile;
    };

interface DriveBackupSectionProps {
  buildCurrentPayload: () => SupplementBackupPayload;
  onRestoreBackup: (payload: SupplementBackupPayload) => void;
}

function formatDateDE(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatBytes(size?: string): string {
  const n = Number(size);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} KB`;
}

export default function DriveBackupSection({
  buildCurrentPayload,
  onRestoreBackup,
}: DriveBackupSectionProps) {
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [files, setFiles] = useState<DriveBackupFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const localImportRef = useRef<HTMLInputElement>(null);

  const fetchBackupList = useCallback(async (explicitToken?: string) => {
    const token = explicitToken ?? (await getDriveAccessToken());
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setLoadingFiles(true);
    try {
      const res = await fetch('/api/drive-backup', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 401) {
        setNeedsAuth(true);
        setFeedback({
          tone: 'error',
          message: data.error || 'Sitzung abgelaufen. Bitte erneut mit Google anmelden.',
        });
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Backups konnten nicht geladen werden.');
      }
      setFiles(Array.isArray(data.files) ? data.files : []);
    } catch (err: unknown) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Google-Drive-Backups konnten nicht geladen werden.',
      });
    } finally {
      setLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        void fetchBackupList(token);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setFiles([]);
      }
    );
    return () => unsubscribe();
  }, [fetchBackupList]);

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    setIsSigningIn(true);
    try {
      const result = await signInWithGoogleDrive();
      setUser(result.user);
      setNeedsAuth(false);
      setFeedback({
        tone: 'success',
        message: `Mit Google Drive verbunden (${result.user.email ?? 'Konto aktiv'}).`,
      });
      await fetchBackupList(result.accessToken);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Anmeldung abgebrochen.';
      setFeedback({
        tone: 'error',
        message: msg.includes('popup-closed')
          ? 'Google-Anmeldung wurde abgebrochen.'
          : `Anmeldung fehlgeschlagen: ${msg}`,
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleDrive();
    setUser(null);
    setNeedsAuth(true);
    setFiles([]);
    setFeedback({ tone: 'success', message: 'Von Google Drive abgemeldet.' });
  };

  // Trigger confirmation modal before uploading to Google Drive
  const requestDriveBackupUpload = () => {
    setFeedback(null);
    const payload = buildCurrentPayload();
    const filename = formatBackupFilename(new Date(payload.exportedAt));
    setPendingAction({ type: 'upload', filename, payload });
  };

  // Download selected Drive backup & open restore confirmation dialog
  const requestDriveRestore = async (file: DriveBackupFile) => {
    const token = await getDriveAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setFeedback(null);
    setBusyAction(true);
    try {
      const res = await fetch(
        `/api/drive-backup?fileId=${encodeURIComponent(file.id)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (res.status === 401) {
        setNeedsAuth(true);
        throw new Error(data.error || 'Bitte erneut mit Google anmelden.');
      }
      if (!res.ok || !data.payload) {
        throw new Error(data.error || 'Backup konnte nicht geladen werden.');
      }
      setPendingAction({
        type: 'restore',
        sourceLabel: 'Google Drive',
        filename: file.name,
        payload: data.payload as SupplementBackupPayload,
      });
    } catch (err: unknown) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Wiederherstellung fehlgeschlagen.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    setBusyAction(true);
    setFeedback(null);

    try {
      if (pendingAction.type === 'upload') {
        const token = await getDriveAccessToken();
        if (!token) {
          setNeedsAuth(true);
          throw new Error('Bitte melde dich erneut mit Google an.');
        }
        const res = await fetch('/api/drive-backup', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            filename: pendingAction.filename,
            payload: pendingAction.payload,
          }),
        });
        const data = await res.json();
        if (res.status === 401) {
          setNeedsAuth(true);
          throw new Error(data.error || 'Bitte melde dich erneut mit Google an.');
        }
        if (!res.ok) {
          throw new Error(data.error || 'Backup konnte nicht gespeichert werden.');
        }
        setFeedback({
          tone: 'success',
          message: `Backup „${pendingAction.filename}“ auf Google Drive gespeichert.`,
        });
        setPendingAction(null);
        await fetchBackupList(token);
      } else if (pendingAction.type === 'restore') {
        onRestoreBackup(pendingAction.payload);
        const summary = summarizeBackupPayload(pendingAction.payload);
        setFeedback({
          tone: 'success',
          message: `Wiederhergestellt: ${summary.supplementCount} Supplements, ${summary.routineCount} Morgenroutinen & ${summary.waterMl} ml Wasser.`,
        });
        setPendingAction(null);
      } else if (pendingAction.type === 'delete') {
        const token = await getDriveAccessToken();
        if (!token) {
          setNeedsAuth(true);
          throw new Error('Bitte melde dich erneut mit Google an.');
        }
        const res = await fetch(
          `/api/drive-backup?fileId=${encodeURIComponent(pendingAction.file.id)}`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await res.json();
        if (res.status === 401) {
          setNeedsAuth(true);
          throw new Error(data.error || 'Bitte melde dich erneut mit Google an.');
        }
        if (!res.ok) {
          throw new Error(data.error || 'Datei konnte nicht gelöscht werden.');
        }
        setFeedback({
          tone: 'success',
          message: `Backup „${pendingAction.file.name}“ aus Google Drive gelöscht.`,
        });
        setPendingAction(null);
        await fetchBackupList(token);
      }
    } catch (err: unknown) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Vorgang fehlgeschlagen.',
      });
      setPendingAction(null);
    } finally {
      setBusyAction(false);
    }
  };

  // Secondary offline JSON export & import
  const handleLocalExport = () => {
    const payload = buildCurrentPayload();
    const filename = formatBackupFilename(new Date(payload.exportedAt));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setFeedback({
      tone: 'success',
      message: `Lokale Sicherungsdatei „${filename}“ heruntergeladen.`,
    });
  };

  const handleLocalFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    try {
      const text = await file.text();
      const parsed = parseAndValidateBackupPayload(text);
      if (!parsed.ok) {
        setFeedback({ tone: 'error', message: parsed.error });
        return;
      }
      setPendingAction({
        type: 'restore',
        sourceLabel: 'Lokale Datei',
        filename: file.name,
        payload: parsed.payload,
      });
    } catch {
      setFeedback({
        tone: 'error',
        message: 'Die gewählte Datei konnte nicht gelesen werden.',
      });
    }
  };

  return (
    <section
      id="drive-backup"
      aria-label="Google Drive Backup und Wiederherstellung"
      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3.5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
            <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Cloud-Sicherung &amp; Import</span>
          </div>
          <h2 className="font-display text-sm font-semibold text-white mt-0.5">
            Google Drive Backup
          </h2>
        </div>

        {!needsAuth && user && (
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Von Google Drive abmelden"
            className="min-h-[38px] px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-slate-300 flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Abmelden</span>
          </button>
        )}
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        Sichere Supplements, Morgenroutinen, Wasseraufnahme und Verlauf als JSON-Backup in deinem persönlichen Google Drive und stelle sie jederzeit per Import wieder her.
      </p>

      {/* Status Feedback */}
      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-3 py-2.5 text-xs leading-relaxed ${
            feedback.tone === 'error'
              ? 'bg-amber-500/12 border-amber-400/30 text-amber-200'
              : 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Auth Gate: Official "Sign in with Google" Button */}
      {needsAuth ? (
        <div className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3.5 space-y-3">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSigningIn}
            className="w-full min-h-[46px] px-4 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] text-[#1f1f1f] font-medium text-sm border border-slate-300 shadow-sm flex items-center justify-center gap-3 transition-all disabled:opacity-60"
          >
            {isSigningIn ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin text-slate-700" aria-hidden="true" />
            ) : (
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
            )}
            <span>Mit Google anmelden</span>
          </button>
          <p className="text-[11px] text-slate-400 text-center">
            Zugriff ausschließlich auf eigene Supplement-Reminder-Sicherungsdateien.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Connected Account + Primary Backup CTA */}
          <div className="rounded-2xl bg-[#070B14]/75 border border-emerald-400/20 p-3 space-y-2.5">
            <p className="text-[11px] text-slate-300 truncate">
              Verbunden als{' '}
              <strong className="font-mono text-emerald-300 font-medium">
                {user?.email ?? user?.displayName ?? 'Google-Konto'}
              </strong>
            </p>
            <button
              type="button"
              onClick={requestDriveBackupUpload}
              disabled={busyAction}
              className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-all whitespace-nowrap shadow-[0_10px_24px_-8px_rgba(16,185,129,0.75)]"
            >
              <CloudUpload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Backup auf Google Drive speichern</span>
            </button>
          </div>

          {/* Saved Drive Backups List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200">
                Gespeicherte Drive-Backups
              </h3>
              <button
                type="button"
                onClick={() => void fetchBackupList()}
                disabled={loadingFiles}
                aria-label="Drive-Backups aktualisieren"
                className="min-h-[36px] px-2.5 rounded-xl text-[11px] text-cyan-300 hover:bg-cyan-500/10 flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Aktualisieren</span>
              </button>
            </div>

            {loadingFiles && files.length === 0 ? (
              <div className="rounded-2xl bg-[#070B14]/60 border border-white/[0.06] p-4 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" aria-hidden="true" />
                <span>Lade Backups aus Google Drive…</span>
              </div>
            ) : files.length === 0 ? (
              <p className="rounded-2xl bg-[#070B14]/60 border border-white/[0.06] p-3.5 text-xs text-slate-400 text-center">
                Noch kein Backup in Google Drive vorhanden. Erstelle jetzt deine erste Sicherung.
              </p>
            ) : (
              <div className="space-y-2">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-100 truncate flex items-center gap-1.5">
                        <FileJson className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{file.name}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                        {formatDateDE(file.modifiedTime)}
                        {file.size ? ` · ${formatBytes(file.size)}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void requestDriveRestore(file)}
                        disabled={busyAction}
                        aria-label={`Backup ${file.name} aus Google Drive importieren`}
                        className="min-h-[38px] px-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200 flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <CloudDownload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Import</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'delete', file })}
                        disabled={busyAction}
                        aria-label={`Backup ${file.name} aus Google Drive löschen`}
                        className="min-h-[38px] min-w-[38px] rounded-xl text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Local JSON Export / Import Utility */}
      <div className="pt-3 border-t border-white/[0.07] space-y-2">
        <p className="text-[11px] text-slate-400">
          Lokale JSON-Sicherung (Offline-Export &amp; Wiederherstellungs-Import)
        </p>
        <input
          ref={localImportRef}
          type="file"
          accept="application/json,.json"
          onChange={handleLocalFileChosen}
          className="sr-only"
          aria-label="Lokale JSON-Backup-Datei zur Wiederherstellung auswählen"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleLocalExport}
            className="min-h-[42px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>JSON-Export</span>
          </button>
          <button
            type="button"
            onClick={() => localImportRef.current?.click()}
            className="min-h-[42px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>JSON-Import</span>
          </button>
        </div>
      </div>

      {/* Explicit Confirmation Modal for Upload / Restore / Delete */}
      <AnimatePresence>
        {pendingAction && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="backup-confirm-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-[370px] rounded-[26px] bg-[#0B1222] border border-white/[0.14] p-5 shadow-[0_28px_64px_rgba(0,0,0,0.9)] space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`h-5 w-5 shrink-0 ${
                      pendingAction.type === 'delete' ? 'text-rose-400' : 'text-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                  <h3
                    id="backup-confirm-title"
                    className="font-display text-sm font-bold text-white"
                  >
                    {pendingAction.type === 'upload' && 'Backup auf Google Drive speichern?'}
                    {pendingAction.type === 'restore' && 'Daten aus Backup wiederherstellen?'}
                    {pendingAction.type === 'delete' && 'Backup aus Google Drive löschen?'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  aria-label="Bestätigungsdialog schließen"
                  className="min-h-[36px] min-w-[36px] -mr-1 -mt-1 rounded-xl flex items-center justify-center text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {pendingAction.type === 'upload' && (() => {
                const summary = summarizeBackupPayload(pendingAction.payload);
                return (
                  <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                    <p>
                      Es wird eine neue Sicherungsdatei in deinem Google Drive angelegt:
                    </p>
                    <div className="rounded-xl bg-[#070B14] border border-white/[0.08] p-3 space-y-1 font-mono text-[11px]">
                      <p className="text-cyan-300 break-all">{pendingAction.filename}</p>
                      <p className="text-slate-300">
                        {summary.supplementCount} Supplements · {summary.routineCount} Routinen · {summary.waterMl} ml Wasser
                      </p>
                    </div>
                  </div>
                );
              })()}

              {pendingAction.type === 'restore' && (() => {
                const summary = summarizeBackupPayload(pendingAction.payload);
                return (
                  <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                    <p>
                      Deine aktuellen lokalen Daten werden durch dieses Backup ({pendingAction.sourceLabel}) ersetzt:
                    </p>
                    <div className="rounded-xl bg-[#070B14] border border-white/[0.08] p-3 space-y-1 text-[11px]">
                      <p className="font-mono text-cyan-300 break-all">{pendingAction.filename}</p>
                      <p className="text-slate-300 font-mono tabular-nums">
                        {summary.supplementCount} Supplements · {summary.routineCount} Morgenroutinen · {summary.waterMl} ml Wasser
                      </p>
                      <p className="text-slate-400">
                        Stand: {formatDateDE(summary.exportedAt)}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {pendingAction.type === 'delete' && (
                <p className="text-xs text-slate-300 leading-relaxed">
                  Möchtest du die Sicherungsdatei{' '}
                  <strong className="font-mono text-white break-all">
                    {pendingAction.file.name}
                  </strong>{' '}
                  dauerhaft aus deinem Google Drive entfernen?
                </p>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  disabled={busyAction}
                  className="min-h-[44px] rounded-xl bg-white/[0.07] hover:bg-white/[0.13] text-xs font-medium text-slate-200 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={() => void executeConfirmedAction()}
                  disabled={busyAction}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    pendingAction.type === 'delete'
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {busyAction ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  )}
                  <span>
                    {pendingAction.type === 'upload' && 'Sichern'}
                    {pendingAction.type === 'restore' && 'Wiederherstellen'}
                    {pendingAction.type === 'delete' && 'Löschen'}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
