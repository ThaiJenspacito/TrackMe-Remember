'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Feather,
  Footprints,
  Keyboard,
  Lock,
  Mic,
  MicOff,
  Pause,
  Send,
  Shield,
  Sparkles,
  Tag,
  Unlock,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  PAUSE_TOLERANCE_OPTIONS,
  PSYCHOANALYSIS_MOTIF_TAGS,
  appendVerbatimSegment,
  buildWaveformBars,
  countPauseMarkers,
  formatSessionTimer,
  toggleMotifTagOnEntry,
  type MotifTag,
  type PauseToleranceMode,
  type PsychoanalysisEntry,
  type PsychoanalysisMode,
  type PsychoanalysisSessionRecord,
} from '@/lib/psychoanalysis-engine';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

interface PsychoanalysisVoiceViewProps {
  session: PsychoanalysisSessionRecord;
  elapsedSeconds: number;
  hapticsEnabled: boolean;
  onUpdateSession: (next: PsychoanalysisSessionRecord) => void;
  onStartNewSession: () => void;
  onMinimizeSession: () => void;
}

function vibrateSubtle(pattern: number | number[], enabled: boolean) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration calls
  }
}

export default function PsychoanalysisVoiceView({
  session,
  elapsedSeconds,
  hapticsEnabled,
  onUpdateSession,
  onStartNewSession,
  onMinimizeSession,
}: PsychoanalysisVoiceViewProps) {
  const [mode, setMode] = useState<PsychoanalysisMode>('walk');
  const [pauseTolerance, setPauseTolerance] = useState<PauseToleranceMode>('8s');
  const [discreteBlur, setDiscreteBlur] = useState(false);
  const [speechOutputEnabled, setSpeechOutputEnabled] = useState(false);
  const [pocketLocked, setPocketLocked] = useState(false);
  const [unlockProgress, setUnlockProgress] = useState(0);
  const [revealedEntryIds, setRevealedEntryIds] = useState<Record<string, boolean>>({});
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [closingRitualOpen, setClosingRitualOpen] = useState(false);
  const [closingNote, setClosingNote] = useState(session.closingNote || '');

  // Voice recording & Reflective VAD state
  const [speechStatus, setSpeechStatus] = useState<
    'idle' | 'listening' | 'paused_system' | 'unsupported' | 'error'
  >('idle');
  const [liveBuffer, setLiveBuffer] = useState('');
  const [interimText, setInterimText] = useState('');
  const [silenceSeconds, setSilenceSeconds] = useState(0);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [impulseLoading, setImpulseLoading] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const isListeningRef = useRef(false);
  const lastSpeechAtRef = useRef<number>(0);
  const recordingStartedAtRef = useRef<number>(0);
  const liveBufferRef = useRef('');
  const unlockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    liveBufferRef.current = liveBuffer;
  }, [liveBuffer]);

  // Detect Web Speech API availability without synchronous setState in effect
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === 'undefined') return;
      const win = window as unknown as WindowWithSpeechRecognition;
      if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
        setSpeechStatus('unsupported');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Track quiet thinking silence while listening (Reflective VAD — never cuts off abruptly)
  useEffect(() => {
    if (speechStatus !== 'listening') return;
    const interval = window.setInterval(() => {
      if (lastSpeechAtRef.current > 0) {
        const elapsed = Math.floor((Date.now() - lastSpeechAtRef.current) / 1000);
        setSilenceSeconds(elapsed);
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [speechStatus]);

  // Auto-pause cleanly on background/system interruption (Android audio focus resilience)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isListeningRef.current) {
        isListeningRef.current = false;
        try {
          recognitionRef.current?.stop();
        } catch {
          // Ignore stop race
        }
        setSpeechStatus('paused_system');
        setSpeechNotice('Sitzung pausiert (Systemfokus) — Weiter ab letztem Gedanken.');
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      isListeningRef.current = false;
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const commitSpokenBuffer = (rawText?: string) => {
    const textToSave = (rawText ?? liveBufferRef.current).trim();
    if (!textToSave) {
      setLiveBuffer('');
      setInterimText('');
      return;
    }

    const durationSec =
      recordingStartedAtRef.current > 0
        ? Math.max(2, Math.round((Date.now() - recordingStartedAtRef.current) / 1000))
        : 6;

    const newEntry: PsychoanalysisEntry = {
      id: `pa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: 'user',
      modality: 'voice',
      text: textToSave,
      createdAt: new Date().toISOString(),
      durationSec,
      pauseCount: countPauseMarkers(textToSave),
      waveformBars: buildWaveformBars(textToSave, 18),
      motifTags: [],
    };

    onUpdateSession({
      ...session,
      entries: [...session.entries, newEntry],
    });
    setLiveBuffer('');
    liveBufferRef.current = '';
    setInterimText('');
    setSilenceSeconds(0);
    recordingStartedAtRef.current = 0;
  };

  const stopListening = (commit = true) => {
    isListeningRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    if (commit) {
      commitSpokenBuffer();
    }
    setSpeechStatus((prev) => (prev === 'unsupported' ? 'unsupported' : 'idle'));
    vibrateSubtle(18, hapticsEnabled);
  };

  const startListening = () => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as WindowWithSpeechRecognition;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setSpeechStatus('unsupported');
      setSpeechNotice(
        'Spracheingabe wird in diesem Browser nicht unterstützt. Du kannst unten frei weiterschreiben.'
      );
      setComposerOpen(true);
      return;
    }

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    setSpeechNotice(null);
    setSilenceSeconds(0);
    lastSpeechAtRef.current = Date.now();
    if (recordingStartedAtRef.current === 0) {
      recordingStartedAtRef.current = Date.now();
    }

    const recognition = new Ctor();
    recognition.lang = 'de-DE';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let nextInterim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const transcript = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += `${transcript} `;
        } else {
          nextInterim += transcript;
        }
      }

      const now = Date.now();
      const pauseSec = lastSpeechAtRef.current > 0 ? (now - lastSpeechAtRef.current) / 1000 : 0;

      if (finalChunk.trim()) {
        const merged = appendVerbatimSegment(liveBufferRef.current, finalChunk.trim(), pauseSec);
        liveBufferRef.current = merged.text;
        setLiveBuffer(merged.text);
        if (merged.insertedPause) {
          vibrateSubtle([12, 40, 12], hapticsEnabled);
        }
      }

      setInterimText(nextInterim.trim());
      lastSpeechAtRef.current = now;
      setSilenceSeconds(0);
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech') {
        // Respect analytical silence — do not terminate or alarm the speaker
        return;
      }
      isListeningRef.current = false;
      setSpeechStatus('error');
      setSpeechNotice(
        event.error === 'not-allowed'
          ? 'Mikrofon-Freigabe wurde abgelehnt. Tippen bleibt jederzeit ohne Einschränkung möglich.'
          : 'Sprachaufnahme unterbrochen — dein bisheriger Gedanke bleibt erhalten.'
      );
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        // Continuous session: gently keep holding space across long reflective pauses
        try {
          recognition.start();
        } catch {
          isListeningRef.current = false;
          setSpeechStatus('idle');
        }
      }
    };

    try {
      recognitionRef.current = recognition;
      isListeningRef.current = true;
      recognition.start();
      setSpeechStatus('listening');
      vibrateSubtle(22, hapticsEnabled);
    } catch {
      isListeningRef.current = false;
      setSpeechStatus('error');
      setSpeechNotice('Mikrofon konnte nicht gestartet werden. Du kannst direkt tippen.');
    }
  };

  const handleToggleMic = () => {
    if (speechStatus === 'listening') {
      stopListening(true);
    } else {
      startListening();
    }
  };

  const handleToggleDiscrete = () => {
    const nextDiscrete = !discreteBlur;
    setDiscreteBlur(nextDiscrete);
    if (nextDiscrete) {
      setMode('discrete');
      setSpeechOutputEnabled(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
      vibrateSubtle(14, hapticsEnabled);
    } else if (mode === 'discrete') {
      setMode('walk');
    }
  };

  const handleSubmitTextEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned) return;

    const entry: PsychoanalysisEntry = {
      id: `pa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: 'user',
      modality: 'text',
      text: cleaned,
      createdAt: new Date().toISOString(),
      pauseCount: countPauseMarkers(cleaned),
      motifTags: [],
    };

    onUpdateSession({
      ...session,
      entries: [...session.entries, entry],
    });
    setDraftText('');
  };

  const handleRequestImpulse = async () => {
    if (impulseLoading) return;
    if (speechStatus === 'listening') {
      stopListening(true);
    }

    const entriesForContext = liveBufferRef.current.trim()
      ? [
          ...session.entries,
          {
            id: 'pending-voice',
            author: 'user' as const,
            modality: 'voice' as const,
            text: liveBufferRef.current.trim(),
            createdAt: new Date().toISOString(),
            motifTags: [],
          },
        ]
      : session.entries;

    setImpulseLoading(true);
    try {
      const res = await fetch('/api/psychoanalysis-reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: entriesForContext }),
      });
      const data = (await res.json()) as { text?: string };
      const impulseText =
        data.text?.trim() ||
        'Lass diesen Gedanken einen Moment nachklingen. Was zeigt sich dabei am deutlichsten?';

      const reflectionEntry: PsychoanalysisEntry = {
        id: `pa-imp-${Date.now()}`,
        author: 'reflection',
        modality: 'impulse',
        text: impulseText,
        createdAt: new Date().toISOString(),
        motifTags: [],
      };

      onUpdateSession({
        ...session,
        entries: [...session.entries, reflectionEntry],
      });

      // Speak gently ONLY when speech output is explicitly enabled AND discrete mode is OFF
      if (
        speechOutputEnabled &&
        !discreteBlur &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(impulseText);
          utterance.lang = 'de-DE';
          utterance.rate = 0.92;
          utterance.pitch = 0.96;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Ignore speech synthesis errors
        }
      }
    } catch {
      setSpeechNotice('Impuls konnte gerade nicht geladen werden — dein Raum bleibt ungestört.');
    } finally {
      setImpulseLoading(false);
    }
  };

  const handleToggleTag = (entryId: string, tag: MotifTag) => {
    onUpdateSession({
      ...session,
      entries: toggleMotifTagOnEntry(session.entries, entryId, tag),
    });
  };

  const handleConfirmCloseSession = () => {
    if (speechStatus === 'listening') {
      stopListening(true);
    }
    onUpdateSession({
      ...session,
      closedAt: new Date().toISOString(),
      closingNote: closingNote.trim(),
    });
    setClosingRitualOpen(false);
    setMode('review');
  };

  // Deliberate 800ms hold-to-unlock for Pocket Lock (prevents accidental palm touches while walking)
  const beginPocketUnlock = () => {
    if (unlockTimerRef.current !== null) return;
    const start = Date.now();
    unlockTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / 750) * 100));
      setUnlockProgress(pct);
      if (pct >= 100) {
        if (unlockTimerRef.current !== null) {
          window.clearInterval(unlockTimerRef.current);
          unlockTimerRef.current = null;
        }
        setPocketLocked(false);
        setUnlockProgress(0);
        vibrateSubtle(20, hapticsEnabled);
      }
    }, 35);
  };

  const cancelPocketUnlock = () => {
    if (unlockTimerRef.current !== null) {
      window.clearInterval(unlockTimerRef.current);
      unlockTimerRef.current = null;
    }
    setUnlockProgress(0);
  };

  const activeToleranceMeta =
    PAUSE_TOLERANCE_OPTIONS.find((opt) => opt.id === pauseTolerance) ??
    PAUSE_TOLERANCE_OPTIONS[1];

  const statusLabel =
    speechStatus === 'listening'
      ? silenceSeconds >= 3
        ? `Denkpause gehalten · ${silenceSeconds}s`
        : 'Hört ruhig zu…'
      : impulseLoading
        ? 'Spürt nach…'
        : speechStatus === 'paused_system'
          ? 'Pausiert (Systemfokus)'
          : 'Bereit · Raum offen';

  return (
    <section
      aria-label="Psychoanalyse und freier Sprachraum"
      className="relative space-y-3.5 pb-28"
    >
      {/* Calm Header with Predictive-Back Minimize & Pocket Lock */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <Feather className="h-3.5 w-3.5 text-emerald-300/80 shrink-0" aria-hidden="true" />
            <span>Reflexionsraum · {formatSessionTimer(elapsedSeconds)}</span>
          </p>
          <h2 className="font-display text-lg font-semibold text-slate-100 tracking-tight truncate">
            Freie Assoziation
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPocketLocked(true);
              vibrateSubtle([12, 30, 12], hapticsEnabled);
            }}
            aria-label="Taschensperre beim Gehen aktivieren"
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-300 flex items-center justify-center gap-1 text-[11px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline">Tasche</span>
          </button>
          <button
            type="button"
            onClick={onMinimizeSession}
            aria-label="Sitzung minimieren und zur Übersicht zurückkehren"
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-300 flex items-center justify-center gap-1 text-[11px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Minimieren</span>
          </button>
        </div>
      </div>

      {/* 3 On-The-Go Context Modes: Gehen | Diskret | Nachbereitung */}
      <div
        role="tablist"
        aria-label="Unterwegs-Kontext Modus"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#0D1424]/70 border border-white/[0.07]"
      >
        {(
          [
            { id: 'walk', label: 'Gehen', icon: Footprints },
            { id: 'discrete', label: 'Diskret', icon: EyeOff },
            { id: 'review', label: 'Nachlese', icon: Tag },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(item.id);
                if (item.id === 'discrete') {
                  setDiscreteBlur(true);
                  setSpeechOutputEnabled(false);
                } else if (item.id === 'walk') {
                  setDiscreteBlur(false);
                }
              }}
              className={`min-h-[44px] px-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? 'bg-emerald-500/16 text-emerald-200 border border-emerald-400/25'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Calm OLED Voice Stage (Gehen & Diskret modes) */}
      {mode !== 'review' && (
        <div className="rounded-[24px] bg-[#0B1220]/70 backdrop-blur-md border border-white/[0.07] p-4 space-y-4">
          {/* Organic Breathing Presence Circle — deliberately slow, muted, OLED-safe */}
          <div className="flex flex-col items-center text-center pt-1 pb-0.5">
            <div className="relative h-24 w-24 flex items-center justify-center">
              <motion.div
                aria-hidden="true"
                animate={
                  speechStatus === 'listening'
                    ? { scale: [1, 1.14, 1], opacity: [0.22, 0.42, 0.22] }
                    : { scale: [1, 1.04, 1], opacity: [0.12, 0.2, 0.12] }
                }
                transition={{
                  duration: speechStatus === 'listening' ? 4.4 : 6.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 rounded-full bg-emerald-400/20 blur-md"
              />
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={
                  speechStatus === 'listening'
                    ? 'Sprachaufnahme pausieren und Gedanke festhalten'
                    : 'Mikrofon für freie Assoziation aktivieren'
                }
                className={`relative z-10 h-20 w-20 rounded-full border flex flex-col items-center justify-center gap-1 transition-all touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                  speechStatus === 'listening'
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                    : 'bg-[#101A2E]/90 border-white/[0.12] text-slate-200 hover:border-emerald-400/35'
                }`}
              >
                {speechStatus === 'listening' ? (
                  <Pause className="h-6 w-6 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Mic className="h-6 w-6 text-slate-200" aria-hidden="true" />
                )}
                <span className="text-[10px] font-medium tracking-wide">
                  {speechStatus === 'listening' ? 'Aktiv' : 'Sprechen'}
                </span>
              </button>
            </div>

            <p
              role="status"
              aria-live="polite"
              className="mt-2.5 text-xs font-medium text-slate-200"
            >
              {statusLabel}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {activeToleranceMeta.hint} · Kein automatisches Unterbrechen
            </p>

            {/* Live Verbatim Subtitle Preview (Hidden when Diskret Privacy Blur is active) */}
            {(liveBuffer || interimText) && (
              <div className="mt-3 w-full rounded-2xl bg-[#070B14]/80 border border-white/[0.07] px-3 py-2.5 text-left">
                <p
                  className={`text-xs leading-relaxed text-slate-200 transition-all ${
                    discreteBlur ? 'blur-md select-none' : ''
                  }`}
                >
                  {liveBuffer}
                  {interimText && (
                    <span className="text-slate-400"> {interimText}</span>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Reflective VAD Pause Tolerance & Explicit Handover ("Impuls anfordern") */}
          <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Pausen-Toleranz</span>
              </span>
              <div className="flex items-center gap-1" role="group" aria-label="Pausen-Toleranz wählen">
                {PAUSE_TOLERANCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={pauseTolerance === opt.id}
                    onClick={() => setPauseTolerance(opt.id)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[10.5px] font-medium transition-colors touch-manipulation ${
                      pauseTolerance === opt.id
                        ? 'bg-emerald-500/18 border border-emerald-400/35 text-emerald-200'
                        : 'bg-white/[0.04] border border-white/[0.07] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Explicit Handover Row: Space is held unless user asks for a calm reflective impulse */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={impulseLoading}
                onClick={() => {
                  void handleRequestImpulse();
                }}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors touch-manipulation disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-300/85 shrink-0" aria-hidden="true" />
                <span>
                  {impulseLoading ? 'Formuliert ruhigen Impuls…' : 'Ruhigen Impuls anfordern'}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={speechOutputEnabled && !discreteBlur}
                onClick={() => {
                  if (discreteBlur) {
                    setDiscreteBlur(false);
                  }
                  setSpeechOutputEnabled((prev) => !prev);
                }}
                aria-label={
                  speechOutputEnabled && !discreteBlur
                    ? 'Vorlesen von Impulsen stummschalten'
                    : 'Impulse leise vorlesen aktivieren'
                }
                className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl border flex items-center justify-center transition-colors touch-manipulation ${
                  speechOutputEnabled && !discreteBlur
                    ? 'bg-emerald-500/14 border-emerald-400/30 text-emerald-200'
                    : 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                }`}
              >
                {speechOutputEnabled && !discreteBlur ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {speechNotice && (
            <p
              role="status"
              className="rounded-xl bg-amber-500/10 border border-amber-400/20 px-3 py-2 text-[11px] text-amber-200 leading-relaxed"
            >
              {speechNotice}
            </p>
          )}
        </div>
      )}

      {/* Synchronized Hybrid Voice + Text Session Thread */}
      <div className="rounded-[24px] bg-[#0B1220]/65 backdrop-blur-md border border-white/[0.07] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-200">
            {mode === 'review' ? 'Nachlese & Motive markieren' : 'Sitzungsverlauf (Stimme & Text)'}
          </p>
          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            {session.entries.length} {session.entries.length === 1 ? 'Eintrag' : 'Einträge'}
          </span>
        </div>

        {session.entries.length === 0 ? (
          <div className="rounded-2xl bg-[#070B14]/65 border border-white/[0.06] p-4 text-xs text-slate-400 leading-relaxed space-y-1.5">
            <p className="text-slate-200 font-medium">Ein geschützter Raum für deine Gedanken.</p>
            <p>
              Sprich beim Gehen frei ein — Pausen bleiben als{' '}
              <span className="font-mono text-slate-300">[Pause Xs]</span> erhalten. Oder tippe
              diskret im Zug weiter; beides landet im selben Verlauf.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
            {session.entries.map((entry) => {
              const isReflection = entry.author === 'reflection';
              const isBlurred = discreteBlur && !revealedEntryIds[entry.id];
              const timeText = new Date(entry.createdAt).toLocaleTimeString('de-DE', {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <article
                  key={entry.id}
                  className={`rounded-2xl border p-3 space-y-2 transition-colors ${
                    isReflection
                      ? 'bg-emerald-500/[0.06] border-emerald-400/20'
                      : 'bg-[#070B14]/75 border-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium text-slate-300">
                      {isReflection ? (
                        <Wind className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                      ) : entry.modality === 'voice' ? (
                        <Mic className="h-3 w-3 text-cyan-300" aria-hidden="true" />
                      ) : (
                        <Keyboard className="h-3 w-3 text-slate-400" aria-hidden="true" />
                      )}
                      <span>
                        {isReflection
                          ? 'Reflexionsimpuls'
                          : entry.modality === 'voice'
                            ? `Gesprochen${entry.durationSec ? ` · ${entry.durationSec}s` : ''}`
                            : 'Notiert'}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      {discreteBlur && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedEntryIds((prev) => ({
                              ...prev,
                              [entry.id]: !prev[entry.id],
                            }))
                          }
                          aria-label={isBlurred ? 'Eintrag kurz einblenden' : 'Eintrag wieder verbergen'}
                          className="text-[10px] text-cyan-300 hover:underline flex items-center gap-1"
                        >
                          {isBlurred ? (
                            <>
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              <span>Zeigen</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" aria-hidden="true" />
                              <span>Verbergen</span>
                            </>
                          )}
                        </button>
                      )}
                      <span className="font-mono tabular-nums">{timeText}</span>
                    </div>
                  </div>

                  {/* Calm Static Audio Waveform for Voice Entries */}
                  {entry.modality === 'voice' && entry.waveformBars && (
                    <div
                      aria-hidden="true"
                      className="flex items-end gap-[3px] h-5 px-0.5 opacity-70"
                    >
                      {entry.waveformBars.map((h, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${Math.max(20, h)}%` }}
                          className="w-[3px] rounded-full bg-emerald-400/55"
                        />
                      ))}
                    </div>
                  )}

                  <p
                    className={`text-xs leading-relaxed transition-all ${
                      isReflection ? 'text-emerald-100/95' : 'text-slate-100'
                    } ${isBlurred ? 'blur-md select-none' : ''}`}
                  >
                    {entry.text}
                  </p>

                  {/* Post-Session Motif Tags (Shown ONLY in Nachlese mode — never intrusive during free speech) */}
                  {mode === 'review' && !isReflection && (
                    <div className="pt-1.5 border-t border-white/[0.06] flex flex-wrap gap-1.5">
                      {PSYCHOANALYSIS_MOTIF_TAGS.map((tag) => {
                        const selected = entry.motifTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleToggleTag(entry.id, tag)}
                            className={`min-h-[30px] px-2.5 rounded-lg text-[10.5px] font-medium transition-colors touch-manipulation ${
                              selected
                                ? 'bg-emerald-500/18 border border-emerald-400/35 text-emerald-200'
                                : 'bg-white/[0.03] border border-white/[0.07] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Read-only active tag badges if tagged earlier */}
                  {mode !== 'review' && entry.motifTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {entry.motifTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-[10px] text-emerald-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Seamless Inline Text Composer (16px font-size prevents iOS Safari auto-zoom) */}
        {(composerOpen || mode === 'discrete') && (
          <form onSubmit={handleSubmitTextEntry} className="pt-2 border-t border-white/[0.06] space-y-2">
            <label htmlFor="psychoanalysis-text-input" className="sr-only">
              Gedanken oder Traumnotiz eingeben
            </label>
            <div className="flex items-end gap-2">
              <textarea
                id="psychoanalysis-text-input"
                rows={2}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Gedanken, Traum oder Nachklang leise notieren…"
                className="flex-1 min-h-[48px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 py-2.5 text-base leading-snug text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/50 resize-none"
              />
              <button
                type="submit"
                disabled={!draftText.trim()}
                aria-label="Gedanken zum Sitzungsverlauf hinzufügen"
                className="min-h-[48px] min-w-[48px] rounded-xl bg-emerald-500/85 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 flex items-center justify-center shrink-0 transition-colors touch-manipulation"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 4-Button Thumb-Zone Bottom Action Bar (min 48x48px targets) */}
      <div
        aria-label="Sprachraum Steuerung"
        className="grid grid-cols-4 gap-2"
      >
        <button
          type="button"
          onClick={handleToggleMic}
          aria-pressed={speechStatus === 'listening'}
          aria-label={speechStatus === 'listening' ? 'Mikrofon pausieren' : 'Mikrofon aktivieren'}
          className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            speechStatus === 'listening'
              ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
              : 'bg-[#0D1424]/80 border-white/[0.09] text-slate-200 hover:bg-white/[0.07]'
          }`}
        >
          {speechStatus === 'listening' ? (
            <MicOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{speechStatus === 'listening' ? 'Pause' : 'Mikro'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleDiscrete}
          aria-pressed={discreteBlur}
          aria-label="Diskret-Modus umschalten: Audio stumm und Text verbergen"
          className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            discreteBlur
              ? 'bg-cyan-500/18 border-cyan-400/40 text-cyan-200'
              : 'bg-[#0D1424]/80 border-white/[0.09] text-slate-200 hover:bg-white/[0.07]'
          }`}
        >
          <EyeOff className="h-4 w-4" aria-hidden="true" />
          <span>Diskret</span>
        </button>

        <button
          type="button"
          onClick={() => setComposerOpen((prev) => !prev)}
          aria-pressed={composerOpen}
          aria-label="Texteingabe ein- oder ausblenden"
          className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            composerOpen
              ? 'bg-white/[0.12] border-white/[0.22] text-white'
              : 'bg-[#0D1424]/80 border-white/[0.09] text-slate-200 hover:bg-white/[0.07]'
          }`}
        >
          <Keyboard className="h-4 w-4" aria-hidden="true" />
          <span>Text</span>
        </button>

        <button
          type="button"
          onClick={() => setClosingRitualOpen((prev) => !prev)}
          aria-label="Sitzung ruhig nachklingen lassen und abschließen"
          className="min-h-[52px] rounded-2xl bg-[#0D1424]/80 hover:bg-white/[0.08] border border-white/[0.09] text-slate-200 flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          <span>Abschluss</span>
        </button>
      </div>

      {/* Decelerated Closing Ritual ("Nachklingen & Stunde abschließen") */}
      <AnimatePresence>
        {closingRitualOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="rounded-[22px] bg-[#0D1424]/90 border border-emerald-400/25 p-4 space-y-3"
          >
            <div>
              <p className="text-xs font-semibold text-emerald-200">
                Nachklingen &amp; Stunde abschließen
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Kein abrupter Abbruch: Halte optional einen kurzen Satz fest, den du aus dieser
                Runde mitnehmen möchtest.
              </p>
            </div>
            <label htmlFor="closing-anchor-note" className="sr-only">
              Persönlicher Nachklang-Satz
            </label>
            <input
              id="closing-anchor-note"
              type="text"
              value={closingNote}
              onChange={(e) => setClosingNote(e.target.value)}
              placeholder="Was bleibt ruhig nachklingen?"
              className="w-full min-h-[46px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/50"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleConfirmCloseSession}
                className="min-h-[44px] rounded-xl bg-emerald-500/85 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
              >
                Ruhig abschließen
              </button>
              <button
                type="button"
                onClick={() => {
                  setClosingNote('');
                  setClosingRitualOpen(false);
                  onStartNewSession();
                }}
                className="min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 font-medium text-xs transition-colors"
              >
                Neue Stunde starten
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Calm Privacy & Consent Notice */}
      <div className="flex items-start gap-2 px-1 text-[10.5px] text-slate-500 leading-relaxed">
        <Shield className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Vertraulichkeit: Das Mikrofon startet niemals automatisch. Deine Sitzungsnotizen bleiben
          lokal auf diesem Gerät und ersetzen keine medizinische oder psychotherapeutische
          Behandlung.
        </span>
      </div>

      {/* Pocket / Walk Lock Overlay (Prevents accidental touches in pocket or hand while walking) */}
      <AnimatePresence>
        {pocketLocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Taschensperre aktiv"
            className="fixed inset-0 z-50 bg-[#04070E]/96 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none"
          >
            <div className="max-w-[300px] space-y-5">
              <div className="mx-auto h-16 w-16 rounded-full bg-white/[0.05] border border-white/[0.12] flex items-center justify-center">
                <Lock className="h-7 w-7 text-emerald-300/80" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-100">Taschensperre aktiv</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {speechStatus === 'listening'
                    ? 'Aufnahme läuft ruhig weiter. Bildschirm gegen versehentliche Berührungen beim Gehen geschützt.'
                    : 'Sitzung geschützt. Halte den Button kurz gedrückt, um fortzufahren.'}
                </p>
              </div>

              <button
                type="button"
                onMouseDown={beginPocketUnlock}
                onMouseUp={cancelPocketUnlock}
                onMouseLeave={cancelPocketUnlock}
                onTouchStart={beginPocketUnlock}
                onTouchEnd={cancelPocketUnlock}
                onTouchCancel={cancelPocketUnlock}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setPocketLocked(false);
                  }
                }}
                aria-label="Zum Entsperren kurz gedrückt halten"
                className="relative w-full min-h-[54px] rounded-2xl bg-white/[0.07] border border-white/[0.15] text-xs font-semibold text-slate-100 overflow-hidden flex items-center justify-center gap-2 touch-manipulation"
              >
                <span
                  aria-hidden="true"
                  style={{ width: `${unlockProgress}%` }}
                  className="absolute inset-y-0 left-0 bg-emerald-500/30 transition-[width] duration-75"
                />
                <Unlock className="relative z-10 h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span className="relative z-10">Zum Entsperren gedrückt halten</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
