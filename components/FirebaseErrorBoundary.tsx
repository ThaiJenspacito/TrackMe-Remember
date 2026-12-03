'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '@/lib/firebase';

interface FirebaseErrorBoundaryProps {
  children: React.ReactNode;
}

interface FirebaseErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
  isFreeDailyReadQuota: boolean;
}

export default class FirebaseErrorBoundary extends React.Component<
  FirebaseErrorBoundaryProps,
  FirebaseErrorBoundaryState
> {
  constructor(props: FirebaseErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isQuotaError: false,
      isFreeDailyReadQuota: false,
    };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    const raw = error?.message || 'Unbekannter Cloud-Fehler';
    const isQuotaError = raw.includes('Quota exceeded');
    const isFreeDailyReadQuota = raw.includes(
      "Quota exceeded for quota metric 'Free daily read units per project (free tier database)'"
    );

    let friendly = 'Die Cloud-Synchronisierung wurde vorsorglich gestoppt.';
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        friendly = `Firestore (${parsed.operationType ?? 'Zugriff'}): ${parsed.error}`;
      }
    } catch {
      friendly = raw;
    }

    return {
      hasError: true,
      errorMessage: friendly,
      isQuotaError,
      isFreeDailyReadQuota,
    };
  }

  componentDidCatch(error: Error) {
    console.error('FirebaseErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;
      return (
        <div className="min-h-dvh bg-[#04070E] text-slate-100 flex items-center justify-center p-5">
          <div className="w-full max-w-[390px] rounded-[28px] bg-[#0D1424]/90 border border-amber-400/30 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-amber-300">Cloud-Hinweis</p>
                <h1 className="font-display text-base font-semibold text-white">
                  {this.state.isQuotaError
                    ? 'Tageskontingent erreicht'
                    : 'Synchronisierung unterbrochen'}
                </h1>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {this.state.isQuotaError
                ? 'Das kostenlose Tageskontingent für Firestore wurde erreicht und wird morgen automatisch zurückgesetzt.'
                : this.state.errorMessage}
            </p>

            {this.state.isFreeDailyReadQuota && (
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-center text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
              >
                Firebase-Konsole öffnen
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                this.setState({
                  hasError: false,
                  errorMessage: '',
                  isQuotaError: false,
                  isFreeDailyReadQuota: false,
                });
              }}
              className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Weiter in Health Planner</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
