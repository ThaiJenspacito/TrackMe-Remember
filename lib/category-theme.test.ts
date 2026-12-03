import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_THEMES,
  getCategoryTheme,
  getSlotCircadianStyle,
} from './category-theme';
import type { OverviewTabId } from './personalization-engine';
import type { TimeSlotId } from '@/types/supplement';

const ALL_TABS: OverviewTabId[] = ['plan', 'body', 'routines', 'vitals', 'reflection'];
const ALL_SLOTS: TimeSlotId[] = [
  'morning_fasted',
  'breakfast',
  'lunch',
  'afternoon',
  'dinner',
  'before_sleep',
];

test('every main category has a distinct subtle tonal identity', () => {
  const tones = ALL_TABS.map((id) => getCategoryTheme(id).tone);
  const uniqueTones = new Set(tones);
  assert.equal(uniqueTones.size, ALL_TABS.length);

  for (const id of ALL_TABS) {
    const theme = CATEGORY_THEMES[id];
    assert.equal(theme.id, id);
    assert.ok(theme.label.length > 0);
    assert.ok(theme.subtitle.length > 0);
    assert.ok(theme.tabActiveClass.includes(theme.tone));
    assert.ok(theme.bannerClass.includes(theme.tone));
    assert.ok(theme.cardSurfaceClass.includes(theme.tone));
  }
});

test('circadian slot styles provide subtle tonal separation from morning to night', () => {
  for (const slot of ALL_SLOTS) {
    const style = getSlotCircadianStyle(slot);
    assert.ok(style.labelClass.startsWith('text-'));
    assert.ok(style.rangeClass.startsWith('text-'));
    assert.ok(style.dividerClass.startsWith('border-'));
  }

  assert.notEqual(
    getSlotCircadianStyle('morning_fasted').labelClass,
    getSlotCircadianStyle('before_sleep').labelClass
  );
});
