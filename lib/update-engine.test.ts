import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_STABLE_RELEASE,
  NEXT_UPCOMING_UPDATE,
  createInitialUpdateState,
  evaluateUpdateCheck,
  formatCheckedTimestampDE,
} from './update-engine';

test('evaluateUpdateCheck reports up_to_date on stable channel with next update info', () => {
  const state = createInitialUpdateState();
  const result = evaluateUpdateCheck(state, new Date('2026-11-30T13:15:00.000Z'));

  assert.equal(result.status, 'up_to_date');
  assert.equal(result.canInstallPreview, false);
  assert.ok(result.headline.includes(CURRENT_STABLE_RELEASE.version));
  assert.ok(result.detail.includes(NEXT_UPCOMING_UPDATE.version));
});

test('evaluateUpdateCheck offers preview update on vorschau channel', () => {
  const state = {
    ...createInitialUpdateState(),
    channel: 'vorschau' as const,
  };
  const result = evaluateUpdateCheck(state, new Date('2026-11-30T13:15:00.000Z'));

  assert.equal(result.status, 'preview_available');
  assert.equal(result.canInstallPreview, true);
  assert.ok(result.headline.includes(NEXT_UPCOMING_UPDATE.previewVersion));
});

test('evaluateUpdateCheck recognizes installed preview version', () => {
  const state = {
    ...createInitialUpdateState(),
    channel: 'vorschau' as const,
    installedVersion: NEXT_UPCOMING_UPDATE.previewVersion,
  };
  const result = evaluateUpdateCheck(state);

  assert.equal(result.status, 'preview_installed');
  assert.equal(result.canInstallPreview, false);
});

test('formatCheckedTimestampDE handles null and valid ISO values', () => {
  assert.equal(formatCheckedTimestampDE(null), 'Noch nicht geprüft');
  assert.ok(formatCheckedTimestampDE('2026-11-30T13:15:00.000Z').includes('Uhr'));
});
