import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  sanitizeDailyLogPayload,
  sanitizeDocumentId,
  sanitizeHealthProfilePayload,
  sanitizeReflectionSummaryPayload,
  sanitizeSupplementPayload,
  sanitizeSymptomLogPayload,
  sanitizeUserAccountPayload,
} from './firebase-sync-engine';
import { INITIAL_DEMO_SUPPLEMENTS } from './supplement-engine';
import { createInitialPsychoanalysisSession } from './psychoanalysis-engine';

test('sanitizeDocumentId strips unsafe characters and enforces 128-char limit', () => {
  const cleaned = sanitizeDocumentId('../../evil id!@# ' + 'a'.repeat(200));
  assert.equal(cleaned.length <= BLUEPRINT_LIMITS.idMaxLength, true);
  assert.match(cleaned, BLUEPRINT_LIMITS.idPattern);
});

test('sanitizeUserAccountPayload enforces blueprint length caps without PII', () => {
  const payload = sanitizeUserAccountPayload({
    uid: 'user_123',
    displayName: 'A'.repeat(200),
    photoURL: 'https://example.com/' + 'p'.repeat(600),
  });
  assert.equal(payload.uid, 'user_123');
  assert.equal(payload.displayName.length, BLUEPRINT_LIMITS.displayNameMaxLength);
  assert.equal(payload.photoURL?.length, BLUEPRINT_LIMITS.photoUrlMaxLength);
  assert.equal('email' in payload, false);
});

test('sanitizeSupplementPayload clamps strings, enums, time, and bounded arrays', () => {
  const item = {
    ...INITIAL_DEMO_SUPPLEMENTS[0],
    name: 'X'.repeat(300),
    ingredients: Array.from({ length: 25 }, (_, i) => ({
      name: `Wirkstoff ${i}`,
      amount: `${i + 10} mg`,
    })),
    recommendedTime: 'invalid',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6] as (0 | 1 | 2 | 3 | 4 | 5 | 6)[],
  };
  const payload = sanitizeSupplementPayload('user_abc', item);
  assert.equal(payload.name.length, BLUEPRINT_LIMITS.supplementNameMaxLength);
  assert.equal(payload.ingredients.length, BLUEPRINT_LIMITS.supplementIngredientsMax);
  assert.equal(payload.recommendedTime, '08:00');
  assert.equal(payload.ownerId, 'user_abc');
  assert.deepEqual(payload.daysOfWeek, [0, 1, 2, 3, 4, 5, 6]);
});

test('sanitizeDailyLogPayload and sanitizeSymptomLogPayload clamp bounds safely', () => {
  const daily = sanitizeDailyLogPayload({
    ownerId: 'user_abc',
    dateKey: '2026-12-03',
    takenIds: ['a', 'b'],
    totalCount: 3,
    waterMl: 50000,
    waterGoalMl: 100,
    weightKg: 76.94,
    fastingProtocol: '16:8',
    mood: 'good',
    routinesCompletedIds: ['r1'],
    sportCompletedIds: [],
  });
  assert.equal(daily.waterMl, 20000);
  assert.equal(daily.waterGoalMl, 500);
  assert.equal(daily.weightKg, 76.9);

  const symptom = sanitizeSymptomLogPayload('user_abc', {
    id: 'sym-1',
    recordedAt: '2026-12-03T08:00:00.000Z',
    backdateLabel: 'Vor 30 Min.',
    intensity: 15,
    severityLabel: 'Stark spürbar',
    tags: Array.from({ length: 14 }, (_, i) => `Tag ${i}`),
    note: 'N'.repeat(900),
  });
  assert.equal(symptom.intensity, 10);
  assert.equal(symptom.tags.length, BLUEPRINT_LIMITS.symptomTagsMax);
  assert.equal(symptom.note.length, BLUEPRINT_LIMITS.symptomNoteMaxLength);
});

test('sanitizeHealthProfilePayload and sanitizeReflectionSummaryPayload match rules constraints', () => {
  const profile = sanitizeHealthProfilePayload({
    ownerId: 'user_abc',
    platformStyle: 'android',
    hapticsEnabled: true,
    waterGoalMl: 2500,
    weightGoalKg: 74.5,
    bodyHeightCm: 178,
    supplementViewMode: 'cards',
    healthVitals: null,
  });
  assert.equal(profile.platformStyle, 'android');
  assert.equal(profile.latestSystolic, undefined);

  const session = createInitialPsychoanalysisSession();
  session.entries.push({
    id: 'e1',
    author: 'user',
    modality: 'voice',
    text: 'Ein Gedanke [Pause 4s] weiter.',
    createdAt: '2026-12-03T08:10:00.000Z',
    motifTags: ['Traum'],
  });
  session.closedAt = '2026-12-03T08:20:00.000Z';
  const summary = sanitizeReflectionSummaryPayload('user_abc', session);
  assert.equal(summary.status, 'closed');
  assert.equal(summary.pauseCount, 1);
  assert.deepEqual(summary.motifTags, ['Traum']);
});
