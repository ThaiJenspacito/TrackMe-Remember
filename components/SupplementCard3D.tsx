'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  Pill,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { SupplementItem } from '@/types/supplement';
import { SLOT_BY_ID, formatDaysOfWeekDE } from '@/lib/supplement-engine';

interface SupplementCard3DProps {
  item: SupplementItem;
  takenAt?: string;
  onToggleTaken: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function SupplementCard3D({
  item,
  takenAt,
  onToggleTaken,
  onDelete,
}: SupplementCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({
    rotateX: 0,
    rotateY: 0,
    glareX: 50,
    glareY: 20,
    active: false,
  });
  const [whyOpen, setWhyOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isTaken = Boolean(takenAt);
  const slot = SLOT_BY_ID[item.timeSlot];

  const handlePointer = (clientX: number, clientY: number) => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width;
    const py = (clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 14;
    const rotateX = (0.5 - py) * 12;
    setTilt({
      rotateX: Math.max(-8, Math.min(8, rotateX)),
      rotateY: Math.max(-8, Math.min(8, rotateY)),
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
      active: true,
    });
  };

  const resetPointer = () => {
    setTilt((prev) => ({ ...prev, rotateX: 0, rotateY: 0, active: false }));
  };

  const glareColor =
    item.accentTone === 'amber'
      ? 'rgba(245, 158, 11, 0.16)'
      : item.accentTone === 'cyan'
        ? 'rgba(6, 182, 212, 0.17)'
        : 'rgba(16, 185, 129, 0.17)';

  const IconComp = item.dosageForm === 'Tropfen' ? Droplets : Pill;

  return (
    <article className="perspective-1000 w-full">
      <div
        ref={cardRef}
        onMouseMove={(e) => handlePointer(e.clientX, e.clientY)}
        onMouseLeave={resetPointer}
        onTouchMove={(e) => {
          if (e.touches[0]) {
            handlePointer(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchEnd={resetPointer}
        style={{
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          transition: tilt.active
            ? 'transform 90ms ease-out'
            : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`preserve-3d relative rounded-[24px] backdrop-blur-xl border p-4 shadow-[0_18px_38px_-16px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors duration-200 ${
          isTaken
            ? 'bg-emerald-950/35 border-emerald-400/30'
            : 'bg-[#0F172A]/72 border-white/[0.09] hover:border-white/[0.16]'
        }`}
      >
        {/* Dynamic Specular Glare Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[24px] transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0.45,
            background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, ${glareColor}, transparent 62%)`,
          }}
        />

        <div className="relative z-10">
          {/* Card Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                style={{ transform: 'translateZ(18px)' }}
                className={`h-11 w-11 rounded-2xl shrink-0 flex items-center justify-center border shadow-inner ${
                  isTaken
                    ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-300'
                    : item.accentTone === 'amber'
                      ? 'bg-amber-500/12 border-amber-400/25 text-amber-300'
                      : item.accentTone === 'cyan'
                        ? 'bg-cyan-500/12 border-cyan-400/25 text-cyan-300'
                        : 'bg-emerald-500/12 border-emerald-400/25 text-emerald-300'
                }`}
              >
                <IconComp className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1 overflow-hidden">
                <h3
                  lang="de"
                  className={`font-display text-[15px] font-semibold leading-snug tracking-tight break-words hyphens-auto ${
                    isTaken ? 'text-emerald-100' : 'text-slate-50'
                  }`}
                >
                  {item.name}
                </h3>
                {/* Clean Zero-Pill Metadata Line */}
                <p className="mt-1 text-xs text-slate-400 leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span>{item.brand}</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{item.dosageForm}</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-cyan-300/95 whitespace-nowrap">
                    {item.recommendedTime} Uhr
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="font-mono text-emerald-300/90 whitespace-nowrap">
                    {formatDaysOfWeekDE(item.daysOfWeek)}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-slate-300/90 font-mono tabular-nums">
                  {item.dosagePerServing}
                </p>
              </div>
            </div>

            {/* Tactile Check-Off Action */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onToggleTaken(item.id)}
              aria-pressed={isTaken}
              aria-label={
                isTaken
                  ? `${item.name} als nicht eingenommen markieren`
                  : `${item.name} als eingenommen markieren`
              }
              style={{ transform: 'translateZ(22px)' }}
              className={`min-h-[44px] px-2.5 rounded-2xl font-medium text-[11px] flex items-center gap-1 shrink-0 whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isTaken
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-[0_0_24px_-4px_rgba(16,185,129,0.75)]'
                  : 'bg-white/[0.07] hover:bg-white/[0.13] text-slate-100 border border-white/[0.12]'
              }`}
            >
              <Check
                className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                  isTaken ? 'scale-110 stroke-[2.6]' : 'opacity-75'
                }`}
                aria-hidden="true"
              />
              <span>{isTaken ? 'Eingenommen' : 'Abhaken'}</span>
            </motion.button>
          </div>

          {/* Conflict Resolution Inline Notice (if shifted) */}
          {item.conflictResolution && (
            <div className="mt-3 rounded-2xl bg-amber-500/[0.08] border border-amber-400/25 px-3 py-2 flex items-start gap-2 text-xs text-amber-200/95 leading-relaxed">
              <AlertTriangle
                className="h-4 w-4 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{item.conflictResolution.summary}</span>
            </div>
          )}

          {/* Action / Transparency Disclosure Footer */}
          <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setWhyOpen((prev) => !prev)}
              aria-expanded={whyOpen}
              className="min-h-[40px] -ml-1 px-2 rounded-xl text-xs font-medium text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10 flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Warum diese Uhrzeit?</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  whyOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDetailsOpen((prev) => !prev)}
                aria-expanded={detailsOpen}
                className="min-h-[40px] px-2.5 rounded-xl text-xs text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                {detailsOpen ? 'Weniger' : 'Wirkstoffe'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`${item.name} entfernen`}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Expandable KI-Begründung ("Warum diese Uhrzeit?") */}
          <AnimatePresence initial={false}>
            {whyOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-2.5 rounded-2xl bg-[#070B14]/70 border border-white/[0.07] p-3.5 space-y-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Zeitfenster: {slot?.label}</span>
                    <span className="font-mono tabular-nums text-cyan-300">
                      {slot?.windowRange}
                    </span>
                  </div>
                  <p className="text-slate-200">{item.whyThisTime}</p>

                  {item.synergies.length > 0 && (
                    <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                      {item.synergies.map((syn, idx) => (
                        <div
                          key={`${syn.withSupplementName}-${idx}`}
                          className="flex items-start gap-2 text-emerald-300/95"
                        >
                          <Sparkles
                            className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-semibold">{syn.withSupplementName}:</strong>{' '}
                            {syn.benefit}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expandable Ingredients & Additives */}
          <AnimatePresence initial={false}>
            {detailsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-2.5 rounded-2xl bg-[#070B14]/65 border border-white/[0.07] p-3.5 space-y-2.5 text-xs">
                  <p className="text-slate-300 leading-relaxed">{item.servingInstruction}</p>
                  {item.ingredients.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                      {item.ingredients.map((ing, idx) => (
                        <div
                          key={`${ing.name}-${idx}`}
                          className="flex items-center justify-between gap-2 text-slate-200"
                        >
                          <span className="truncate">{ing.name}</span>
                          <span className="font-mono tabular-nums text-slate-300 shrink-0">
                            {ing.amount}
                            {ing.nrvPercent ? ` (${ing.nrvPercent})` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {item.additives.length > 0 && (
                    <p className="pt-2 border-t border-white/[0.06] text-[11px] text-slate-400 leading-relaxed">
                      Zusatzstoffe: {item.additives.join(' · ')}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  );
}
