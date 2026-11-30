'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Clock, Mail, ShieldCheck, X } from 'lucide-react';
import type { ReminderSettings, SupplementItem } from '@/types/supplement';
import { SLOT_BY_ID } from '@/lib/supplement-engine';

interface EmailPreviewModalProps {
  open: boolean;
  onClose: () => void;
  settings: ReminderSettings;
  nextSupplement: SupplementItem | null;
  allSupplements: SupplementItem[];
  onConfirmTakenFromEmail: (id: string) => void;
}

export default function EmailPreviewModal({
  open,
  onClose,
  settings,
  nextSupplement,
  allSupplements,
  onConfirmTakenFromEmail,
}: EmailPreviewModalProps) {
  const featured = nextSupplement ?? allSupplements[0] ?? null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="email-preview-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-3"
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            className="w-full max-h-[88%] rounded-[28px] bg-[#0B1221] border border-white/[0.14] shadow-[0_28px_64px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
          >
            {/* Modal Chrome */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/[0.08] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
                <h2
                  id="email-preview-title"
                  className="font-display text-sm font-semibold text-white truncate"
                >
                  E-Mail-Vorschau (HTML-Template)
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="E-Mail-Vorschau schließen"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Email Client Preview */}
            <div className="flex-1 overflow-y-auto phone-scroll p-4 space-y-3">
              {/* Envelope Meta */}
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-3 text-xs space-y-1 text-slate-300">
                <p className="truncate">
                  <span className="text-slate-500">An:</span>{' '}
                  <span className="font-mono text-slate-200">
                    {settings.emailAddress || 'deine@email.de'}
                  </span>
                </p>
                <p className="truncate">
                  <span className="text-slate-500">Von:</span> Supplement Reminder &lt;plan@supplement-reminder.de&gt;
                </p>
                <p>
                  <span className="text-slate-500">Betreff:</span>{' '}
                  <strong className="text-white font-medium">
                    {featured
                      ? `Erinnerung ${featured.recommendedTime} Uhr: ${featured.name}`
                      : 'Dein täglicher Supplement-Zeitplan'}
                  </strong>
                </p>
              </div>

              {/* Rendered HTML Email Card */}
              <div className="rounded-2xl bg-[#070B14] border border-emerald-400/25 overflow-hidden shadow-lg">
                {/* Email Top Banner */}
                <div className="bg-gradient-to-r from-emerald-500/20 via-cyan-500/15 to-transparent px-4 py-4 border-b border-white/[0.08]">
                  <p className="text-[11px] font-medium text-emerald-300">
                    Supplement Reminder · Chronobiologie-Plan
                  </p>
                  <h3 className="font-display text-base font-bold text-white mt-1">
                    Zeit für deine nächste Einnahme
                  </h3>
                </div>

                <div className="p-4 space-y-4 text-xs leading-relaxed text-slate-300">
                  {featured ? (
                    <>
                      <div className="rounded-2xl bg-[#0F172A] border border-white/[0.09] p-3.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-cyan-300 font-mono tabular-nums">
                          <span>{SLOT_BY_ID[featured.timeSlot]?.label}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {featured.recommendedTime} Uhr
                          </span>
                        </div>
                        <p className="font-display text-sm font-semibold text-white mt-1.5">
                          {featured.name}
                        </p>
                        <p className="text-slate-400 mt-0.5">
                          {featured.brand} · {featured.dosagePerServing}
                        </p>
                        <p className="mt-2.5 text-slate-300 border-t border-white/[0.07] pt-2.5">
                          {featured.whyThisTime}
                        </p>
                      </div>

                      {/* One-Click Confirmation CTA inside Email */}
                      <button
                        type="button"
                        onClick={() => {
                          onConfirmTakenFromEmail(featured.id);
                          onClose();
                        }}
                        className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_8px_24px_-6px_rgba(16,185,129,0.7)]"
                      >
                        <Check className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
                        <span>Jetzt als eingenommen bestätigen</span>
                      </button>
                    </>
                  ) : (
                    <p>Derzeit sind keine Supplements im Tagesplan hinterlegt.</p>
                  )}

                  {/* Daily Schedule Recap */}
                  {allSupplements.length > 0 && (
                    <div className="pt-2 border-t border-white/[0.07] space-y-2">
                      <p className="text-[11px] font-medium text-slate-400">
                        Dein vollständiger Tagesplan
                      </p>
                      <div className="space-y-1.5">
                        {allSupplements.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="text-slate-200 truncate">{item.name}</span>
                            <span className="font-mono tabular-nums text-slate-400 shrink-0">
                              {item.recommendedTime} Uhr
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/[0.07] flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/80 shrink-0" aria-hidden="true" />
                    <span>
                      Snooze-Intervall: {settings.snoozeMinutes} Min. · Stille Stunden:{' '}
                      {settings.quietHoursEnabled
                        ? `${settings.quietHoursStart}–${settings.quietHoursEnd}`
                        : 'Aus'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
