export type HapticEventType =
  | 'supplement_taken'
  | 'routine_completed'
  | 'all_done_milestone'
  | 'undo_or_uncheck'
  | 'test_pulse';

export type HapticTriggerReason =
  | 'ok'
  | 'disabled'
  | 'unsupported'
  | 'reduced_motion'
  | 'error';

export interface HapticTriggerResult {
  triggered: boolean;
  reason: HapticTriggerReason;
  pattern: number[];
}

export interface VibratorLike {
  vibrate?: (pattern: number | number[]) => boolean;
}

/**
 * Calm, tactile vibration patterns (milliseconds) tailored for Bio-Health interactions:
 * [vibrate, pause, vibrate, ...]
 */
export const HAPTIC_PATTERNS: Record<HapticEventType, number[]> = {
  supplement_taken: [18, 45, 28],
  routine_completed: [16, 36, 22],
  all_done_milestone: [20, 48, 24, 48, 38],
  undo_or_uncheck: [10],
  test_pulse: [18, 45, 28],
};

export function isVibrationSupported(nav?: VibratorLike | null): boolean {
  const target =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as VibratorLike)
        : null;
  return Boolean(target && typeof target.vibrate === 'function');
}

export function prefersReducedMotionEnabled(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function triggerHapticFeedback(
  event: HapticEventType,
  options?: {
    enabled?: boolean;
    respectReducedMotion?: boolean;
    prefersReducedMotion?: boolean;
    navigatorRef?: VibratorLike | null;
  }
): HapticTriggerResult {
  const pattern = HAPTIC_PATTERNS[event];
  const enabled = options?.enabled ?? true;

  if (!enabled) {
    return { triggered: false, reason: 'disabled', pattern };
  }

  const respectReducedMotion = options?.respectReducedMotion ?? true;
  const reducedMotion =
    options?.prefersReducedMotion !== undefined
      ? options.prefersReducedMotion
      : prefersReducedMotionEnabled();

  if (respectReducedMotion && reducedMotion && event !== 'test_pulse') {
    return { triggered: false, reason: 'reduced_motion', pattern };
  }

  const nav =
    options?.navigatorRef !== undefined
      ? options.navigatorRef
      : typeof navigator !== 'undefined'
        ? (navigator as VibratorLike)
        : null;

  if (!nav || typeof nav.vibrate !== 'function') {
    return { triggered: false, reason: 'unsupported', pattern };
  }

  try {
    const accepted = nav.vibrate(pattern);
    return {
      triggered: accepted !== false,
      reason: accepted !== false ? 'ok' : 'unsupported',
      pattern,
    };
  } catch {
    return { triggered: false, reason: 'error', pattern };
  }
}

export function formatHapticFeedbackMessageDE(result: HapticTriggerResult): string {
  switch (result.reason) {
    case 'ok':
      return 'Haptisches Feedback (Vibration) erfolgreich ausgelöst.';
    case 'disabled':
      return 'Haptisches Feedback ist deaktiviert. Aktiviere den Schalter, um Vibrationen zu testen.';
    case 'reduced_motion':
      return 'Vibration übersprungen, da „Bewegung reduzieren“ im System aktiv ist.';
    case 'unsupported':
      return 'Dein aktueller Browser oder dein Gerät unterstützt navigator.vibrate nicht (z. B. Desktop oder iOS Safari).';
    case 'error':
      return 'Vibration konnte auf diesem Gerät nicht ausgelöst werden.';
  }
}
