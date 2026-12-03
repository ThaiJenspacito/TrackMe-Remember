'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { SupplementItem } from '@/types/supplement';
import type { MorningRoutineItem } from '@/lib/wellness-engine';
import type { SportSessionItem } from '@/lib/sport-engine';
import {
  buildCalendarSyncItems,
  buildIcsCalendarFileContent,
  type CalendarSyncEventItem,
} from '@/lib/google-calendar-sync';

interface GoogleCalendarSyncCardProps {
  dateKey: string;
  supplements: SupplementItem[];
  takenToday: Record<string, string>;
  routines: MorningRoutineItem[];
  routinesCompletedToday: Record<string, string>;
  sportSessions: SportSessionItem[];
  sportCompletedToday: Record<string, string>;
  leadTimeMinutes: number;
  googleUserDisplay: string | null;
  onRequestGoogleSignIn: () => void;
}

export default function GoogleCalendarSyncCard({
  dateKey,
  supplements,
  takenToday,
  routines,
  routinesCompletedToday,
  sportSessions,
  sportCompletedToday,
  leadTimeMinutes,
  googleUserDisplay,
  onRequestGoogleSignIn,
}: GoogleCalendarSyncCardProps) {
  const [syncedIds, setSyncedIds] = useState<Record<string, boolean>>({});
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'supplement' | 'routine' | 'sport'>('all');

  const allItems = useMemo(
    () =>
      buildCalendarSyncItems({
        dateKey,
        supplements,
        takenToday,
        routines,
        routinesCompletedToday,
        sportSessions,
        sportCompletedToday,
        leadTimeMinutes,
      }),
    [
      dateKey,
      supplements,
      takenToday,
      routines,
      routinesCompletedToday,
      sportSessions,
      sportCompletedToday,
      leadTimeMinutes,
    ]
  );

  const visibleItems = useMemo(
    () =>
      activeFilter === 'all'
        ? allItems
        : allItems.filter((item) => item.category === activeFilter),
    [allItems, activeFilter]
  );

  const handleDownloadIcsForGoogleCalendar = () => {
    const icsContent = buildIcsCalendarFileContent(dateKey, allItems);
    const blob = new Blob([icsContent], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `health-planner-google-kalender-${dateKey}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    const nextSynced: Record<string, boolean> = {};
    for (const item of allItems) {
      nextSynced[item.id] = true;
    }
    setSyncedIds(nextSynced);
    setSyncFeedback(
      `${allItems.length} Termine & Erinnerungen (${leadTimeMinutes} Min. Vorlauf) als Google-Kalender-Paket (.ics) synchronisiert.`
    );
  };

  const handleMarkSingleItemSynced = (item: CalendarSyncEventItem) => {
    setSyncedIds((prev) => ({ ...prev, [item.id]: true }));
    setSyncFeedback(`Termin „${item.title}“ (${item.timeHHMM} Uhr) für Google Kalender vorbereitet.`);
  };

  return (
    <section
      aria-label="Google Kalender und Erinnerungen Synchronisierung"
      className="rounded-3xl bg-[#0D1424]/90 backdrop-blur-xl border border-sky-400/22 p-4 space-y-3.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-9 w-9 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
            <Calendar className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300 block">
              Google Kalender &amp; Tasks
            </span>
            <h3 className="font-display text-sm font-bold text-white whitespace-nowrap">
              Kalender &amp; Erinnerungen
            </h3>
          </div>
        </div>

        {googleUserDisplay ? (
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/14 border border-emerald-400/30 text-[10.5px] font-semibold text-emerald-200 truncate max-w-[130px]">
            {googleUserDisplay}
          </span>
        ) : (
          <button
            type="button"
            onClick={onRequestGoogleSignIn}
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.14] text-[11px] font-semibold text-white flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Google Login</span>
          </button>
        )}
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        Synchronisiere alle heutigen Einnahmezeiten, Morgenroutinen und Sport-Einheiten inklusive{' '}
        <strong className="text-sky-200 font-semibold">
          {leadTimeMinutes} Min. Vorab-Erinnerung
        </strong>{' '}
        direkt mit deinem Google Kalender.
      </p>

      {/* Primary Action Bar: Sync All to Google Calendar (.ics with VALARM) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDownloadIcsForGoogleCalendar}
          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Alle {allItems.length} Termine &amp; Erinnerungen syncen (.ics)</span>
        </button>
      </div>

      {syncFeedback && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/12 border border-emerald-400/30 px-3 py-2 text-[11px] text-emerald-200 flex items-center gap-2"
        >
          <CalendarCheck2 className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
          <span>{syncFeedback}</span>
        </div>
      )}

      {/* Filter Pills */}
      <div className="grid grid-cols-4 gap-1">
        {(
          [
            { id: 'all', label: `Alle (${allItems.length})` },
            {
              id: 'supplement',
              label: `Supp (${allItems.filter((i) => i.category === 'supplement').length})`,
            },
            {
              id: 'routine',
              label: `Routine (${allItems.filter((i) => i.category === 'routine').length})`,
            },
            {
              id: 'sport',
              label: `Sport (${allItems.filter((i) => i.category === 'sport').length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`min-h-[30px] px-1.5 py-1 rounded-xl text-[10.5px] font-semibold whitespace-nowrap text-center transition-colors ${
              activeFilter === tab.id
                ? 'bg-sky-500/20 border border-sky-400/40 text-sky-200'
                : 'bg-white/[0.04] border border-white/[0.08] text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Event List with direct Google Calendar Web Template links */}
      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
        {visibleItems.map((item) => {
          const isSynced = Boolean(syncedIds[item.id]);
          return (
            <div
              key={item.id}
              tabIndex={0}
              className="group rounded-2xl bg-[#090F1C]/85 hover:bg-[#0D1628]/95 border border-white/[0.08] hover:border-sky-400/25 px-3 py-2 flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="font-mono tabular-nums text-[11px] font-bold text-sky-300 bg-sky-500/12 border border-sky-400/25 px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {item.timeHHMM}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-100 truncate">
                    {item.title}
                  </p>
                  <div className="grid grid-rows-[0fr] opacity-0 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 transition-all duration-300 ease-out">
                    <div className="overflow-hidden">
                      <p className="text-[10.5px] text-sky-200/85 truncate pt-0.5 font-mono tabular-nums">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <a
                href={item.googleCalendarTemplateUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleMarkSingleItemSynced(item)}
                aria-label={`${item.title} um ${item.timeHHMM} Uhr in Google Kalender eintragen`}
                className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-[10.5px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                  isSynced
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-white/[0.05] hover:bg-sky-500/18 border-white/[0.1] text-sky-200'
                }`}
              >
                {isSynced ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Gesynct</span>
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    <span>Kalender</span>
                  </>
                )}
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
