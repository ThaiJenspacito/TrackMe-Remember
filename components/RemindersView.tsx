'use client';

import React from 'react';
import {
  Bell,
  Clock,
  Mail,
  Moon,
  Send,
  Smartphone,
  Vibrate,
} from 'lucide-react';
import type {
  NotificationPlatformStyle,
  ReminderSettings,
  SnoozeMinutes,
  SupplementItem,
} from '@/types/supplement';
import { SLOT_BY_ID, formatDaysOfWeekDE } from '@/lib/supplement-engine';

interface RemindersViewProps {
  settings: ReminderSettings;
  supplements: SupplementItem[];
  onUpdateSettings: (patch: Partial<ReminderSettings>) => void;
  onToggleSupplementReminder: (id: string) => void;
  onTriggerTestPush: () => void;
  onOpenEmailPreview: () => void;
  onTestHaptics: () => void;
  statusFeedback?: string | null;
  backupSlot?: React.ReactNode;
}

const SNOOZE_OPTIONS: SnoozeMinutes[] = [10, 15, 30];

export default function RemindersView({
  settings,
  supplements,
  onUpdateSettings,
  onToggleSupplementReminder,
  onTriggerTestPush,
  onOpenEmailPreview,
  onTestHaptics,
  statusFeedback,
  backupSlot,
}: RemindersViewProps) {
  return (
    <div className="space-y-4 pb-28">
      {/* Header */}
      <header className="px-1">
        <p className="text-xs text-cyan-300/90 font-medium">
          Push, E-Mail &amp; Google Drive Backup
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white mt-0.5 text-balance">
          Erinnerungen &amp; Backup
        </h1>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
          Steuere Push- und E-Mail-Benachrichtigungen, stille Stunden sowie deine Google-Drive-Datensicherung.
        </p>
      </header>

      {/* Live Feedback Notice */}
      {statusFeedback && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/12 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-200"
        >
          {statusFeedback}
        </div>
      )}

      {/* Google Drive Backup & Restore Import Slot */}
      {backupSlot}

      {/* Live Preview & Test Triggers */}
      <section
        aria-label="Live-Vorschau und Test-Trigger"
        className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-white">
            Live-Vorschau &amp; Test
          </h2>
          {/* iOS / Android Preview Switcher */}
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-900/90 border border-white/[0.08]">
            {(['ios', 'android'] as NotificationPlatformStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => onUpdateSettings({ platformStyle: style })}
                aria-pressed={settings.platformStyle === style}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                  settings.platformStyle === style
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {style === 'ios' ? 'iOS' : 'Android'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onTriggerTestPush}
            className="min-h-[46px] px-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shadow-[0_10px_24px_-8px_rgba(16,185,129,0.75)]"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Test-Push senden</span>
          </button>

          <button
            type="button"
            onClick={onOpenEmailPreview}
            className="min-h-[46px] px-3 rounded-2xl bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.98] text-slate-100 font-semibold text-xs border border-white/[0.12] flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>E-Mail-Vorschau</span>
          </button>
        </div>
      </section>

      {/* Channel Configuration */}
      <section
        aria-label="Benachrichtigungskanäle"
        className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-4"
      >
        <h2 className="font-display text-sm font-semibold text-white">Kanäle</h2>

        {/* Push Toggle */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Smartphone className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100">
                Push-Benachrichtigung (iOS &amp; Android)
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Direkte Erinnerung mit Schnellaktionen auf dem Sperrbildschirm.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.pushEnabled}
            aria-label="Push-Benachrichtigungen umschalten"
            onClick={() => onUpdateSettings({ pushEnabled: !settings.pushEnabled })}
            className={`relative h-7 w-12 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              settings.pushEnabled ? 'bg-emerald-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.pushEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Email Toggle & Address */}
        <div className="pt-3 border-t border-white/[0.07] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Mail className="h-4.5 w-4.5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">E-Mail-Erinnerung</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Tagesplan &amp; One-Click-Bestätigung direkt im Postfach.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.emailEnabled}
              aria-label="E-Mail-Erinnerungen umschalten"
              onClick={() => onUpdateSettings({ emailEnabled: !settings.emailEnabled })}
              className={`relative h-7 w-12 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                settings.emailEnabled ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.emailEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <label
              htmlFor="reminder-email"
              className="block text-[11px] font-medium text-slate-400 mb-1.5"
            >
              E-Mail-Adresse für Erinnerungen
            </label>
            <input
              id="reminder-email"
              type="email"
              value={settings.emailAddress}
              onChange={(e) => onUpdateSettings({ emailAddress: e.target.value })}
              placeholder="name@beispiel.de"
              className="w-full min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3.5 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        {/* Haptic Feedback (Vibration) Toggle & Test */}
        <div className="pt-3 border-t border-white/[0.07] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Vibrate className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">
                  Haptisches Feedback (Vibration)
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Sanfte Vibration bei bestätigter Supplement-Einnahme und abgeschlossener Morgenroutine.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              aria-label="Haptisches Feedback umschalten"
              onClick={() =>
                onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })
              }
              className={`relative h-7 w-12 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                settings.hapticsEnabled ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.hapticsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={onTestHaptics}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] border border-white/[0.1] text-xs font-medium text-slate-200 flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Vibrate className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Vibration testen</span>
          </button>
        </div>
      </section>

      {/* Snooze & Quiet Hours */}
      <section
        aria-label="Snooze und Stille Stunden"
        className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-4"
      >
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-2">
            <Clock className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Snooze-Intervall</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SNOOZE_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onUpdateSettings({ snoozeMinutes: mins })}
                aria-pressed={settings.snoozeMinutes === mins}
                className={`min-h-[42px] rounded-xl text-xs font-mono tabular-nums font-medium border transition-all whitespace-nowrap ${
                  settings.snoozeMinutes === mins
                    ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-200 font-semibold'
                    : 'bg-[#070B14]/70 border-white/[0.08] text-slate-300 hover:border-white/[0.18]'
                }`}
              >
                {mins} Min.
              </button>
            ))}
          </div>
        </div>

        {/* Quiet Hours */}
        <div className="pt-3 border-t border-white/[0.07] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span className="text-xs font-semibold text-white">Stille Stunden</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.quietHoursEnabled}
              aria-label="Stille Stunden umschalten"
              onClick={() =>
                onUpdateSettings({ quietHoursEnabled: !settings.quietHoursEnabled })
              }
              className={`relative h-7 w-12 rounded-full transition-colors shrink-0 ${
                settings.quietHoursEnabled ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.quietHoursEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.quietHoursEnabled && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="quiet-start"
                  className="block text-[11px] text-slate-400 mb-1"
                >
                  Beginn
                </label>
                <input
                  id="quiet-start"
                  type="time"
                  value={settings.quietHoursStart}
                  onChange={(e) => onUpdateSettings({ quietHoursStart: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label
                  htmlFor="quiet-end"
                  className="block text-[11px] text-slate-400 mb-1"
                >
                  Ende
                </label>
                <input
                  id="quiet-end"
                  type="time"
                  value={settings.quietHoursEnd}
                  onChange={(e) => onUpdateSettings({ quietHoursEnd: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Per-Supplement Switches */}
      <section
        aria-label="Individuelle Schalter pro Supplement"
        className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-white/[0.1] p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-white">
            Pro Supplement &amp; Zeitfenster
          </h2>
        </div>

        <div className="divide-y divide-white/[0.07]">
          {supplements.map((item) => (
            <div
              key={item.id}
              className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100 truncate">{item.name}</p>
                <p className="text-[11px] text-slate-400 truncate font-mono tabular-nums mt-0.5">
                  {item.recommendedTime} Uhr · {formatDaysOfWeekDE(item.daysOfWeek)} · {SLOT_BY_ID[item.timeSlot]?.label}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.reminderEnabled}
                aria-label={`Erinnerung für ${item.name} umschalten`}
                onClick={() => onToggleSupplementReminder(item.id)}
                className={`relative h-7 w-12 rounded-full transition-colors shrink-0 ${
                  item.reminderEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    item.reminderEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
