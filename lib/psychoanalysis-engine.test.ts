import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendVerbatimSegment,
  buildFallbackReflectiveImpulse,
  buildWaveformBars,
  countPauseMarkers,
  formatPauseMarker,
  formatSessionTimer,
  toggleMotifTagOnEntry,
  type PsychoanalysisEntry,
} from './psychoanalysis-engine';

test('appendVerbatimSegment preserves pauses >= 2.5s verbatim and keeps slips intact', () => {
  const first = appendVerbatimSegment('', 'Ich wollte eigentlich sagen, also', 0);
  assert.equal(first.text, 'Ich wollte eigentlich sagen, also');
  assert.equal(first.insertedPause, false);

  const afterLongPause = appendVerbatimSegment(
    first.text,
    'es fühlt sich seltsam vertraut an',
    4.2
  );
  assert.equal(
    afterLongPause.text,
    'Ich wollte eigentlich sagen, also [Pause 4s] es fühlt sich seltsam vertraut an'
  );
  assert.equal(afterLongPause.insertedPause, true);
  assert.equal(countPauseMarkers(afterLongPause.text), 1);

  const afterShortGap = appendVerbatimSegment(afterLongPause.text, 'wie damals', 1.1);
  assert.equal(afterShortGap.insertedPause, false);
  assert.equal(countPauseMarkers(afterShortGap.text), 1);
});

test('formatPauseMarker and formatSessionTimer format cleanly', () => {
  assert.equal(formatPauseMarker(6.6), '[Pause 7s]');
  assert.equal(formatSessionTimer(0), '00:00');
  assert.equal(formatSessionTimer(134), '02:14');
});

test('buildWaveformBars creates deterministic bounded bar arrays', () => {
  const bars = buildWaveformBars('Freie Assoziation beim Gehen', 16);
  assert.equal(bars.length, 16);
  assert.ok(bars.every((h) => h >= 18 && h <= 92));
});

test('toggleMotifTagOnEntry adds and removes post-session motif tags cleanly', () => {
  const entries: PsychoanalysisEntry[] = [
    {
      id: 'e1',
      author: 'user',
      modality: 'voice',
      text: 'Ich hatte heute Nacht einen Traum vom Bahnhof.',
      createdAt: '2026-12-02T08:00:00.000Z',
      motifTags: [],
    },
  ];

  const added = toggleMotifTagOnEntry(entries, 'e1', 'Traum');
  assert.deepEqual(added[0].motifTags, ['Traum']);

  const addedSecond = toggleMotifTagOnEntry(added, 'e1', 'Wiederkehr');
  assert.deepEqual(addedSecond[0].motifTags, ['Traum', 'Wiederkehr']);

  const removed = toggleMotifTagOnEntry(addedSecond, 'e1', 'Traum');
  assert.deepEqual(removed[0].motifTags, ['Wiederkehr']);
});

test('buildFallbackReflectiveImpulse adapts gently to dream motifs and pauses', () => {
  const dreamImpulse = buildFallbackReflectiveImpulse([
    {
      id: 'e1',
      author: 'user',
      modality: 'voice',
      text: 'Ich habe von einem leeren Haus geträumt.',
      createdAt: '2026-12-02T08:00:00.000Z',
      motifTags: [],
    },
  ]);
  assert.ok(dreamImpulse.toLowerCase().includes('traum'));

  const pauseImpulse = buildFallbackReflectiveImpulse([
    {
      id: 'e2',
      author: 'user',
      modality: 'voice',
      text: 'Manchmal merke ich [Pause 5s] dass ich ausweiche.',
      createdAt: '2026-12-02T08:01:00.000Z',
      motifTags: [],
    },
  ]);
  assert.ok(pauseImpulse.toLowerCase().includes('pause'));
});
