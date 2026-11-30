'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Check,
  FileUp,
  HeartPulse,
  Moon,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import {
  formatSleepDurationDE,
  getSampleGoogleHealthExportString,
  getSampleXiaomiExportString,
  parseGoogleHealthExport,
  parseXiaomiExport,
  type HealthSource,
  type HealthVitalsSnapshot,
} from '@/lib/health-import-engine';

interface HealthImportModalProps {
  open: boolean;
  onClose: () => void;
  onApplyVitals: (snapshot: HealthVitalsSnapshot) => void;
}

export default function HealthImportModal({
  open,
  onClose,
  onApplyVitals,
}: HealthImportModalProps) {
  const [source, setSource] = useState<HealthSource>('google_health');
  const [parsedPreview, setParsedPreview] = useState<HealthVitalsSnapshot | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setParsedPreview(null);
    setFileName(null);
    setErrorMsg(null);
    onClose();
  };

  const runParser = (targetSource: HealthSource, rawContent: string, label: string) => {
    setErrorMsg(null);
    const result =
      targetSource === 'google_health'
        ? parseGoogleHealthExport(rawContent)
        : parseXiaomiExport(rawContent);

    if (!result.ok) {
      setParsedPreview(null);
      setErrorMsg(result.error);
      return;
    }

    setFileName(label);
    setParsedPreview(result.snapshot);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      runParser(source, text, file.name);
    } catch {
      setErrorMsg('Die Exportdatei konnte nicht gelesen werden.');
    }
  };

  const handleLoadSample = () => {
    if (source === 'google_health') {
      runParser(
        'google_health',
        getSampleGoogleHealthExportString(),
        'google-health-connect-export.json'
      );
    } else {
      runParser('xiaomi', getSampleXiaomiExportString(), 'xiaomi-mi-fitness-export.csv');
    }
  };

  const handleConfirmImport = () => {
    if (!parsedPreview) return;
    onApplyVitals(parsedPreview);
    handleClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="health-import-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end justify-center"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="w-full max-h-[90%] rounded-t-[32px] bg-[#0B1222] border-t border-x border-white/[0.14] shadow-[0_-24px_64px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-2.5 shrink-0"
            />

            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-3 pb-3 border-b border-white/[0.08] shrink-0">
              <div>
                <p className="text-[11px] font-medium text-cyan-300">
                  Biometrie-Datenimport
                </p>
                <h2
                  id="health-import-title"
                  className="font-display text-base font-bold text-white mt-0.5"
                >
                  Google Health &amp; Xiaomi Import
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Gesundheitsdaten-Import schließen"
                className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto phone-scroll px-5 py-4 space-y-4">
              {/* Source Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setSource('google_health');
                    setParsedPreview(null);
                    setErrorMsg(null);
                  }}
                  aria-pressed={source === 'google_health'}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    source === 'google_health'
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Google Health
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSource('xiaomi');
                    setParsedPreview(null);
                    setErrorMsg(null);
                  }}
                  aria-pressed={source === 'xiaomi'}
                  className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    source === 'xiaomi'
                      ? 'bg-cyan-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Xiaomi Mi Fitness
                </button>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {source === 'google_health'
                  ? 'Importiere deinen Health-Connect- oder Google-Fit-Export (.json oder .csv) für Blutdruck, Schlafverhalten, SpO₂ und Ruhepuls.'
                  : 'Importiere deinen Xiaomi Mi Fitness / Zepp Life Datenexport (.csv oder .json) für Blutdruck, Schlafphasen, Blutsauerstoff und Puls.'}
              </p>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-2xl bg-amber-500/12 border border-amber-400/30 p-3 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed"
                >
                  <AlertTriangle
                    className="h-4 w-4 text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* File Upload & Sample Trigger */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.csv,application/json,text/csv"
                onChange={handleFileChange}
                className="sr-only"
                aria-label={`${source === 'google_health' ? 'Google Health' : 'Xiaomi'} Exportdatei auswählen`}
              />

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[52px] px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-dashed border-white/[0.2] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
                >
                  <FileUp className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span>
                    {source === 'google_health'
                      ? 'Google-Health-Export (.json / .csv) wählen'
                      : 'Xiaomi-Export (.csv / .json) wählen'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-cyan-500/14 hover:bg-cyan-500/22 border border-cyan-400/30 text-xs font-medium text-cyan-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {source === 'google_health'
                      ? 'Google Health Beispieldaten testen'
                      : 'Xiaomi Beispieldaten testen'}
                  </span>
                </button>
              </div>

              {/* Parsed Preview Card */}
              {parsedPreview && (
                <div className="rounded-[24px] bg-[#070B14]/85 border border-emerald-400/30 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-300">
                      Erkannte Vitalwerte ({parsedPreview.sourceLabel})
                    </span>
                    {fileName && (
                      <span className="font-mono text-[10px] text-slate-400 truncate max-w-[140px]">
                        {fileName}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                        Blutdruck
                      </span>
                      <p className="font-mono tabular-nums font-semibold text-white mt-1">
                        {parsedPreview.bloodPressure.systolic}/{parsedPreview.bloodPressure.diastolic}{' '}
                        mmHg
                      </p>
                      <p className="text-[10px] text-emerald-300 mt-0.5">
                        {parsedPreview.bloodPressure.statusLabel}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Moon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        Schlaf
                      </span>
                      <p className="font-mono tabular-nums font-semibold text-white mt-1">
                        {formatSleepDurationDE(parsedPreview.sleep.totalMinutes)}
                      </p>
                      <p className="text-[10px] text-slate-300 mt-0.5">
                        Tief {parsedPreview.sleep.deepMinutes}m · REM {parsedPreview.sleep.remMinutes}m
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Wind className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        Sauerstoff (SpO₂)
                      </span>
                      <p className="font-mono tabular-nums font-semibold text-white mt-1">
                        {parsedPreview.bloodOxygen.spo2Percent} %
                      </p>
                      <p className="text-[10px] text-emerald-300 mt-0.5">
                        {parsedPreview.bloodOxygen.statusLabel}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <HeartPulse className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                        Puls (Ruhe)
                      </span>
                      <p className="font-mono tabular-nums font-semibold text-white mt-1">
                        {parsedPreview.heartRate.restingBpm} bpm
                      </p>
                      <p className="text-[10px] text-slate-300 mt-0.5">
                        Ø {parsedPreview.heartRate.avgBpm} bpm · {parsedPreview.heartRate.statusLabel}
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed pt-2 border-t border-white/[0.07]">
                    {parsedPreview.chronobiologyHint}
                  </p>

                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    <span>Vitalwerte ins Dashboard übernehmen</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
