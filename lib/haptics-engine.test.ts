import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPTIC_PATTERNS,
  formatHapticFeedbackMessageDE,
  isVibrationSupported,
  triggerHapticFeedback,
  type VibratorLike,
} from './haptics-engine';

test('triggerHapticFeedback invokes navigator.vibrate with expected patterns for supplement and routine', () => {
  const calls: Array<number | number[]> = [];
  const mockNav: VibratorLike = {
    vibrate: (pattern) => {
      calls.push(pattern);
      return true;
    },
  };

  assert.equal(isVibrationSupported(mockNav), true);

  const suppResult = triggerHapticFeedback('supplement_taken', {
    enabled: true,
    prefersReducedMotion: false,
    navigatorRef: mockNav,
  });
  assert.equal(suppResult.triggered, true);
  assert.equal(suppResult.reason, 'ok');

  const routineResult = triggerHapticFeedback('routine_completed', {
    enabled: true,
    prefersReducedMotion: false,
    navigatorRef: mockNav,
  });
  assert.equal(routineResult.triggered, true);
  assert.equal(routineResult.reason, 'ok');

  assert.deepEqual(calls, [
    HAPTIC_PATTERNS.supplement_taken,
    HAPTIC_PATTERNS.routine_completed,
  ]);
});

test('triggerHapticFeedback respects disabled toggle and reduced motion preference', () => {
  let called = false;
  const mockNav: VibratorLike = {
    vibrate: () => {
      called = true;
      return true;
    },
  };

  const disabledRes = triggerHapticFeedback('supplement_taken', {
    enabled: false,
    prefersReducedMotion: false,
    navigatorRef: mockNav,
  });
  assert.equal(disabledRes.triggered, false);
  assert.equal(disabledRes.reason, 'disabled');
  assert.equal(called, false);

  const reducedRes = triggerHapticFeedback('routine_completed', {
    enabled: true,
    prefersReducedMotion: true,
    navigatorRef: mockNav,
  });
  assert.equal(reducedRes.triggered, false);
  assert.equal(reducedRes.reason, 'reduced_motion');
  assert.equal(called, false);
});

test('triggerHapticFeedback degrades gracefully when navigator.vibrate is unavailable or throws', () => {
  const unsupportedRes = triggerHapticFeedback('supplement_taken', {
    enabled: true,
    prefersReducedMotion: false,
    navigatorRef: {},
  });
  assert.equal(unsupportedRes.triggered, false);
  assert.equal(unsupportedRes.reason, 'unsupported');
  assert.match(formatHapticFeedbackMessageDE(unsupportedRes), /navigator\.vibrate/);

  const throwingNav: VibratorLike = {
    vibrate: () => {
      throw new Error('Blocked by policy');
    },
  };
  const errorRes = triggerHapticFeedback('all_done_milestone', {
    enabled: true,
    prefersReducedMotion: false,
    navigatorRef: throwingNav,
  });
  assert.equal(errorRes.triggered, false);
  assert.equal(errorRes.reason, 'error');
});
