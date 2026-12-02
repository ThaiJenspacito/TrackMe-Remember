'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  BatteryCharging,
  Bluetooth,
  BluetoothConnected,
  BluetoothSearching,
  Check,
  Download,
  HeartPulse,
  RefreshCw,
  Unlink,
  Watch,
  X,
} from 'lucide-react';
import {
  isWebBluetoothSupported,
  type FitbandDeviceInfo,
  type FitbandLiveReading,
  type SavedFitbandSummary,
} from '@/lib/bluetooth-fitband-engine';

interface BluetoothFitbandModalProps {
  open: boolean;
  onClose: () => void;
  status: 'idle' | 'connecting' | 'connected';
  connectedDevice: FitbandDeviceInfo | null;
  liveReading: FitbandLiveReading | null;
  savedFitband: SavedFitbandSummary | null;
  errorMessage: string | null;
  onConnect: (acceptAllDevices?: boolean) => Promise<void>;
  onDisconnect: () => Promise<void>;
  onSyncToVitals: () => void;
  onOpenFileImport: () => void;
}

export default function BluetoothFitbandModal({
  open,
  onClose,
  status,
  connectedDevice,
  liveReading,
  savedFitband,
  errorMessage,
  onConnect,
  onDisconnect,
  onSyncToVitals,
  onOpenFileImport,
}: BluetoothFitbandModalProps) {
  const [bleSupported, setBleSupported] = useState(true);
  const [syncConfirmed, setSyncConfirmed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setBleSupported(isWebBluetoothSupported());
    });
    return () => {
      active = false;
    };
  }, []);

  const handleApplyToVitals = () => {
    onSyncToVitals();
    setSyncConfirmed(true);
    window.setTimeout(() => setSyncConfirmed(false), 2600);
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
          aria-label="Bluetooth Fitband Kopplung"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[398px] rounded-[24px] bg-[#0B1221]/95 border border-white/[0.1] p-4 space-y-4 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.9)] max-h-[86dvh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5">
                  {status === 'connected' ? (
                    <BluetoothConnected className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : status === 'connecting' ? (
                    <BluetoothSearching
                      className="h-3.5 w-3.5 shrink-0 animate-pulse"
                      aria-hidden="true"
                    />
                  ) : (
                    <Bluetooth className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>Web Bluetooth · BLE GATT</span>
                </p>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  Fitband-Kopplung
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Bluetooth-Dialog schließen"
                className="min-h-[36px] min-w-[36px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Active Connection Card */}
            {status === 'connected' && connectedDevice ? (
              <div className="rounded-2xl bg-[#070B14]/85 border border-emerald-400/25 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                      <Watch className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {connectedDevice.name}
                      </p>
                      <p className="text-[10.5px] text-emerald-300 truncate">
                        Verbunden
                        {connectedDevice.manufacturer ? ` · ${connectedDevice.manufacturer}` : ''}
                      </p>
                    </div>
                  </div>
                  {connectedDevice.batteryPercent !== null && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] font-mono tabular-nums text-[11px] text-slate-200 shrink-0">
                      <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {connectedDevice.batteryPercent}%
                    </span>
                  )}
                </div>

                {/* Live Sensor Metrics */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
                    <p className="text-[10.5px] text-slate-400 flex items-center gap-1">
                      <HeartPulse className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      <span>Live-Puls</span>
                    </p>
                    <p className="mt-1 font-mono tabular-nums text-lg font-bold text-white">
                      {liveReading ? `${liveReading.bpm}` : '—'}
                      <span className="text-[10px] font-normal text-slate-400 ml-1">bpm</span>
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {liveReading
                        ? `Min ${liveReading.minBpm} · Ø ${liveReading.avgBpm}`
                        : 'Warte auf Herzfrequenz-Signal…'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
                    <p className="text-[10.5px] text-slate-400 flex items-center gap-1">
                      <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                      <span>HRV (RMSSD)</span>
                    </p>
                    <p className="mt-1 font-mono tabular-nums text-lg font-bold text-white">
                      {liveReading?.hrvRmssdMs !== null && liveReading?.hrvRmssdMs !== undefined
                        ? `${liveReading.hrvRmssdMs}`
                        : '—'}
                      <span className="text-[10px] font-normal text-slate-400 ml-1">ms</span>
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {liveReading && liveReading.sampleCount > 0
                        ? `${liveReading.sampleCount} Messpunkte`
                        : 'Aus RR-Intervallen'}
                    </p>
                  </div>
                </div>

                {/* Sync & Disconnect Actions */}
                <div className="space-y-2 pt-0.5">
                  <button
                    type="button"
                    disabled={!liveReading}
                    onClick={handleApplyToVitals}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {syncConfirmed ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>In Vitalwerte übernommen</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Messwerte in Vitalwerte übernehmen</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void onDisconnect();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white/[0.05] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-400/30 text-xs font-medium text-slate-300 hover:text-rose-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Verbindung trennen</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Disconnected / Pairing Controls */
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#070B14]/80 border border-white/[0.08] p-3.5 space-y-2">
                  <p className="text-xs font-medium text-slate-100">
                    Direkte Bluetooth-Kopplung mit Fitness-Armbändern
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Verbinde dein Fitband per BLE (Standard Heart-Rate &amp; Battery GATT), um
                    Live-Puls, Ruhepuls, HRV und Akkustand direkt im Health Planner abzugleichen.
                  </p>
                  <p className="text-[10.5px] text-cyan-300/90 leading-relaxed">
                    Kompatibel: Xiaomi Smart Band · Amazfit · Garmin · Polar · Fitbit · Whoop ·
                    Wahoo (mit aktivem Herzfrequenz-Broadcast).
                  </p>
                </div>

                {savedFitband && (
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-3 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-200 truncate">
                        Zuletzt gekoppelt: {savedFitband.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono tabular-nums">
                        {savedFitband.lastBpm ? `${savedFitband.lastBpm} bpm` : 'Kein Puls'}
                        {savedFitband.lastBatteryPercent !== null
                          ? ` · Akku ${savedFitband.lastBatteryPercent}%`
                          : ''}
                      </p>
                    </div>
                    <Watch className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                )}

                {!bleSupported ? (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3 space-y-2.5">
                    <div className="flex items-start gap-2 text-[11px] text-amber-200 leading-relaxed">
                      <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Dieser Browser unterstützt aktuell kein Web Bluetooth. Nutze{' '}
                        <strong className="text-white">Chrome / Edge</strong> auf Android oder
                        Desktop (oder <strong className="text-white">Bluefy</strong> unter iOS) —
                        alternativ kannst du deine Fitband-Daten direkt als Datei importieren.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFileImport();
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/30 text-xs font-semibold text-cyan-200 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Google Health &amp; Xiaomi Datei-Import öffnen</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={status === 'connecting'}
                      onClick={() => {
                        void onConnect(false);
                      }}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                    >
                      {status === 'connecting' ? (
                        <>
                          <BluetoothSearching className="h-4 w-4 animate-pulse" aria-hidden="true" />
                          <span>Suche Fitband in der Nähe…</span>
                        </>
                      ) : (
                        <>
                          <Bluetooth className="h-4 w-4" aria-hidden="true" />
                          <span>Fitband suchen &amp; koppeln</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={status === 'connecting'}
                      onClick={() => {
                        void onConnect(true);
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-medium text-slate-300 transition-colors"
                    >
                      Band nicht sichtbar? Alle Bluetooth-Geräte anzeigen
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/12 border border-rose-400/25 px-3 py-2.5 flex items-start gap-2 text-[11px] text-rose-200 leading-relaxed"
              >
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Privacy Note */}
            <p className="text-[10px] text-slate-500 leading-relaxed px-0.5">
              Bluetooth wird erst nach deinem Klick aktiviert. Messwerte bleiben lokal auf deinem
              Gerät.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
