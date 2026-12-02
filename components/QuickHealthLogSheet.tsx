'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  HeartPulse,
  Minus,
  Plus,
  Scale,
  X,
} from 'lucide-react';
import {
  BACKDATE_PRESETS,
  SYMPTOM_QUICK_CHIPS,
  classifySymptomIntensity,
  createSymptomLogEntry,
  type BackdatePresetId,
  type QuickLogCategory,
  type SymptomLogEntry,
} from '@/lib/quick-health-log-engine';
import { classifyBloodPressure } from '@/lib/health-import-engine';

interface QuickHealthLogSheetProps {
  open: boolean;
  onClose: () => void;
  defaultWeightKg: number;
  defaultSystolic: number;
  defaultDiastolic: number;
  defaultPulseBpm: number;
  onSaveSymptom: (entry: SymptomLogEntry) => void;
  onSaveBloodPressure: (params: {
    systolic: number;
    diastolic: number;
    pulseBpm: number;
    backdatePreset: BackdatePresetId;
  }) => void;
  onSaveWater: (amountMl: number) => void;
  onSaveWeight: (weightKg: number) => void;
}

export default function QuickHealthLogSheet({
  open,
  onClose,
  defaultWeightKg,
  defaultSystolic,
  defaultDiastolic,
  defaultPulseBpm,
  onSaveSymptom,
  onSaveBloodPressure,
  onSaveWater,
  onSaveWeight,
}: QuickHealthLogSheetProps) {
  const [category, setCategory] = useState<QuickLogCategory>('symptom');
  const [backdate, setBackdate] = useState<BackdatePresetId>('now');

  // Symptom / Befinden (0-10)
  const [intensity, setIntensity] = useState(3);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Ruhig']);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');

  // Blood Pressure & Pulse (Smart defaults from last reading)
  const [systolic, setSystolic] = useState(defaultSystolic);
  const [diastolic, setDiastolic] = useState(defaultDiastolic);
  const [pulseBpm, setPulseBpm] = useState(defaultPulseBpm);

  // Weight (Smart default from last reading)
  const [weightKg, setWeightKg] = useState(defaultWeightKg);

  const symptomMeta = classifySymptomIntensity(intensity);
  const bpStatus = classifyBloodPressure(systolic, diastolic);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 5)
    );
  };

  const handleSaveCurrent = () => {
    if (category === 'symptom') {
      const entry = createSymptomLogEntry({
        intensity,
        tags: selectedTags,
        note,
        backdatePreset: backdate,
      });
      onSaveSymptom(entry);
      setNote('');
      setNoteOpen(false);
      onClose();
      return;
    }

    if (category === 'blood_pressure') {
      onSaveBloodPressure({
        systolic,
        diastolic,
        pulseBpm,
        backdatePreset: backdate,
      });
      onClose();
      return;
    }

    if (category === 'weight') {
      onSaveWeight(Math.round(weightKg * 10) / 10);
      onClose();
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
          aria-label="Schnell-Erfassung Gesundheitswert"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[398px] rounded-[24px] bg-[#0B1221]/96 border border-white/[0.1] p-4 space-y-3.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.92)] max-h-[88dvh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-emerald-300">
                  Zero-Typing Quick-Log
                </p>
                <h2 className="font-display text-sm font-semibold text-white mt-0.5">
                  Wert in Sekunden erfassen
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Schnell-Erfassung schließen"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center touch-manipulation"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category 1-Tap Segmented Row */}
            <div
              role="tablist"
              aria-label="Messwert-Kategorie"
              className="grid grid-cols-4 gap-1.5"
            >
              {(
                [
                  { id: 'symptom', label: 'Symptom', icon: Activity },
                  { id: 'blood_pressure', label: 'Blutdruck', icon: HeartPulse },
                  { id: 'water', label: 'Wasser', icon: Droplets },
                  { id: 'weight', label: 'Gewicht', icon: Scale },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(item.id)}
                    className={`min-h-[48px] px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors touch-manipulation ${
                      active
                        ? 'bg-emerald-500/16 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Backdate Timestamp Preset Row (for symptom & blood pressure) */}
            {(category === 'symptom' || category === 'blood_pressure') && (
              <div className="space-y-1.5">
                <p className="text-[10.5px] text-slate-400 flex items-center gap-1">
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Zeitpunkt (auch nachträglich)</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {BACKDATE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={backdate === preset.id}
                      onClick={() => setBackdate(preset.id)}
                      className={`min-h-[40px] px-2.5 rounded-xl text-[11.5px] font-medium transition-colors touch-manipulation whitespace-nowrap ${
                        backdate === preset.id
                          ? 'bg-cyan-500/18 border border-cyan-400/35 text-cyan-200'
                          : 'bg-white/[0.04] border border-white/[0.07] text-slate-300 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PANEL 1: SYMPTOM / BELASTUNG (0-10) */}
            {category === 'symptom' && (
              <div className="space-y-3">
                {/* Fixed numeric readout ABOVE slider so thumb never obscures value */}
                <div className="rounded-2xl bg-[#070B14]/85 border border-white/[0.08] p-3.5 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono tabular-nums text-2xl font-bold text-white">
                        {symptomMeta.clamped}
                      </span>
                      <span className="text-xs text-slate-400">/ 10</span>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border ${
                          symptomMeta.tone === 'calm'
                            ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200'
                            : symptomMeta.tone === 'mild'
                              ? 'bg-cyan-500/12 border-cyan-400/30 text-cyan-200'
                              : 'bg-amber-500/14 border-amber-400/30 text-amber-200'
                        }`}
                      >
                        {symptomMeta.label}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {symptomMeta.referenceRange}
                      </p>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={intensity}
                    onChange={(e) => setIntensity(Number(e.target.value))}
                    aria-label="Symptom- oder Belastungsstärke von 0 bis 10"
                    className="w-full h-3 accent-emerald-400 cursor-pointer touch-manipulation"
                  />
                </div>

                {/* 1-Tap Context Chips */}
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Symptome und Zustand">
                  {SYMPTOM_QUICK_CHIPS.map((chip) => {
                    const active = selectedTags.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(chip)}
                        className={`min-h-[38px] px-3 rounded-xl text-[11px] font-medium border transition-colors touch-manipulation ${
                          active
                            ? 'bg-emerald-500/16 border-emerald-400/35 text-emerald-200'
                            : 'bg-white/[0.04] border-white/[0.08] text-slate-300 hover:bg-white/[0.08]'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>

                {/* Progressive Disclosure for optional note (text-base 16px = no iOS Safari zoom) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setNoteOpen((prev) => !prev)}
                    className="text-[11px] font-medium text-slate-400 hover:text-slate-200 flex items-center gap-1 min-h-[32px]"
                  >
                    {noteOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Optionale Kontext-Notiz hinzufügen</span>
                  </button>
                  {noteOpen && (
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="z. B. nach dem Aufstehen oder nach Kaffee…"
                      aria-label="Optionale Kontext-Notiz"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/50"
                    />
                  )}
                </div>
              </div>
            )}

            {/* PANEL 2: BLUTDRUCK & PULS (Smart-Default Steppers + Reference Range) */}
            {category === 'blood_pressure' && (
              <div className="rounded-2xl bg-[#070B14]/85 border border-white/[0.08] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white font-mono tabular-nums">
                    {systolic}/{diastolic}{' '}
                    <span className="text-[11px] font-normal text-slate-400">mmHg</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-white/[0.06] border border-white/[0.1] text-[10.5px] font-medium text-slate-200">
                    {bpStatus} · Ziel &lt; 120/80
                  </span>
                </div>

                {(
                  [
                    {
                      label: 'Systolisch (mmHg)',
                      val: systolic,
                      dec: () => setSystolic((v) => Math.max(80, v - 2)),
                      inc: () => setSystolic((v) => Math.min(200, v + 2)),
                    },
                    {
                      label: 'Diastolisch (mmHg)',
                      val: diastolic,
                      dec: () => setDiastolic((v) => Math.max(45, v - 2)),
                      inc: () => setDiastolic((v) => Math.min(130, v + 2)),
                    },
                    {
                      label: 'Ruhepuls (bpm)',
                      val: pulseBpm,
                      dec: () => setPulseBpm((v) => Math.max(40, v - 1)),
                      inc: () => setPulseBpm((v) => Math.min(150, v + 1)),
                    },
                  ] as const
                ).map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-300">{row.label}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={row.dec}
                        aria-label={`${row.label} verringern`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center touch-manipulation"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="w-12 text-center font-mono tabular-nums text-sm font-semibold text-white">
                        {row.val}
                      </span>
                      <button
                        type="button"
                        onClick={row.inc}
                        aria-label={`${row.label} erhöhen`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center touch-manipulation"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PANEL 3: WASSER (1-Tap Instant Log) */}
            {category === 'water' && (
              <div className="grid grid-cols-3 gap-2">
                {[200, 300, 500].map((ml) => (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => {
                      onSaveWater(ml);
                      onClose();
                    }}
                    className="min-h-[64px] rounded-2xl bg-cyan-500/14 hover:bg-cyan-500/24 border border-cyan-400/30 flex flex-col items-center justify-center gap-0.5 text-cyan-100 font-semibold transition-colors touch-manipulation"
                  >
                    <span className="font-mono tabular-nums text-base">+{ml} ml</span>
                    <span className="text-[10px] text-cyan-300/80">1-Tap sichern</span>
                  </button>
                ))}
              </div>
            )}

            {/* PANEL 4: GEWICHT (0.1 kg Stepper prefilled with last weight) */}
            {category === 'weight' && (
              <div className="rounded-2xl bg-[#070B14]/85 border border-white/[0.08] p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setWeightKg((v) => Math.max(35, Math.round((v - 0.1) * 10) / 10))}
                  aria-label="Gewicht um 0,1 kg verringern"
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-white flex items-center justify-center touch-manipulation"
                >
                  <Minus className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="text-center">
                  <p className="font-mono tabular-nums text-2xl font-bold text-white">
                    {weightKg.toFixed(1).replace('.', ',')}{' '}
                    <span className="text-xs font-normal text-slate-400">kg</span>
                  </p>
                  <p className="text-[10.5px] text-slate-400 mt-0.5">
                    Vorbelegt mit letztem Wert
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWeightKg((v) => Math.min(220, Math.round((v + 0.1) * 10) / 10))}
                  aria-label="Gewicht um 0,1 kg erhöhen"
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-white flex items-center justify-center touch-manipulation"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Primary Save Button (except instant 1-Tap Water panel) */}
            {category !== 'water' && (
              <button
                type="button"
                onClick={handleSaveCurrent}
                className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors touch-manipulation"
              >
                Speichern (mit 1-Tap Rückgängig)
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
