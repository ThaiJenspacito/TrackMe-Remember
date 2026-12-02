'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

type DictationStatus = 'idle' | 'listening' | 'error' | 'unsupported';

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly 0?: { readonly transcript: string };
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface VoiceDictationButtonProps {
  /** Called with freshly recognized German transcript text */
  onTranscript: (text: string) => void;
  /** Optional callback to surface calm status/error hints to parent UI */
  onStatusChange?: (status: DictationStatus, message?: string) => void;
  locale?: string;
  disabled?: boolean;
  ariaLabelIdle?: string;
  ariaLabelListening?: string;
}

/**
 * Reusable accessible dictation button using the browser Web Speech API.
 * Never auto-starts the microphone; always requires an explicit click and
 * degrades cleanly when unsupported so normal typing remains unaffected.
 */
export default function VoiceDictationButton({
  onTranscript,
  onStatusChange,
  locale = 'de-DE',
  disabled = false,
  ariaLabelIdle = 'Spracheingabe starten',
  ariaLabelListening = 'Spracheingabe beenden',
}: VoiceDictationButtonProps) {
  const [status, setStatus] = useState<DictationStatus>('idle');
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onStatusChangeRef.current = onStatusChange;
  }, [onTranscript, onStatusChange]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const ctor = getSpeechRecognitionCtor();
      if (!ctor) {
        setSupported(false);
        setStatus('unsupported');
      }
    });

    return () => {
      active = false;
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors if already stopped
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopDictation = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors if already idle
    }
    recognitionRef.current = null;
    setStatus('idle');
    onStatusChangeRef.current?.('idle');
  };

  const handleToggle = () => {
    if (disabled) return;

    if (status === 'listening') {
      stopDictation();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      setStatus('unsupported');
      onStatusChangeRef.current?.(
        'unsupported',
        'Spracheingabe wird von diesem Browser nicht unterstützt – normales Tippen funktioniert wie gewohnt.'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = locale;
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onstart = () => {
        setStatus('listening');
        onStatusChangeRef.current?.(
          'listening',
          'Mikrofon aktiv – sprich deine Frage ruhig ein.'
        );
      };

      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript?.trim();
          if (text) parts.push(text);
        }
        const combined = parts.join(' ').trim();
        if (combined) {
          onTranscriptRef.current(combined);
        }
      };

      recognition.onerror = (event) => {
        const msg =
          event.error === 'not-allowed' || event.error === 'service-not-allowed'
            ? 'Mikrofonzugriff nicht freigegeben – du kannst deine Frage normal eintippen.'
            : event.error === 'no-speech'
              ? 'Keine Sprache erkannt – bitte erneut tippen oder eintippen.'
              : 'Spracheingabe derzeit nicht verfügbar – normales Tippen bleibt jederzeit möglich.';
        setStatus('error');
        onStatusChangeRef.current?.('error', msg);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
        onStatusChangeRef.current?.('idle');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setStatus('error');
      onStatusChangeRef.current?.(
        'error',
        'Spracheingabe konnte nicht gestartet werden – bitte normal eintippen.'
      );
    }
  };

  const isListening = status === 'listening';

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={disabled || !supported}
      aria-pressed={isListening}
      aria-label={
        !supported
          ? 'Spracheingabe in diesem Browser nicht verfügbar'
          : isListening
            ? ariaLabelListening
            : ariaLabelIdle
      }
      title={
        !supported
          ? 'Spracheingabe nicht verfügbar'
          : isListening
            ? 'Aufnahme stoppen'
            : 'Frage per Sprache diktieren'
      }
      className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
        !supported
          ? 'bg-[#070B14]/50 border-white/[0.06] text-slate-600 cursor-not-allowed'
          : isListening
            ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
            : 'bg-[#070B14] border-white/[0.12] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
      }`}
    >
      {isListening || !supported ? (
        <MicOff className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Mic className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
