'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Droplets,
  Dumbbell,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  SPORT_CATEGORY_LABELS,
  SPORT_INTENSITY_LABELS,
  calculateSportProgress,
  type SportCategory,
  type SportCompletedMap,
  type SportIntensity,
  type SportSessionItem,
} from '@/lib/sport-engine';

interface SportPlanCardProps {
  sessions: SportSessionItem[];
  completedToday: SportCompletedMap;
  onToggleSession: (id: string) => void;
  onAddSession: (params: {
    title: string;
    category: SportCategory;
    time: string;
    durationMin: number;
    intensity: SportIntensity;
  }) => void;
  onDeleteSession: (id: string) => void;
  onLogSportHydration: (amountMl: number, label: string) => void;
}

const CATEGORIES: SportCategory[] = ['kraft', 'ausdauer', 'hiit', 'mobilitaet'];
const INTENSITIES: SportIntensity[] = ['leicht', 'moderat', 'intensiv'];

export default function SportPlanCard({
  sessions,
  completedToday,
  onToggleSession,
  onAddSession,
  onDeleteSession,
  onLogSportHydration,
}: SportPlanCardProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SportCategory>('kraft');
  const [time, setTime] = useState('18:00');
  const [durationMin, setDurationMin] = useState('45');
  const [intensity, setIntensity] = useState<SportIntensity>('moderat');
  const [formError, setFormError] = useState<string | null>(null);

  const stats = calculateSportProgress(sessions, completedToday);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Bitte gib eine Trainingseinheit ein.');
      return;
    }
    onAddSession({
      title,
      category,
      time,
      durationMin: Number(durationMin) || 30,
      intensity,
    });
    setTitle('');
    setCategory('kraft');
    setTime('18:00');
    setDurationMin('45');
    setIntensity('moderat');
    setFormError(null);
    setComposerOpen(false);
  };

  return (
    <section
      aria-label="Sport und Training"
      className="rounded-[24px] bg-[#0C1524]/80 backdrop-blur-xl border border-sky-400/18 p-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(186,230,253,0.08)] space-y-3.5"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300/90">
            <Dumbbell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Bewegung &amp; Regeneration</span>
          </div>
          <h2 className="font-display text-base font-semibold text-slate-50 mt-0.5 tracking-tight">
            Sport &amp; Training
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono tabular-nums text-xs font-semibold text-emerald-300">
            {stats.completedCount}/{stats.totalCount}
          </span>
          <button
            type="button"
            onClick={() => {
              setComposerOpen((prev) => !prev);
              setFormError(null);
            }}
            aria-expanded={composerOpen}
            aria-label="Neue Sporteinheit hinzufügen"
            className="min-h-[38px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-cyan-200 flex items-center gap-1 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {composerOpen ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Schließen</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Neu</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Bar & Summary Metrics */}
      <div className="space-y-2">
        <div
          role="progressbar"
          aria-label="Sport Tagesfortschritt"
          aria-valuenow={stats.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/[0.06]"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
            initial={{ width: 0 }}
            animate={{ width: `${stats.percentage}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
          <span>
            Geplant: <strong className="text-slate-200">{stats.totalPlannedMinutes} Min.</strong>
          </span>
          <span className="text-cyan-300/90">
            Hydration-Bedarf +{stats.extraHydrationMl} ml
          </span>
        </div>
      </div>

      {/* Inline Workout Composer */}
      <AnimatePresence initial={false}>
        {composerOpen && (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl bg-[#070B14]/85 border border-cyan-400/25 p-3 space-y-2.5"
          >
            <div>
              <label
                htmlFor="sport-title"
                className="block text-[11px] font-medium text-slate-300 mb-1"
              >
                Trainingseinheit
              </label>
              <input
                id="sport-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Krafttraining Ganzkörper"
                className="w-full min-h-[42px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="sport-time"
                  className="block text-[11px] font-medium text-slate-300 mb-1"
                >
                  Uhrzeit
                </label>
                <input
                  id="sport-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-slate-950 border border-white/[0.12] px-2.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="sport-duration"
                  className="block text-[11px] font-medium text-slate-300 mb-1"
                >
                  Dauer (Min.)
                </label>
                <input
                  id="sport-duration"
                  type="number"
                  min={5}
                  max={240}
                  step={5}
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-slate-950 border border-white/[0.12] px-3 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-slate-300">Kategorie</span>
              <div className="grid grid-cols-4 gap-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={category === cat}
                    className={`min-h-[36px] rounded-xl text-[11px] font-medium border transition-colors whitespace-nowrap ${
                      category === cat
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-semibold'
                        : 'bg-slate-950 border-white/[0.08] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {SPORT_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-slate-300">Intensität</span>
              <div className="grid grid-cols-3 gap-1.5">
                {INTENSITIES.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setIntensity(lvl)}
                    aria-pressed={intensity === lvl}
                    className={`min-h-[36px] rounded-xl text-[11px] font-medium border transition-colors whitespace-nowrap ${
                      intensity === lvl
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-semibold'
                        : 'bg-slate-950 border-white/[0.08] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {SPORT_INTENSITY_LABELS[lvl]}
                  </button>
                ))}
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-[11px] text-amber-300">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              Training einplanen
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Workout List */}
      {sessions.length === 0 ? (
        <p className="text-xs text-slate-400 leading-relaxed py-1">
          Heute noch kein Sport eingeplant. Tippe auf „Neu“, um eine Einheit hinzuzufügen.
        </p>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => {
            const isDone = Boolean(completedToday[session.id]);

            return (
              <div
                key={session.id}
                tabIndex={0}
                className={`group rounded-2xl border p-3 transition-colors space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                  isDone
                    ? 'bg-emerald-500/[0.09] border-emerald-400/25'
                    : 'bg-[#070B14]/70 border-white/[0.07] hover:border-cyan-400/25'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleSession(session.id)}
                    aria-pressed={isDone}
                    aria-label={`${session.title} als absolviert markieren`}
                    className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      isDone
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.12] text-slate-400'
                    }`}
                  >
                    <Check className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isDone ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {session.title}
                      </p>
                      <span className="font-mono tabular-nums text-[11px] text-cyan-300 shrink-0">
                        {session.time}
                      </span>
                    </div>

                    <div className="grid grid-rows-[0fr] opacity-0 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 transition-all duration-300 ease-out">
                      <div className="overflow-hidden">
                        <p className="text-[11px] text-cyan-200/85 font-mono tabular-nums pt-0.5 truncate">
                          Training · {session.durationMin} Min. · +{session.hydrationBonusMl} ml ·{' '}
                          {SPORT_CATEGORY_LABELS[session.category]} ({SPORT_INTENSITY_LABELS[session.intensity]})
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label={`${session.title} entfernen`}
                    className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-300 hover:bg-white/[0.06] shrink-0 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Supplement synergy & 1-tap post-workout water trigger */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <p className="text-[11px] text-slate-400 leading-snug line-clamp-2 flex-1">
                    {session.supplementNote}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onLogSportHydration(
                        session.hydrationBonusMl,
                        `Sport: ${session.title}`
                      )
                    }
                    aria-label={`${session.hydrationBonusMl} Milliliter Sport-Wasser für ${session.title} hinzufügen`}
                    className="min-h-[34px] px-2.5 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-400/25 text-[11px] font-mono tabular-nums font-medium text-cyan-200 flex items-center gap-1 shrink-0 transition-colors whitespace-nowrap"
                  >
                    <Droplets className="h-3 w-3 text-cyan-300" aria-hidden="true" />
                    <span>+{session.hydrationBonusMl} ml</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
