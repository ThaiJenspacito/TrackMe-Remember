'use client';

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import type { SupplementItem } from '@/types/supplement';
import { SLOT_BY_ID } from '@/lib/supplement-engine';

interface BioProgressRing3DProps {
  takenCount: number;
  totalCount: number;
  percentage: number;
  nextDue: SupplementItem | null;
  synergyCount: number;
  resolvedConflictCount: number;
  onQuickTakeNext?: (id: string) => void;
}

export default function BioProgressRing3D({
  takenCount,
  totalCount,
  percentage,
  nextDue,
  synergyCount,
  resolvedConflictCount,
  onQuickTakeNext,
}: BioProgressRing3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });

  const size = 196;
  const strokeWidth = 13;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  // Tip position for subtle glowing bio-particle marker on the arc
  const angleRad = ((clampedPct / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = size / 2 + radius * Math.cos(angleRad);
  const tipY = size / 2 + radius * Math.sin(angleRad);

  const updateTiltFromClient = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 14;
    const rotateX = (0.5 - y) * 14;
    setTilt({
      rotateX: Math.max(-9, Math.min(9, rotateX)),
      rotateY: Math.max(-9, Math.min(9, rotateY)),
      glareX: Math.round(x * 100),
      glareY: Math.round(y * 100),
    });
  };

  const resetTilt = () => setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });

  const isComplete = totalCount > 0 && takenCount === totalCount;

  return (
    <section
      aria-label="Tagesfortschritt"
      className="perspective-1000 w-full"
    >
      <div
        ref={containerRef}
        onMouseMove={(e) => updateTiltFromClient(e.clientX, e.clientY)}
        onMouseLeave={resetTilt}
        onTouchMove={(e) => {
          if (e.touches[0]) {
            updateTiltFromClient(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchEnd={resetTilt}
        style={{
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="preserve-3d relative rounded-[28px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-5 shadow-[0_24px_50px_-18px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden"
      >
        {/* Dynamic Specular Light Glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[28px] transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(6, 182, 212, 0.16), rgba(16, 185, 129, 0.05) 36%, transparent 68%)`,
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* 3D Layered Bio-Ring */}
          <div
            className="relative flex items-center justify-center"
            style={{ width: size, height: size, transform: 'translateZ(24px)' }}
          >
            {/* Outer Spatial Depth Halo */}
            <div
              aria-hidden="true"
              className="absolute inset-3 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.22),rgba(6,182,212,0.08)_55%,transparent_72%)] blur-xl"
            />

            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="overflow-visible drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
              role="img"
              aria-label={`Tagesfortschritt ${clampedPct} Prozent, ${takenCount} von ${totalCount} Supplements eingenommen`}
            >
              <defs>
                <linearGradient id="bioRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="55%" stopColor="#06B6D4" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
                <filter id="ringGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Outer Precision Chronobiology Dial Ticks */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius + 12}
                fill="none"
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="1"
                strokeDasharray="2 7"
              />

              {/* Deep Recessed Track */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(15, 23, 42, 0.9)"
                strokeWidth={strokeWidth + 4}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(148, 163, 184, 0.14)"
                strokeWidth={strokeWidth}
              />

              {/* Animated Spatial Progress Arc */}
              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="url(#bioRingGradient)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset }}
                transition={{ type: 'spring', stiffness: 75, damping: 16 }}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                filter="url(#ringGlow)"
              />

              {/* Luminous Orbital Bio-Particle at Progress Tip */}
              {clampedPct > 0 && (
                <motion.circle
                  cx={tipX}
                  cy={tipY}
                  r="5.5"
                  fill="#ECFDF5"
                  filter="url(#ringGlow)"
                  initial={false}
                  animate={{ cx: tipX, cy: tipY }}
                  transition={{ type: 'spring', stiffness: 75, damping: 16 }}
                />
              )}
            </svg>

            {/* Raised Inner Frosted Glass Core */}
            <div
              style={{ transform: 'translateZ(30px)' }}
              className="absolute inset-[29px] rounded-full bg-gradient-to-b from-[#131E34]/90 to-[#090F1D]/95 border border-white/[0.11] shadow-[inset_0_2px_10px_rgba(255,255,255,0.08),0_12px_28px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center text-center px-3"
            >
              <span className="text-[11px] font-medium text-slate-400 tracking-wide">
                Bio-Tagesziel
              </span>
              <motion.span
                key={clampedPct}
                initial={{ scale: 0.92, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="font-display text-[36px] leading-none font-bold tracking-tight text-white font-mono tabular-nums mt-1"
              >
                {clampedPct}%
              </motion.span>
              <span className="mt-1.5 text-[11px] font-mono tabular-nums text-emerald-300/95 whitespace-nowrap">
                {takenCount} von {totalCount} aktiv
              </span>
            </div>
          </div>

          {/* Next Action Strip / Completion Confirmation */}
          <div className="mt-4 w-full">
            {isComplete ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-400/25 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Alle heutigen Supplements optimal eingenommen</span>
              </div>
            ) : nextDue ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Nächste Einnahme ·{' '}
                      <span className="font-mono tabular-nums text-cyan-300">
                        {nextDue.recommendedTime} Uhr
                      </span>
                    </span>
                  </p>
                  <p className="text-sm font-medium text-slate-100 truncate mt-0.5">
                    {nextDue.name}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {SLOT_BY_ID[nextDue.timeSlot]?.label}
                  </p>
                </div>
                {onQuickTakeNext && (
                  <button
                    type="button"
                    onClick={() => onQuickTakeNext(nextDue.id)}
                    className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.97] text-slate-950 font-semibold text-xs transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                  >
                    Abhaken
                  </button>
                )}
              </div>
            ) : (
              <p className="text-center text-xs text-slate-400">
                Füge dein erstes Supplement über den Scan-Button hinzu.
              </p>
            )}
          </div>

          {/* Clean Unboxed Chronobiology Metadata Bar */}
          <div className="mt-3.5 pt-3 border-t border-white/[0.07] w-full flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums text-slate-200">{synergyCount}</span>{' '}
              Synergien gebündelt
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums text-slate-200">
                {resolvedConflictCount}
              </span>{' '}
              Konflikte getrennt
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
