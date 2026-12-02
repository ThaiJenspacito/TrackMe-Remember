'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, Package, Share, Smartphone, X } from 'lucide-react';
import type { AppIconBadgeMode, NotificationPlatformStyle } from '@/types/supplement';
import type { AppBadgeState } from '@/lib/app-badge-engine';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PhoneIconBadgeModalProps {
  open: boolean;
  onClose: () => void;
  badgeState: AppBadgeState;
  enabled: boolean;
  mode: AppIconBadgeMode;
  platformStyle: NotificationPlatformStyle;
  onToggleEnabled: (next: boolean) => void;
  onChangeMode: (mode: AppIconBadgeMode) => void;
}

export default function PhoneIconBadgeModal({
  open,
  onClose,
  badgeState,
  enabled,
  mode,
  platformStyle,
  onToggleEnabled,
  onChangeMode,
}: PhoneIconBadgeModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);
  const [urlCopied, setUrlCopied] = useState(false);

  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (Math.max(0, Math.min(100, badgeState.percentage)) / 100) * ringCircumference;

  const handleInstallClick = async () => {
    const accepted = await install();
    setInstallFeedback(
      accepted
        ? 'App wird auf dem Startbildschirm installiert.'
        : 'Installation abgebrochen — du kannst sie jederzeit erneut starten.'
    );
  };

  const handleDownloadTwaManifest = () => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin;
    const host = window.location.host;
    const twaConfig = {
      packageId: 'app.healthplanner.twa',
      host,
      name: 'Health Planner',
      launcherName: 'Health Plan',
      display: 'standalone',
      themeColor: '#070B14',
      backgroundColor: '#070B14',
      enableNotifications: true,
      startUrl: '/',
      iconUrl: `${origin}/pwa-512x512.png`,
      maskableIconUrl: `${origin}/pwa-maskable-512x512.png`,
      webManifestUrl: `${origin}/manifest.webmanifest`,
      fallbackType: 'customtabs',
      minSdkVersion: 21,
      orientation: 'portrait',
    };
    const blob = new Blob([JSON.stringify(twaConfig, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'twa-manifest.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setInstallFeedback('twa-manifest.json heruntergeladen (bereit für Bubblewrap / APK-Build).');
  };

  const handleCopyAppUrl = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setUrlCopied(true);
      window.setTimeout(() => setUrlCopied(false), 2200);
    } catch {
      setInstallFeedback(`App-URL: ${window.location.origin}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/65 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Telefon-Icon Anzeige konfigurieren"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[398px] rounded-[24px] bg-[#0B1221]/95 border border-white/[0.1] p-4 space-y-4 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.9)] max-h-[85dvh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-emerald-300 flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Telefon-Icon &amp; Startbildschirm</span>
                </p>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  Bio-Tagesziel am App-Icon
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Dialog schließen"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Live Smartphone Home-Screen Icon Preview */}
            <div className="rounded-2xl bg-[#070B14]/85 border border-white/[0.07] p-3.5 flex items-center gap-4">
              <div className="flex flex-col items-center shrink-0">
                <div className="relative">
                  {/* Simulated Home Screen App Icon */}
                  <div
                    className={`h-[64px] w-[64px] ${
                      platformStyle === 'ios' ? 'rounded-[15px]' : 'rounded-[18px]'
                    } bg-gradient-to-br from-[#0F1A2E] to-[#070B14] border border-white/[0.12] shadow-[0_10px_24px_rgba(0,0,0,0.65)] flex items-center justify-center`}
                  >
                    <svg
                      width="48"
                      height="48"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <circle
                        cx="24"
                        cy="24"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(148,163,184,0.18)"
                        strokeWidth="4.5"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r={ringRadius}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        transform="rotate(-90 24 24)"
                      />
                      {badgeState.isComplete ? (
                        <path
                          d="M18 24.5l4 4 8-9"
                          fill="none"
                          stroke="#34D399"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : (
                        <text
                          x="24"
                          y="27"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#F8FAFC"
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                        >
                          {badgeState.percentage}%
                        </text>
                      )}
                    </svg>
                  </div>

                  {/* Live Native Corner Badge */}
                  {enabled && badgeState.iconBadgeLabel && (
                    <span
                      aria-label={`Vorschau App-Icon Badge: ${badgeState.iconBadgeLabel}`}
                      className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-emerald-500 border-2 border-[#070B14] text-[10px] font-bold font-mono tabular-nums text-slate-950 flex items-center justify-center shadow"
                    >
                      {badgeState.iconBadgeLabel}
                    </span>
                  )}
                </div>
                <span className="mt-1.5 text-[10px] text-slate-300 font-medium tracking-tight">
                  Health Planner
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold text-white leading-snug">
                  {badgeState.statusSummaryDE}
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {badgeState.takenCount} von {badgeState.totalCount} heutigen Supplements erledigt
                  ({badgeState.percentage}%). Aktualisiert automatisch dein Smartphone-Icon und
                  Browser-Tab.
                </p>
              </div>
            </div>

            {/* Enable / Disable Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={`App-Icon-Badge ${enabled ? 'deaktivieren' : 'aktivieren'}`}
              onClick={() => onToggleEnabled(!enabled)}
              className="w-full min-h-[52px] rounded-xl bg-[#070B14]/75 border border-white/[0.08] hover:border-emerald-400/30 px-3 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">
                  App-Icon-Badge synchronisieren
                </p>
                <p className="text-[10.5px] text-slate-400 mt-0.5">
                  Nutzt die native Badging-API (iOS 16.4+ &amp; Android).
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-[10px] font-medium ${
                    enabled ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  {enabled ? 'Ein' : 'Aus'}
                </span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                    enabled ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </div>
            </button>

            {/* Badge Mode Selector */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-slate-400 px-0.5">
                Wert am Telefon-Icon
              </p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="App-Icon Badge Modus">
                <button
                  type="button"
                  aria-pressed={mode === 'remaining'}
                  disabled={!enabled}
                  onClick={() => onChangeMode('remaining')}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-45 ${
                    mode === 'remaining'
                      ? 'bg-emerald-500/14 border-emerald-400/35 text-emerald-200'
                      : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <p className="text-xs font-semibold">Offene Zahl</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    z. B. {badgeState.remainingCount} · bei 100 % leer
                  </p>
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'percentage'}
                  disabled={!enabled}
                  onClick={() => onChangeMode('percentage')}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-45 ${
                    mode === 'percentage'
                      ? 'bg-emerald-500/14 border-emerald-400/35 text-emerald-200'
                      : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <p className="text-xs font-semibold">Fortschritt %</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    z. B. {badgeState.percentage} % Tagesziel
                  </p>
                </button>
              </div>
            </div>

            {/* PWA Home-Screen Install Section */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-3 space-y-2">
              {isInstalled ? (
                <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Als App installiert — Telefon-Icon wird live synchronisiert.</span>
                </div>
              ) : isInstallable ? (
                <>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Installiere die App auf deinem Startbildschirm, damit die Anzeige direkt am
                    Telefon-Icon erscheint.
                  </p>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Auf Startbildschirm installieren</span>
                  </button>
                </>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                    <Share className="h-3.5 w-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                    <span>
                      {isIOS
                        ? 'Auf iPhone / iPad zum Home-Bildschirm hinzufügen'
                        : 'Am Smartphone zum Startbildschirm hinzufügen'}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    1. In Safari auf <strong className="text-slate-200">Teilen</strong> (oder in
                    Chrome auf <strong className="text-slate-200">Menü ⋮</strong>) tippen.
                    <br />
                    2. <strong className="text-slate-200">Zum Home-Bildschirm</strong> wählen — das
                    Icon zeigt danach automatisch deinen Live-Fortschritt.
                  </p>
                </div>
              )}

              {installFeedback && (
                <p className="text-[11px] text-emerald-300 pt-1">{installFeedback}</p>
              )}
            </div>

            {/* Android APK Package Export (TWA / PWABuilder / Bubblewrap) */}
            <div className="rounded-2xl bg-[#070B14]/75 border border-white/[0.08] p-3 space-y-2">
              <p className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Android APK-Installationspaket</span>
              </p>
              <p className="text-[10.5px] text-slate-400 leading-relaxed">
                Erstelle eine signierte Android-APK direkt über <strong className="text-slate-200">PWABuilder.com</strong> (App-URL einfügen) oder lokal mit <span className="font-mono text-slate-300">npx @bubblewrap/cli build</span>.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyAppUrl();
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  {urlCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>URL kopiert</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                      <span>App-URL kopieren</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTwaManifest}
                  className="min-h-[40px] px-2.5 rounded-xl bg-emerald-500/14 hover:bg-emerald-500/24 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>TWA-Config (.json)</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
