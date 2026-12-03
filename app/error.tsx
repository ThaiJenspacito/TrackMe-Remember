'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('AppError boundary caught:', error);
  }, [error]);

  const handleClearCacheAndReload = async () => {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));
      }
    } catch {
      // Ignore cleanup errors and proceed to reload
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-dvh bg-[#04070E] text-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-[390px] rounded-[28px] bg-[#0D1424]/95 border border-white/15 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-amber-300">Health Planner</p>
            <h1 className="text-base font-semibold text-white">
              Ansicht wird aktualisiert
            </h1>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Beim Laden der App ist ein vorübergehender Client-Fehler aufgetreten (häufig durch zwischengespeicherte App-Daten nach einem Update).
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => void handleClearCacheAndReload()}
            className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Cache leeren &amp; neu laden</span>
          </button>

          <button
            type="button"
            onClick={() => reset()}
            className="w-full min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-medium text-xs transition-colors"
          >
            Erneut versuchen
          </button>
        </div>
      </div>
    </div>
  );
}
