import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_PROVIDER_CATALOG,
  buildBioAdvisorContextText,
  buildDefaultQuickQuestions,
  isPlaceholderSecret,
  isValidAiProvider,
  parseStructuredAiAnalysis,
  sanitizeChatHistory,
  type BioAdvisorContext,
} from './ai-advisor-engine';

const SAMPLE_CONTEXT: BioAdvisorContext = {
  todayKey: '2026-11-30',
  supplements: [
    {
      name: 'Eisenbisglycinat + Vitamin C',
      dosagePerServing: '1 Kapsel',
      recommendedTime: '07:00',
      takenToday: true,
    },
    {
      name: 'Magnesiumbisglycinat',
      dosagePerServing: '2 Kapseln',
      recommendedTime: '21:30',
      takenToday: false,
    },
  ],
  weeklyAdherencePercent: 84,
  currentStreakDays: 5,
  weeklyHistory: [
    {
      dateKey: '2026-11-29',
      weekdayShort: 'So',
      percent: 100,
      takenCount: 3,
      totalCount: 3,
    },
    {
      dateKey: '2026-11-30',
      weekdayShort: 'Mo',
      percent: 67,
      takenCount: 2,
      totalCount: 3,
    },
  ],
  waterIntakeMl: 1250,
  waterGoalMl: 2500,
  routinesCompleted: 2,
  routinesTotal: 3,
  sportSessions: [
    {
      title: 'Zone-2-Lauf',
      time: '17:30',
      durationMin: 40,
      intensity: 'moderat',
      completed: false,
    },
  ],
  weight: {
    latestKg: 76.4,
    goalKg: 75.0,
    delta7DaysKg: -1.2,
    bmi: 24.1,
    bmiLabel: 'Normalgewicht',
  },
  fastingTodayProtocol: '18:6',
  fastingDaysLast7: 3,
  moodToday: 'gut',
  moodTodayNote: 'Super Energie',
  healthVitals: null,
  bloodwork: {
    labName: 'MVZ Labor',
    labDate: '2026-11-30',
    markers: [
      {
        name: 'Vitamin D (25-OH)',
        value: 24.5,
        unit: 'ng/ml',
        status: 'niedrig',
        referenceRange: '30 - 80 ng/ml',
      },
    ],
  },
};

test('AI_PROVIDER_CATALOG registers gemini, gpt, claude, and grok', () => {
  const ids = AI_PROVIDER_CATALOG.map((p) => p.id);
  assert.deepEqual(ids, ['gemini', 'gpt', 'claude', 'grok']);
  assert.equal(isValidAiProvider('claude'), true);
  assert.equal(isValidAiProvider('unknown'), false);
});

test('isPlaceholderSecret flags placeholder strings and accepts real key shapes', () => {
  assert.equal(isPlaceholderSecret(undefined), true);
  assert.equal(isPlaceholderSecret(''), true);
  assert.equal(isPlaceholderSecret('DEIN_OPENAI_API_KEY'), true);
  assert.equal(isPlaceholderSecret('YOUR_ANTHROPIC_API_KEY'), true);
  assert.equal(isPlaceholderSecret('PLACEHOLDER_KEY'), true);
  assert.equal(isPlaceholderSecret('sk-live-real-token-987654321'), false);
});

test('buildBioAdvisorContextText serializes supplements, 7-day history, weight, fasting, and bloodwork', () => {
  const text = buildBioAdvisorContextText(SAMPLE_CONTEXT);
  assert.ok(text.includes('Eisenbisglycinat + Vitamin C'));
  assert.ok(text.includes('Supplement-History (7 Tage)'));
  assert.ok(text.includes('76.4 kg'));
  assert.ok(text.includes('18:6'));
  assert.ok(text.includes('Vitamin D (25-OH): 24.5 ng/ml'));
});

test('parseStructuredAiAnalysis handles fenced JSON cleanly and rejects empty input', () => {
  const raw = '```json\n{"summary":"Sehr stabiler Tagesplan.","recommendations":[{"title":"Vitamin D konstant einnehmen","detail":"Mit einer fetthaltigen Mahlzeit nach dem Fastenfenster.","category":"Blutwerte","priority":"hoch"}],"suggestedQuestions":["Wie kombiniere ich Eisen mit Kaffee?"]}\n```';
  const parsed = parseStructuredAiAnalysis(raw, 'gemini', 'gemini-4-hydrogen');

  assert.ok(parsed);
  assert.equal(parsed.provider, 'gemini');
  assert.equal(parsed.recommendations.length, 1);
  assert.equal(parsed.recommendations[0].priority, 'hoch');
  assert.equal(parsed.suggestedQuestions.length, 1);
  assert.equal(parseStructuredAiAnalysis('keine json struktur', 'gpt', 'gpt-4o-mini'), null);
});

test('sanitizeChatHistory bounds turns and strips malformed entries', () => {
  const history = sanitizeChatHistory([
    { role: 'user', content: '  Hallo  ' },
    { role: 'system', content: 'ignored' },
    { role: 'assistant', content: 'Antwort' },
  ]);
  assert.equal(history.length, 2);
  assert.equal(history[0].content, 'Hallo');
});

test('buildDefaultQuickQuestions adapts to flagged bloodwork and active fasting', () => {
  const qs = buildDefaultQuickQuestions(SAMPLE_CONTEXT);
  assert.equal(qs.length, 3);
  assert.ok(qs[0].includes('Blutwerte'));
  assert.ok(qs[1].includes('18:6'));
});
