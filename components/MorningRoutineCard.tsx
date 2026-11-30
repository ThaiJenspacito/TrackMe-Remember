'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Sunrise, Trash2, X } from 'lucide-react';
import {
  calculateRoutineProgress,
  type MorningRoutineItem,
  type RoutineCompletedMap,
} from '@/lib/wellness-engine';

interface MorningRoutineCardProps {
  routines: MorningRoutineItem[];
  completedToday: RoutineCompletedMap;
  onToggleRoutine: (id: string) => void;
  onAddRoutine: (title: string, time: string, note: string) => void;
  onDeleteRoutine: (id: string) => void;
}

export default function MorningRoutineCard({
  routines,
  completedToday,
  onToggleRoutine,
  onAddRoutine,
  onDeleteRoutine,
}: MorningRoutineCardProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('07:15');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const progress = calculateRoutineProgress(routines, completedToday);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Bitte gib einen Titel für deine Morgenroutine ein.');
      return;
    }
    setFormError(null);
    onAddRoutine(title.trim(), time, note.trim());
    setTitle('');
    setTime('07:15');
    setNote('');
    setComposerOpen(false);
  };

  return (
    <section
      aria-label="Morgenroutinen"
      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Sunrise className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Zirkadianer Tagesstart</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
            Morgenroutinen
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
            {progress.completedCount}/{progress.totalCount}
          </span>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setComposerOpen((prev) => !prev);
            }}
            aria-expanded={composerOpen}
            aria-label={composerOpen ? 'Formular schließen' : 'Neue Morgenroutine hinzufügen'}
            className="min-h-[40px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.1] text-xs font-medium text-slate-100 flex items-center gap-1 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {composerOpen ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Abbrechen</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Neu</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Animated Progress Strip */}
      <div
        role="progressbar"
        aria-label="Morgenroutinen Fortschritt"
        aria-valuenow={progress.percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-2 w-full rounded-full bg-slate-900/90 border border-white/[0.08] overflow-hidden"
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.max(0.02, progress.percentage / 100) }}
          transition={{ type: 'spring', stiffness: 100, damping: 18 }}
          style={{ transformOrigin: 'left center' }}
          className="h-full w-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400"
        />
      </div>

      {/* Inline Add Routine Form */}
      <AnimatePresence initial={false}>
        {composerOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleSubmit}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-2xl bg-[#070B14]/80 border border-white/[0.09] p-3 space-y-2.5">
              {formError && (
                <p className="text-xs text-amber-300" role="alert">
                  {formError}
                </p>
              )}
              <div className="grid grid-cols-[1fr_92px] gap-2">
                <div>
                  <label htmlFor="routine-title" className="block text-[11px] text-slate-400 mb-1">
                    Routine
                  </label>
                  <input
                    id="routine-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="z. B. 10 Min. Dehnen"
                    className="w-full min-h-[42px] rounded-xl bg-[#0D1424] border border-white/[0.12] px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label htmlFor="routine-time" className="block text-[11px] text-slate-400 mb-1">
                    Uhrzeit
                  </label>
                  <input
                    id="routine-time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[#0D1424] border border-white/[0.12] px-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="routine-note" className="block text-[11px] text-slate-400 mb-1">
                  Kurzer Effekt (optional)
                </label>
                <input
                  id="routine-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="z. B. Aktiviert Kreislauf am Morgen"
                  className="w-full min-h-[40px] rounded-xl bg-[#0D1424] border border-white/[0.12] px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
              >
                Routine speichern
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Routine Checklist */}
      <div className="mt-3.5 space-y-2">
        {routines.length === 0 ? (
          <p className="text-xs text-slate-400 py-2 text-center">
            Noch keine Morgenroutinen angelegt.
          </p>
        ) : (
          routines.map((routine) => {
            const done = Boolean(completedToday[routine.id]);
            return (
              <div
                key={routine.id}
                className={`rounded-2xl border px-3 py-2.5 flex items-center gap-2.5 transition-colors ${
                  done
                    ? 'bg-emerald-500/[0.1] border-emerald-400/30'
                    : 'bg-[#070B14]/65 border-white/[0.07]'
                }`}
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onToggleRoutine(routine.id)}
                  aria-pressed={done}
                  aria-label={
                    done
                      ? `${routine.title} als offen markieren`
                      : `${routine.title} als erledigt markieren`
                  }
                  className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    done
                      ? 'bg-emerald-500 text-slate-950 shadow-[0_0_16px_-4px_rgba(16,185,129,0.7)]'
                      : 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-slate-400'
                  }`}
                >
                  <Check
                    className={`h-4 w-4 transition-transform ${
                      done ? 'scale-105 stroke-[2.6]' : 'opacity-40'
                    }`}
                    aria-hidden="true"
                  />
                </motion.button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs font-semibold leading-snug truncate ${
                        done ? 'text-emerald-100 line-through decoration-emerald-400/60' : 'text-slate-100'
                      }`}
                    >
                      {routine.title}
                    </p>
                    <span className="font-mono tabular-nums text-[11px] text-cyan-300/90 shrink-0 whitespace-nowrap">
                      {routine.time}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug truncate mt-0.5">
                    {routine.note}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteRoutine(routine.id)}
                  aria-label={`${routine.title} entfernen`}
                  className="min-h-[36px] min-w-[36px] rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
