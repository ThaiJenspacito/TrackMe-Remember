import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_HIDDEN_VISIBILITY_PREFS,
  DEFAULT_VISIBILITY_PREFS,
  MINIMAL_VISIBILITY_PREFS,
  VISIBILITY_TOGGLE_ITEMS,
  countEnabledVisibilityModules,
  getVisibleOverviewTabs,
  normalizeVisibilityPrefs,
  resolveActiveOverviewTab,
  toggleVisibilityGroup,
} from './personalization-engine';

test('normalizeVisibilityPrefs defaults missing keys to true and preserves explicit booleans', () => {
  const normalized = normalizeVisibilityPrefs({
    showBioRing: false,
    showCompactTimeline: false,
    showWeightControl: false,
    showHoverMenus: false,
    showWaterTracker: 'invalid',
  });

  assert.equal(normalized.showBioRing, false);
  assert.equal(normalized.showCompactTimeline, false);
  assert.equal(normalized.showWeightControl, false);
  assert.equal(normalized.showHoverMenus, false);
  assert.equal(normalized.showWaterTracker, true);
  assert.equal(normalized.showAiAdvisor, true);
});

test('countEnabledVisibilityModules accurately counts full, minimal, and all-hidden presets', () => {
  const full = countEnabledVisibilityModules(DEFAULT_VISIBILITY_PREFS);
  assert.equal(full.enabled, VISIBILITY_TOGGLE_ITEMS.length);
  assert.equal(full.total, 15);

  const minimal = countEnabledVisibilityModules(MINIMAL_VISIBILITY_PREFS);
  assert.equal(minimal.enabled, 5);
  assert.equal(minimal.total, 15);

  const hidden = countEnabledVisibilityModules(ALL_HIDDEN_VISIBILITY_PREFS);
  assert.equal(hidden.enabled, 0);
  assert.equal(hidden.total, 15);
});

test('every category in VISIBILITY_TOGGLE_ITEMS can be individually toggled off and back on', () => {
  for (const item of VISIBILITY_TOGGLE_ITEMS) {
    const offPrefs = { ...DEFAULT_VISIBILITY_PREFS, [item.key]: false };
    assert.equal(offPrefs[item.key], false, `Expected ${item.key} to switch off`);
    const onPrefs = { ...offPrefs, [item.key]: true };
    assert.equal(onPrefs[item.key], true, `Expected ${item.key} to switch back on`);
  }
});

test('toggleVisibilityGroup turns an entire group off when all enabled, and back on otherwise', () => {
  const afterOff = toggleVisibilityGroup(DEFAULT_VISIBILITY_PREFS, 'werte');
  assert.equal(afterOff.showWeightControl, false);
  assert.equal(afterOff.showWaterTracker, false);
  assert.equal(afterOff.showFastingTracker, false);
  assert.equal(afterOff.showDailyMood, false);
  // Other groups stay untouched
  assert.equal(afterOff.showBioRing, true);
  assert.equal(afterOff.showAiAdvisor, true);

  const afterOn = toggleVisibilityGroup(afterOff, 'werte');
  assert.equal(afterOn.showWeightControl, true);
  assert.equal(afterOn.showWaterTracker, true);
  assert.equal(afterOn.showFastingTracker, true);
  assert.equal(afterOn.showDailyMood, true);
});

test('getVisibleOverviewTabs hides empty tabs and keeps plan always available', () => {
  assert.deepEqual(getVisibleOverviewTabs(DEFAULT_VISIBILITY_PREFS), [
    'plan',
    'body',
    'routines',
    'vitals',
    'reflection',
  ]);

  assert.deepEqual(getVisibleOverviewTabs(ALL_HIDDEN_VISIBILITY_PREFS), ['plan']);

  assert.equal(
    resolveActiveOverviewTab('body', {
      ...DEFAULT_VISIBILITY_PREFS,
      showWeightControl: false,
      showFastingTracker: false,
      showDailyMood: false,
    }),
    'plan'
  );
});
