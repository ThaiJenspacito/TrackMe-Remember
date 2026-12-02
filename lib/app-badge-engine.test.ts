import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDynamicProgressFaviconSvg,
  computeAppBadgeState,
  syncNativeAppIconBadge,
} from './app-badge-engine';

test('computeAppBadgeState calculates remaining count and clears at 100% in remaining mode', () => {
  const openState = computeAppBadgeState({
    takenCount: 1,
    totalCount: 3,
    percentage: 33,
    mode: 'remaining',
    enabled: true,
  });
  assert.equal(openState.remainingCount, 2);
  assert.equal(openState.nativeBadgeCount, 2);
  assert.equal(openState.iconBadgeLabel, '2');
  assert.equal(openState.isComplete, false);

  const doneState = computeAppBadgeState({
    takenCount: 3,
    totalCount: 3,
    percentage: 100,
    mode: 'remaining',
    enabled: true,
  });
  assert.equal(doneState.remainingCount, 0);
  assert.equal(doneState.nativeBadgeCount, null);
  assert.equal(doneState.iconBadgeLabel, null);
  assert.equal(doneState.isComplete, true);
});

test('computeAppBadgeState supports percentage mode and respects disabled flag', () => {
  const pctState = computeAppBadgeState({
    takenCount: 2,
    totalCount: 3,
    percentage: 67,
    mode: 'percentage',
    enabled: true,
  });
  assert.equal(pctState.nativeBadgeCount, 67);
  assert.equal(pctState.iconBadgeLabel, '67%');

  const disabledState = computeAppBadgeState({
    takenCount: 1,
    totalCount: 3,
    percentage: 33,
    mode: 'remaining',
    enabled: false,
  });
  assert.equal(disabledState.nativeBadgeCount, null);
  assert.equal(disabledState.iconBadgeLabel, null);
});

test('buildDynamicProgressFaviconSvg renders ring percentage, remaining badge, and completion check', () => {
  const inProgressSvg = buildDynamicProgressFaviconSvg({
    percentage: 33,
    remainingCount: 2,
    isComplete: false,
    enabled: true,
  });
  assert.ok(inProgressSvg.includes('33%'));
  assert.ok(inProgressSvg.includes('>2<'));

  const completeSvg = buildDynamicProgressFaviconSvg({
    percentage: 100,
    remainingCount: 0,
    isComplete: true,
    enabled: true,
  });
  assert.ok(completeSvg.includes('<path d="M24 33l5 5 11-12"'));
  assert.ok(!completeSvg.includes('cy="13"'));
});

test('syncNativeAppIconBadge calls setAppBadge and clearAppBadge safely', async () => {
  const calls: Array<{ fn: 'set' | 'clear'; value?: number }> = [];
  const mockNav = {
    setAppBadge: async (value?: number) => {
      calls.push({ fn: 'set', value });
    },
    clearAppBadge: async () => {
      calls.push({ fn: 'clear' });
    },
  };

  const openState = computeAppBadgeState({
    takenCount: 0,
    totalCount: 3,
    percentage: 0,
    mode: 'remaining',
    enabled: true,
  });
  const res1 = await syncNativeAppIconBadge(openState, mockNav);
  assert.equal(res1.nativeApiSupported, true);
  assert.equal(res1.appliedCount, 3);
  assert.deepEqual(calls[0], { fn: 'set', value: 3 });

  const doneState = computeAppBadgeState({
    takenCount: 3,
    totalCount: 3,
    percentage: 100,
    mode: 'remaining',
    enabled: true,
  });
  const res2 = await syncNativeAppIconBadge(doneState, mockNav);
  assert.equal(res2.nativeApiSupported, true);
  assert.equal(res2.appliedCount, 0);
  assert.deepEqual(calls[1], { fn: 'clear' });

  const fallbackRes = await syncNativeAppIconBadge(openState, {});
  assert.equal(fallbackRes.nativeApiSupported, false);
  assert.equal(fallbackRes.mode, 'favicon-only');
});
