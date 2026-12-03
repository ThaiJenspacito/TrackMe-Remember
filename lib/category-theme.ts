import type { OverviewTabId } from './personalization-engine';
import type { TimeSlotId } from '@/types/supplement';

export type CategoryTone = 'emerald' | 'amber' | 'sky' | 'rose' | 'indigo';

export interface CategoryThemeConfig {
  id: OverviewTabId;
  tone: CategoryTone;
  label: string;
  subtitle: string;
  tabActiveClass: string;
  tabInactiveIconClass: string;
  tabIndicatorClass: string;
  bannerClass: string;
  bannerIconBoxClass: string;
  bannerKickerClass: string;
  bannerMetaClass: string;
  cardSurfaceClass: string;
  quickTileActiveClass: string;
  quickTileIdleClass: string;
  quickTileLabelClass: string;
}

/**
 * Calm, low-saturation tonal system for the 5 Health Planner categories.
 * Keeps dark canvas neutral (~60%), surfaces restrained (~30%), and applies
 * a distinct subtle tint (~10%) per category for instant visual orientation.
 */
export const CATEGORY_THEMES: Record<OverviewTabId, CategoryThemeConfig> = {
  plan: {
    id: 'plan',
    tone: 'emerald',
    label: 'Plan',
    subtitle: 'Einnahmeplan · Chronobiologie · Wochen-Serie',
    tabActiveClass:
      'bg-emerald-500/18 text-emerald-100 border border-emerald-400/35 shadow-[inset_0_1px_0_rgba(167,243,208,0.18)]',
    tabInactiveIconClass: 'text-emerald-400/75',
    tabIndicatorClass: 'bg-emerald-400',
    bannerClass:
      'bg-gradient-to-r from-emerald-950/38 via-[#0D1424]/88 to-[#0D1424]/82 border-emerald-400/20',
    bannerIconBoxClass: 'bg-emerald-500/14 border-emerald-400/28 text-emerald-300',
    bannerKickerClass: 'text-emerald-300/90',
    bannerMetaClass: 'text-emerald-200/85',
    cardSurfaceClass: 'bg-[#0C161D]/78 border-emerald-400/16',
    quickTileActiveClass: 'bg-emerald-500/14 border-emerald-400/35',
    quickTileIdleClass: 'bg-[#0C161D]/75 border-emerald-400/14 hover:border-emerald-400/28',
    quickTileLabelClass: 'text-emerald-300',
  },
  body: {
    id: 'body',
    tone: 'amber',
    label: 'Körper',
    subtitle: 'Gewicht · Fasten · Tagesbefinden',
    tabActiveClass:
      'bg-amber-500/18 text-amber-100 border border-amber-400/35 shadow-[inset_0_1px_0_rgba(253,230,138,0.18)]',
    tabInactiveIconClass: 'text-amber-300/75',
    tabIndicatorClass: 'bg-amber-300',
    bannerClass:
      'bg-gradient-to-r from-amber-950/34 via-[#12141E]/88 to-[#0D1424]/82 border-amber-400/20',
    bannerIconBoxClass: 'bg-amber-500/14 border-amber-400/28 text-amber-300',
    bannerKickerClass: 'text-amber-300/90',
    bannerMetaClass: 'text-amber-200/85',
    cardSurfaceClass: 'bg-[#14151E]/78 border-amber-400/16',
    quickTileActiveClass: 'bg-amber-500/14 border-amber-400/35',
    quickTileIdleClass: 'bg-[#14151E]/75 border-amber-400/14 hover:border-amber-400/28',
    quickTileLabelClass: 'text-amber-300',
  },
  routines: {
    id: 'routines',
    tone: 'sky',
    label: 'Routinen',
    subtitle: 'Wasser · Morgenstart · Sport & Training',
    tabActiveClass:
      'bg-sky-500/18 text-sky-100 border border-sky-400/35 shadow-[inset_0_1px_0_rgba(186,230,253,0.18)]',
    tabInactiveIconClass: 'text-sky-300/75',
    tabIndicatorClass: 'bg-sky-300',
    bannerClass:
      'bg-gradient-to-r from-sky-950/38 via-[#0D1524]/88 to-[#0D1424]/82 border-sky-400/20',
    bannerIconBoxClass: 'bg-sky-500/14 border-sky-400/28 text-sky-300',
    bannerKickerClass: 'text-sky-300/90',
    bannerMetaClass: 'text-sky-200/85',
    cardSurfaceClass: 'bg-[#0C1524]/78 border-sky-400/16',
    quickTileActiveClass: 'bg-sky-500/14 border-sky-400/35',
    quickTileIdleClass: 'bg-[#0C1524]/75 border-sky-400/14 hover:border-sky-400/28',
    quickTileLabelClass: 'text-sky-300',
  },
  vitals: {
    id: 'vitals',
    tone: 'rose',
    label: 'Vital',
    subtitle: 'Vitalwerte · Symptome · Labor & KI-Berater',
    tabActiveClass:
      'bg-rose-500/18 text-rose-100 border border-rose-400/35 shadow-[inset_0_1px_0_rgba(254,205,211,0.18)]',
    tabInactiveIconClass: 'text-rose-300/75',
    tabIndicatorClass: 'bg-rose-300',
    bannerClass:
      'bg-gradient-to-r from-rose-950/34 via-[#141320]/88 to-[#0D1424]/82 border-rose-400/20',
    bannerIconBoxClass: 'bg-rose-500/14 border-rose-400/28 text-rose-300',
    bannerKickerClass: 'text-rose-300/90',
    bannerMetaClass: 'text-rose-200/85',
    cardSurfaceClass: 'bg-[#141220]/78 border-rose-400/16',
    quickTileActiveClass: 'bg-rose-500/14 border-rose-400/35',
    quickTileIdleClass: 'bg-[#141220]/75 border-rose-400/14 hover:border-rose-400/28',
    quickTileLabelClass: 'text-rose-300',
  },
  reflection: {
    id: 'reflection',
    tone: 'indigo',
    label: 'Reflexion',
    subtitle: 'Geschützter Sprach- & Gedankenraum',
    tabActiveClass:
      'bg-indigo-500/20 text-indigo-100 border border-indigo-400/38 shadow-[inset_0_1px_0_rgba(199,210,254,0.18)]',
    tabInactiveIconClass: 'text-indigo-300/75',
    tabIndicatorClass: 'bg-indigo-300',
    bannerClass:
      'bg-gradient-to-r from-indigo-950/42 via-[#101325]/88 to-[#0D1424]/82 border-indigo-400/22',
    bannerIconBoxClass: 'bg-indigo-500/15 border-indigo-400/28 text-indigo-300',
    bannerKickerClass: 'text-indigo-300/90',
    bannerMetaClass: 'text-indigo-200/85',
    cardSurfaceClass: 'bg-[#0F1326]/80 border-indigo-400/18',
    quickTileActiveClass: 'bg-indigo-500/15 border-indigo-400/35',
    quickTileIdleClass: 'bg-[#0F1326]/75 border-indigo-400/14 hover:border-indigo-400/28',
    quickTileLabelClass: 'text-indigo-300',
  },
};

export interface SlotCircadianStyle {
  labelClass: string;
  rangeClass: string;
  dividerClass: string;
}

/**
 * Subtle circadian time-of-day header cues for supplement slots inside "Plan":
 * Morning -> soft warm amber, Midday/Meals -> calm sage/emerald, Evening/Sleep -> quiet indigo.
 */
export function getSlotCircadianStyle(slotId: TimeSlotId): SlotCircadianStyle {
  switch (slotId) {
    case 'morning_fasted':
      return {
        labelClass: 'text-amber-200/90',
        rangeClass: 'text-amber-300/65',
        dividerClass: 'border-amber-400/15',
      };
    case 'breakfast':
    case 'lunch':
      return {
        labelClass: 'text-emerald-200/90',
        rangeClass: 'text-emerald-300/65',
        dividerClass: 'border-emerald-400/15',
      };
    case 'afternoon':
      return {
        labelClass: 'text-sky-200/90',
        rangeClass: 'text-sky-300/65',
        dividerClass: 'border-sky-400/15',
      };
    case 'dinner':
    case 'before_sleep':
      return {
        labelClass: 'text-indigo-200/90',
        rangeClass: 'text-indigo-300/65',
        dividerClass: 'border-indigo-400/15',
      };
  }
}

export function getCategoryTheme(tabId: OverviewTabId): CategoryThemeConfig {
  return CATEGORY_THEMES[tabId];
}
