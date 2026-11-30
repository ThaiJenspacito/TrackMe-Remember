'use client';

import React, { useEffect, useState } from 'react';
import { Wifi, BatteryFull, Signal } from 'lucide-react';
import type { NotificationPlatformStyle } from '@/types/supplement';

interface PhoneViewportShellProps {
  children: React.ReactNode;
  overlay?: React.ReactNode;
  modal?: React.ReactNode;
  platformStyle: NotificationPlatformStyle;
}

export default function PhoneViewportShell({
  children,
  overlay,
  modal,
  platformStyle,
}: PhoneViewportShellProps) {
  const [clockText, setClockText] = useState('08:15');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('de-DE', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#04070E] flex items-center justify-center sm:py-6 sm:px-4 overflow-x-hidden">
      {/* Ambient Desktop Spatial Stage Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden sm:block overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-[540px] w-[720px] rounded-full bg-emerald-500/[0.06] blur-[130px]" />
        <div className="absolute bottom-[-180px] left-1/3 h-[420px] w-[520px] rounded-full bg-cyan-500/[0.06] blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.03),transparent_60%)]" />
      </div>

      {/* Realistic 3D Smartphone Hardware Frame on >= sm, Full 100dvh on Mobile */}
      <div className="relative z-10 w-full sm:w-[430px] sm:max-w-[430px] h-[100dvh] sm:h-[min(868px,calc(100dvh-3rem))] sm:rounded-[52px] sm:p-[10px] sm:bg-gradient-to-b sm:from-slate-700/80 sm:via-slate-800/70 sm:to-slate-900/95 sm:shadow-[0_36px_90px_-18px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.12),inset_0_1px_1px_rgba(255,255,255,0.22)]">
        {/* Hardware Side Buttons (Desktop showcase only) */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-[128px] h-7 w-[3px] rounded-l-sm bg-slate-600/80"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-[176px] h-12 w-[3px] rounded-l-sm bg-slate-600/80"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-[238px] h-12 w-[3px] rounded-l-sm bg-slate-600/80"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-[3px] top-[198px] h-16 w-[3px] rounded-r-sm bg-slate-600/80"
        />

        {/* Inner Obsidian Glass Screen */}
        <div className="relative h-full w-full bg-[#070B14] sm:rounded-[43px] overflow-hidden flex flex-col sm:ring-1 sm:ring-white/[0.08]">
          {/* Subtle Spatial Top Atmospheric Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),rgba(6,182,212,0.05)_48%,transparent_76%)]"
          />

          {/* Smartphone Status Bar (Desktop frame chrome) */}
          <div className="relative z-20 hidden sm:flex items-center justify-between px-7 pt-3 pb-1.5 text-[11px] font-mono tabular-nums text-slate-200/90 select-none shrink-0">
            <span className="font-semibold tracking-tight">{clockText}</span>

            {/* Dynamic Island (iOS) or Punch-Hole (Android) */}
            {platformStyle === 'ios' ? (
              <div
                aria-hidden="true"
                className="h-[24px] w-[108px] rounded-full bg-black border border-white/[0.07] shadow-[inset_0_1px_2px_rgba(255,255,255,0.08)] flex items-center justify-end pr-2.5"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#0C1829] ring-1 ring-cyan-400/20" />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="h-[14px] w-[14px] rounded-full bg-black border border-white/[0.1]"
              />
            )}

            <div className="flex items-center gap-1.5 text-slate-200/85">
              <Signal className="h-3.5 w-3.5" aria-hidden="true" />
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              <BatteryFull className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>

          {/* Native Push Notification Banner Overlay Slot */}
          {overlay}

          {/* Main Application Viewport */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
            {children}
          </div>

          {/* Modal / Bottom Sheet Portal Slot inside Phone Screen */}
          {modal}

          {/* Subtle iOS Home Indicator Bar (Desktop frame chrome) */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden sm:flex justify-center pb-2 pt-1 shrink-0 bg-transparent"
          >
            <div className="h-1 w-28 rounded-full bg-white/20" />
          </div>
        </div>
      </div>
    </div>
  );
}
