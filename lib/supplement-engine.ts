import type {
  AccentTone,
  ActiveIngredient,
  ConflictResolution,
  DosageForm,
  GeminiScanAnalysis,
  ReminderSettings,
  SupplementItem,
  SynergyMatch,
  TakenTodayMap,
  TimeSlotDefinition,
  TimeSlotId,
  WeekdayIndex,
} from '../types/supplement';

export const WEEKDAY_OPTIONS: ReadonlyArray<{ id: WeekdayIndex; short: string; label: string }> = [
  { id: 1, short: 'Mo', label: 'Montag' },
  { id: 2, short: 'Di', label: 'Dienstag' },
  { id: 3, short: 'Mi', label: 'Mittwoch' },
  { id: 4, short: 'Do', label: 'Donnerstag' },
  { id: 5, short: 'Fr', label: 'Freitag' },
  { id: 6, short: 'Sa', label: 'Samstag' },
  { id: 0, short: 'So', label: 'Sonntag' },
];

export const ALL_WEEKDAYS: WeekdayIndex[] = [1, 2, 3, 4, 5, 6, 0];
export const WORKDAYS_ONLY: WeekdayIndex[] = [1, 2, 3, 4, 5];

export function normalizeDaysOfWeek(raw?: unknown): WeekdayIndex[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [...ALL_WEEKDAYS];
  }
  const set = new Set<WeekdayIndex>();
  for (const val of raw) {
    const n = Number(val);
    if (Number.isInteger(n) && n >= 0 && n <= 6) {
      set.add(n as WeekdayIndex);
    }
  }
  if (set.size === 0) return [...ALL_WEEKDAYS];
  // Keep Monday-first display order
  return ALL_WEEKDAYS.filter((day) => set.has(day));
}

export function toggleWeekdayInSchedule(
  current: WeekdayIndex[] | undefined,
  day: WeekdayIndex
): WeekdayIndex[] {
  const normalized = normalizeDaysOfWeek(current);
  if (normalized.includes(day)) {
    // Keep at least one weekday selected so a supplement is never silently orphaned
    if (normalized.length <= 1) return normalized;
    return normalized.filter((d) => d !== day);
  }
  return ALL_WEEKDAYS.filter((d) => d === day || normalized.includes(d));
}

export function isSupplementScheduledForDate(
  item: Pick<SupplementItem, 'daysOfWeek'>,
  date: Date = new Date()
): boolean {
  const days = normalizeDaysOfWeek(item.daysOfWeek);
  const weekday = date.getDay() as WeekdayIndex;
  return days.includes(weekday);
}

export function filterSupplementsForDate(
  items: SupplementItem[],
  date: Date = new Date()
): { scheduledToday: SupplementItem[]; pausedToday: SupplementItem[] } {
  const scheduledToday: SupplementItem[] = [];
  const pausedToday: SupplementItem[] = [];
  for (const item of items) {
    if (isSupplementScheduledForDate(item, date)) {
      scheduledToday.push(item);
    } else {
      pausedToday.push(item);
    }
  }
  return { scheduledToday, pausedToday };
}

export function formatDaysOfWeekDE(days?: WeekdayIndex[]): string {
  const normalized = normalizeDaysOfWeek(days);
  if (normalized.length === 7) return 'Täglich';
  const key = normalized.join(',');
  if (key === '1,2,3,4,5') return 'Mo–Fr';
  if (key === '6,0') return 'Sa, So';
  return normalized
    .map((d) => WEEKDAY_OPTIONS.find((opt) => opt.id === d)?.short ?? '')
    .filter(Boolean)
    .join(', ');
}

export const TIME_SLOTS: TimeSlotDefinition[] = [
  {
    id: 'morning_fasted',
    label: 'Morgens nüchtern',
    shortLabel: 'Nüchtern',
    defaultTime: '07:00',
    windowRange: '06:30 – 07:30',
    chronobiologyNote: 'Hohe Magensäure-Aufnahme ohne Nahrungskonkurrenz',
    order: 0,
  },
  {
    id: 'breakfast',
    label: 'Zum Frühstück',
    shortLabel: 'Frühstück',
    defaultTime: '08:15',
    windowRange: '07:45 – 09:30',
    chronobiologyNote: 'Ideal für fettlösliche Vitamine & zirkadianen Energie-Start',
    order: 1,
  },
  {
    id: 'lunch',
    label: 'Mittags',
    shortLabel: 'Mittag',
    defaultTime: '12:30',
    windowRange: '12:00 – 14:00',
    chronobiologyNote: 'Stabile Resorption zur Hauptmahlzeit mit ausreichend Abstand zum Morgen',
    order: 2,
  },
  {
    id: 'afternoon',
    label: 'Nachmittags',
    shortLabel: 'Nachmittag',
    defaultTime: '15:30',
    windowRange: '15:00 – 17:00',
    chronobiologyNote: 'Sicherer 3-Stunden-Abstand zu Morgen- und Abend-Mineralstoffen',
    order: 3,
  },
  {
    id: 'dinner',
    label: 'Zum Abendessen',
    shortLabel: 'Abendessen',
    defaultTime: '19:00',
    windowRange: '18:30 – 20:30',
    chronobiologyNote: 'Gute Verträglichkeit für Mineralstoffe und Lipide am Abend',
    order: 4,
  },
  {
    id: 'before_sleep',
    label: 'Vor dem Schlafen',
    shortLabel: 'Schlaf',
    defaultTime: '21:30',
    windowRange: '21:00 – 22:30',
    chronobiologyNote: 'Unterstützt Parasympathikus, Tiefschlaf & nächtliche Regeneration',
    order: 5,
  },
];

export const SLOT_BY_ID: Record<TimeSlotId, TimeSlotDefinition> = TIME_SLOTS.reduce(
  (acc, slot) => {
    acc[slot.id] = slot;
    return acc;
  },
  {} as Record<TimeSlotId, TimeSlotDefinition>
);

export const VALID_DOSAGE_FORMS: DosageForm[] = [
  'Kapsel',
  'Tropfen',
  'Pulver',
  'Tablette',
  'Softgel',
];

export const INITIAL_DEMO_SUPPLEMENTS: SupplementItem[] = [
  {
    id: 'demo-iron-vitc',
    name: 'Eisenbisglycinat + Vitamin C',
    brand: 'BioPure Lab',
    dosageForm: 'Kapsel',
    dosagePerServing: '1 Kapsel (28 mg Eisen · 100 mg Vit. C)',
    servingInstruction: '1 Kapsel mit einem Glas Wasser ca. 45 Min. vor dem Frühstück einnehmen.',
    ingredients: [
      { name: 'Eisen (als Eisenbisglycinat)', amount: '28 mg', nrvPercent: '200 %' },
      { name: 'Vitamin C (Acerola-Extrakt)', amount: '100 mg', nrvPercent: '125 %' },
    ],
    additives: ['Hydroxypropylmethylcellulose (pflanzliche Kapselhülle)'],
    timeSlot: 'morning_fasted',
    recommendedTime: '07:00',
    daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
    whyThisTime:
      'Morgens nüchtern ist der Hepcidin-Spiegel am niedrigsten, wodurch Eisen maximal resorbiert wird. Das enthaltene Vitamin C reduziert dreiwertiges Eisen und steigert die Bioverfügbarkeit spürbar. Mindestens 45 Minuten Abstand zu Kaffee einhalten.',
    conflictResolution: null,
    synergies: [
      {
        withSupplementName: 'Vitamin C (integriert)',
        benefit: 'Fördert die Eisen-Resorption im Dünndarm um bis zu 3-fach',
      },
    ],
    reminderEnabled: true,
    accentTone: 'cyan',
    createdAt: '2026-11-28T07:00:00.000Z',
  },
  {
    id: 'demo-d3-k2',
    name: 'Vitamin D3 + K2 Tropfen',
    brand: 'Nordic Vital',
    dosageForm: 'Tropfen',
    dosagePerServing: '2 Tropfen (2.000 IE D3 · 100 µg K2)',
    servingInstruction: 'Täglich 2 Tropfen direkt zu einer fetthaltigen Mahlzeit einnehmen.',
    ingredients: [
      { name: 'Vitamin D3 (Cholecalciferol)', amount: '50 µg (2.000 IE)', nrvPercent: '1000 %' },
      { name: 'Vitamin K2 (all-trans MK-7)', amount: '100 µg', nrvPercent: '133 %' },
    ],
    additives: ['MCT-Öl aus Kokosnuss (Trägeröl)'],
    timeSlot: 'breakfast',
    recommendedTime: '08:15',
    daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
    whyThisTime:
      'Vitamin D3 und K2 sind fettlöslich und benötigen Nahrungsfette sowie das MCT-Trägeröl für eine optimale Aufnahme. Die morgendliche Einnahme unterstützt zudem den zirkadianen Cortisol-Melatonin-Rhythmus und vermeidet abendliche Wachheit.',
    conflictResolution: null,
    synergies: [
      {
        withSupplementName: 'Vitamin K2 MK-7',
        benefit: 'Steuert die gezielte Calcium-Einlagerung in Knochen statt Gefäße',
      },
    ],
    reminderEnabled: true,
    accentTone: 'emerald',
    createdAt: '2026-11-28T08:15:00.000Z',
  },
  {
    id: 'demo-magnesium',
    name: 'Magnesiumbisglycinat',
    brand: 'CellBalance',
    dosageForm: 'Kapsel',
    dosagePerServing: '2 Kapseln (300 mg elementares Mg)',
    servingInstruction: 'Abends 2 Kapseln mit ausreichend stillem Wasser einnehmen.',
    ingredients: [
      { name: 'Magnesium (als Bisglycinat-Chelat)', amount: '300 mg', nrvPercent: '80 %' },
      { name: 'L-Glycin (gebunden)', amount: '1.800 mg' },
    ],
    additives: ['Pflanzliche Cellulosekapsel (vegan)', 'Ohne Magnesiumstearat'],
    timeSlot: 'before_sleep',
    recommendedTime: '21:30',
    daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
    whyThisTime:
      'Die chelatierte Glycin-Verbindung beruhigt das zentrale Nervensystem, fördert die GABA-Aktivität und vertieft die nächtliche Regenerationsphase. Gleichzeitig entsteht ein optimaler 14-Stunden-Abstand zur morgendlichen Eisen-Einnahme.',
    conflictResolution: {
      withSupplementName: 'Eisenbisglycinat + Vitamin C',
      minGapHours: 3,
      summary:
        'Automatisch auf 21:30 Uhr verschoben, um die Eisenaufnahme am Morgen nicht zu blockieren.',
    },
    synergies: [
      {
        withSupplementName: 'Vitamin D3 + K2 Tropfen',
        benefit: 'Magnesium dient als essentieller Kofaktor für die Vitamin-D-Aktivierung',
      },
    ],
    reminderEnabled: true,
    accentTone: 'amber',
    createdAt: '2026-11-28T21:30:00.000Z',
  },
];

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  pushEnabled: true,
  emailEnabled: true,
  emailAddress: 'max.mustermann@biohealth.de',
  snoozeMinutes: 15,
  quietHoursEnabled: true,
  quietHoursStart: '22:30',
  quietHoursEnd: '06:30',
  platformStyle: 'ios',
  hapticsEnabled: true,
  appIconBadgeEnabled: true,
  appIconBadgeMode: 'remaining',
};

export function parseTimeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return 0;
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return hours * 60 + minutes;
}

export function getHourGap(timeA: string, timeB: string): number {
  const diffMin = Math.abs(parseTimeToMinutes(timeA) - parseTimeToMinutes(timeB));
  return Math.round((diffMin / 60) * 10) / 10;
}

export function isTimeInQuietHours(
  timeHHMM: string,
  quietStart: string,
  quietEnd: string
): boolean {
  const t = parseTimeToMinutes(timeHHMM);
  const start = parseTimeToMinutes(quietStart);
  const end = parseTimeToMinutes(quietEnd);
  if (start === end) return false;
  if (start < end) {
    return t >= start && t < end;
  }
  // Overnight quiet window (e.g. 22:30 -> 06:30)
  return t >= start || t < end;
}

export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateDailyProgress(
  supplements: SupplementItem[],
  takenToday: TakenTodayMap
): {
  takenCount: number;
  totalCount: number;
  percentage: number;
  nextDue: SupplementItem | null;
} {
  const sorted = sortSupplementsChronologically(supplements);
  const totalCount = sorted.length;
  const takenCount = sorted.filter((s) => Boolean(takenToday[s.id])).length;
  const percentage = totalCount === 0 ? 0 : Math.round((takenCount / totalCount) * 100);
  const nextDue = sorted.find((s) => !takenToday[s.id]) ?? null;
  return { takenCount, totalCount, percentage, nextDue };
}

export function sortSupplementsChronologically(
  supplements: SupplementItem[]
): SupplementItem[] {
  return [...supplements].sort((a, b) => {
    const orderDiff = (SLOT_BY_ID[a.timeSlot]?.order ?? 99) - (SLOT_BY_ID[b.timeSlot]?.order ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return parseTimeToMinutes(a.recommendedTime) - parseTimeToMinutes(b.recommendedTime);
  });
}

export function groupSupplementsBySlot(
  supplements: SupplementItem[]
): Array<{ slot: TimeSlotDefinition; items: SupplementItem[] }> {
  const sorted = sortSupplementsChronologically(supplements);
  return TIME_SLOTS.map((slot) => ({
    slot,
    items: sorted.filter((item) => item.timeSlot === slot.id),
  })).filter((group) => group.items.length > 0);
}

function getIngredientCorpus(
  name: string,
  ingredients: ActiveIngredient[]
): string {
  return `${name} ${ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
}

function hasSubstance(corpus: string, patterns: RegExp[]): boolean {
  return patterns.some((regex) => regex.test(corpus));
}

const SUBSTANCE_PATTERNS = {
  iron: [/\beisen\b/, /\biron\b/, /ferro/, /eisenbisglycinat/],
  vitaminC: [/vitamin\s*c/, /ascorb/, /acerola/],
  vitaminD: [/vitamin\s*d3?/, /cholecalciferol/],
  vitaminK: [/vitamin\s*k2?/, /menachinon/, /mk-?7/],
  omega3: [/omega[\s-]*3/, /fischöl/, /algenöl/, /\bepa\b/, /\bdha\b/],
  magnesium: [/magnesium/],
  calcium: [/calcium/, /kalzium/],
  zinc: [/\bzink\b/, /\bzinc\b/],
  copper: [/kupfer/, /copper/],
  bVitamins: [/vitamin\s*b/, /b-komplex/, /b12/, /folat/, /methylcobalamin/, /niacin/],
  coq10: [/coq10/, /coenzym\s*q10/, /ubiquinol/, /ubiquinon/],
  sleepAdaptogens: [/ashwagandha/, /l-?theanin/, /melatonin/, /baldrian/, /passionsblume/, /l-?glycin/],
  caffeine: [/koffein/, /caffeine/, /grüntee/, /guarana/, /matcha/],
};

export interface ScheduleOptimizationInput {
  name: string;
  ingredients: ActiveIngredient[];
  preferredSlot?: TimeSlotId;
}

export interface ScheduleOptimizationOutput {
  recommendedSlot: TimeSlotId;
  recommendedTime: string;
  whyThisTime: string;
  conflictResolution: ConflictResolution | null;
  synergies: SynergyMatch[];
  accentTone: AccentTone;
}

/**
 * Deterministic chronobiology and biochemical interaction scheduler.
 * Used both as a verifier/enricher on Gemini Vision results and for manual entries.
 */
export function optimizeScheduleWithRules(
  candidate: ScheduleOptimizationInput,
  existingSupplements: SupplementItem[]
): ScheduleOptimizationOutput {
  const corpus = getIngredientCorpus(candidate.name, candidate.ingredients);
  const existingWithCorpus = existingSupplements.map((item) => ({
    item,
    corpus: getIngredientCorpus(item.name, item.ingredients),
  }));

  const isIron = hasSubstance(corpus, SUBSTANCE_PATTERNS.iron);
  const isVitaminC = hasSubstance(corpus, SUBSTANCE_PATTERNS.vitaminC);
  const isFatSoluble =
    hasSubstance(corpus, SUBSTANCE_PATTERNS.vitaminD) ||
    hasSubstance(corpus, SUBSTANCE_PATTERNS.vitaminK) ||
    hasSubstance(corpus, SUBSTANCE_PATTERNS.omega3);
  const isMagnesium = hasSubstance(corpus, SUBSTANCE_PATTERNS.magnesium);
  const isCalcium = hasSubstance(corpus, SUBSTANCE_PATTERNS.calcium);
  const isZinc = hasSubstance(corpus, SUBSTANCE_PATTERNS.zinc);
  const isCopper = hasSubstance(corpus, SUBSTANCE_PATTERNS.copper);
  const isEnergizing =
    hasSubstance(corpus, SUBSTANCE_PATTERNS.bVitamins) ||
    hasSubstance(corpus, SUBSTANCE_PATTERNS.coq10) ||
    hasSubstance(corpus, SUBSTANCE_PATTERNS.caffeine);
  const isSleepCalming = hasSubstance(corpus, SUBSTANCE_PATTERNS.sleepAdaptogens);

  const existingIron = existingWithCorpus.find((e) =>
    hasSubstance(e.corpus, SUBSTANCE_PATTERNS.iron)
  )?.item;
  const existingFatSoluble = existingWithCorpus.find(
    (e) =>
      hasSubstance(e.corpus, SUBSTANCE_PATTERNS.vitaminD) ||
      hasSubstance(e.corpus, SUBSTANCE_PATTERNS.vitaminK) ||
      hasSubstance(e.corpus, SUBSTANCE_PATTERNS.omega3)
  )?.item;
  const existingCalcium = existingWithCorpus.find((e) =>
    hasSubstance(e.corpus, SUBSTANCE_PATTERNS.calcium)
  )?.item;
  const existingCopper = existingWithCorpus.find((e) =>
    hasSubstance(e.corpus, SUBSTANCE_PATTERNS.copper)
  )?.item;
  const existingZinc = existingWithCorpus.find((e) =>
    hasSubstance(e.corpus, SUBSTANCE_PATTERNS.zinc)
  )?.item;
  const existingMagnesium = existingWithCorpus.find((e) =>
    hasSubstance(e.corpus, SUBSTANCE_PATTERNS.magnesium)
  )?.item;

  let slot: TimeSlotId = candidate.preferredSlot ?? 'breakfast';
  let why =
    'Die Einnahme zu einer ausgewogenen Hauptmahlzeit sorgt für eine ruhige Magenverträglichkeit und konstante Resorption.';
  let conflictResolution: ConflictResolution | null = null;
  const synergies: SynergyMatch[] = [];
  let accentTone: AccentTone = 'emerald';

  // 1. Sleep & evening calming compounds (Magnesium, Ashwagandha, L-Theanin)
  if (isMagnesium || isSleepCalming) {
    slot = 'before_sleep';
    why = isMagnesium
      ? 'Abends vor dem Schlafen unterstützt Magnesium die Muskelentspannung, GABA-Aktivität und nächtliche Zellregeneration.'
      : 'Die Einnahme am späten Abend harmoniert mit dem natürlichen Parasympathikus-Shift und fördert ruhige Schlafqualität.';
    accentTone = 'cyan';

    if (existingIron) {
      const ironHourGap = getHourGap(
        SLOT_BY_ID[existingIron.timeSlot].defaultTime,
        SLOT_BY_ID.before_sleep.defaultTime
      );
      conflictResolution = {
        withSupplementName: existingIron.name,
        minGapHours: Math.max(3, Math.floor(ironHourGap)),
        summary: `Automatisch auf ${SLOT_BY_ID.before_sleep.defaultTime} Uhr verschoben, um die Eisenaufnahme (${existingIron.recommendedTime} Uhr) nicht zu blockieren.`,
      };
      accentTone = 'amber';
    }
    if (
      isMagnesium &&
      existingFatSoluble &&
      hasSubstance(
        getIngredientCorpus(existingFatSoluble.name, existingFatSoluble.ingredients),
        SUBSTANCE_PATTERNS.vitaminD
      )
    ) {
      synergies.push({
        withSupplementName: existingFatSoluble.name,
        benefit: 'Magnesium ist ein essentieller Kofaktor für die Aktivierung von Vitamin D3',
      });
    }
  }
  // 2. Iron (+ Vitamin C synergy)
  else if (isIron) {
    slot = 'morning_fasted';
    why =
      'Morgens nüchtern ist der Hepcidin-Wert am niedrigsten, wodurch Eisen optimal aufgenommen wird. Mindestens 45 Minuten Abstand zu Kaffee, Milchprodukten und Mineralstoffen einhalten.';
    accentTone = 'cyan';

    if (isVitaminC) {
      synergies.push({
        withSupplementName: 'Vitamin C (integriert)',
        benefit: 'Steigert die Eisen-Bioverfügbarkeit signifikant',
      });
    } else {
      const existingVitC = existingWithCorpus.find((e) =>
        hasSubstance(e.corpus, SUBSTANCE_PATTERNS.vitaminC)
      )?.item;
      if (existingVitC) {
        synergies.push({
          withSupplementName: existingVitC.name,
          benefit: 'Vitamin C verbessert die Eisenaufnahme im Dünndarm deutlich',
        });
      }
    }

    const blocker = existingCalcium ?? existingZinc ?? existingMagnesium;
    if (blocker && getHourGap(SLOT_BY_ID.morning_fasted.defaultTime, blocker.recommendedTime) < 3) {
      slot = 'afternoon';
      conflictResolution = {
        withSupplementName: blocker.name,
        minGapHours: 3,
        summary: `Auf ${SLOT_BY_ID.afternoon.defaultTime} Uhr gelegt, um mindestens 3 Stunden Abstand zu ${blocker.name} (${blocker.recommendedTime} Uhr) einzuhalten.`,
      };
      accentTone = 'amber';
    }
  }
  // 3. Fat-soluble bundle: Vitamin D3, K2, Omega-3
  else if (isFatSoluble) {
    const targetSlot = existingFatSoluble ? existingFatSoluble.timeSlot : 'breakfast';
    slot = targetSlot === 'morning_fasted' || targetSlot === 'before_sleep' ? 'breakfast' : targetSlot;
    why =
      'Fettlösliche Mikronährstoffe wie Omega-3, Vitamin D3 und K2 benötigen Nahrungsfette für eine maximale Bioverfügbarkeit und harmonieren optimal mit dem zirkadianen Tagesstart.';
    accentTone = 'emerald';

    if (existingFatSoluble) {
      synergies.push({
        withSupplementName: existingFatSoluble.name,
        benefit: `Gemeinsam gebündelt (${SLOT_BY_ID[slot].label}): Lipide erhöhen die Aufnahme fettlöslicher Vitamine`,
      });
    }
  }
  // 4. Zinc — separate from Iron, Calcium, and high-dose Copper by >= 2–3h
  else if (isZinc) {
    slot = 'dinner';
    why =
      'Abends zu einer leichten Mahlzeit ist Zink gut magenverträglich und unterstützt die nächtliche Immun- und Zellreparatur.';
    accentTone = 'emerald';

    const antagonist = existingIron ?? existingCopper ?? existingCalcium;
    if (antagonist) {
      const antagonistMinutes = parseTimeToMinutes(antagonist.recommendedTime);
      // Pick dinner (19:00) unless antagonist is also near dinner -> then lunch (12:30)
      if (Math.abs(antagonistMinutes - parseTimeToMinutes('19:00')) < 180) {
        slot = 'lunch';
      } else {
        slot = 'dinner';
      }
      conflictResolution = {
        withSupplementName: antagonist.name,
        minGapHours: 3,
        summary: `Automatisch auf ${SLOT_BY_ID[slot].defaultTime} Uhr platziert, um konkurrierende Transporter mit ${antagonist.name} (${antagonist.recommendedTime} Uhr) mindestens 3 Stunden zu trennen.`,
      };
      accentTone = 'amber';
    }
  }
  // 5. Calcium — separate from Iron and Zinc by >= 2–3h
  else if (isCalcium) {
    slot = 'lunch';
    why =
      'Mittags zur Hauptmahlzeit wird Calcium zuverlässig resorbiert, ohne morgendliches Eisen oder abendliches Zink/Magnesium zu hemmen.';
    accentTone = 'emerald';
    const antagonist = existingIron ?? existingZinc;
    if (antagonist) {
      if (getHourGap(SLOT_BY_ID.lunch.defaultTime, antagonist.recommendedTime) < 3) {
        slot = 'afternoon';
      }
      conflictResolution = {
        withSupplementName: antagonist.name,
        minGapHours: 3,
        summary: `Zeitlich auf ${SLOT_BY_ID[slot].defaultTime} Uhr getrennt, da Calcium die Aufnahme von ${antagonist.name} um bis zu 50 % hemmen kann.`,
      };
      accentTone = 'amber';
    }
  }
  // 6. Copper — separate from Zinc by >= 2–3h
  else if (isCopper) {
    slot = 'lunch';
    why = 'Mittags zur Mahlzeit gut verträglich und sicher getrennt von konkurrierenden Spurenelementen.';
    if (existingZinc) {
      if (getHourGap(SLOT_BY_ID.lunch.defaultTime, existingZinc.recommendedTime) < 3) {
        slot = 'breakfast';
      }
      conflictResolution = {
        withSupplementName: existingZinc.name,
        minGapHours: 3,
        summary: `Automatisch auf ${SLOT_BY_ID[slot].defaultTime} Uhr verschoben, um eine Metallothionein-Blockade durch ${existingZinc.name} zu vermeiden.`,
      };
      accentTone = 'amber';
    }
  }
  // 7. Energizing compounds: B-Vitamins, CoQ10, Caffeine
  else if (isEnergizing) {
    slot = 'breakfast';
    why =
      'B-Vitamine und CoQ10 fördern den mitochondrialen Energiestoffwechsel. Die morgendliche Einnahme unterstützt Fokus am Tag und schützt die abendliche Schlafarchitektur.';
    accentTone = 'emerald';
    if (hasSubstance(corpus, SUBSTANCE_PATTERNS.caffeine) && existingIron) {
      slot = 'lunch';
      conflictResolution = {
        withSupplementName: existingIron.name,
        minGapHours: 3,
        summary: `Auf ${SLOT_BY_ID.lunch.defaultTime} Uhr verschoben, damit Polyphenole/Koffein die morgendliche Eisenaufnahme nicht hemmen.`,
      };
      accentTone = 'amber';
    }
  }
  // 8. Standalone Vitamin C — bundle with Iron if present!
  else if (isVitaminC && existingIron) {
    slot = existingIron.timeSlot;
    why =
      'Gemeinsam mit deinem Eisenpräparat eingenommen, steigert Vitamin C die Eisenresorption deutlich und schützt antioxidativ.';
    synergies.push({
      withSupplementName: existingIron.name,
      benefit: 'Synergie-Bündelung: Verbessert die Aufnahme von Eisenbisglycinat',
    });
    accentTone = 'emerald';
  }

  return {
    recommendedSlot: slot,
    recommendedTime: SLOT_BY_ID[slot].defaultTime,
    whyThisTime: why,
    conflictResolution,
    synergies,
    accentTone,
  };
}

function normalizeDosageForm(input?: string): DosageForm {
  const lower = (input ?? '').toLowerCase();
  if (lower.includes('tropf') || lower.includes('drop') || lower.includes('flüssig')) return 'Tropfen';
  if (lower.includes('pulver') || lower.includes('powder')) return 'Pulver';
  if (lower.includes('tablett') || lower.includes('pressling')) return 'Tablette';
  if (lower.includes('softgel') || lower.includes('weichkapsel')) return 'Softgel';
  return 'Kapsel';
}

function normalizeTimeSlot(input?: string): TimeSlotId | undefined {
  const validIds: TimeSlotId[] = [
    'morning_fasted',
    'breakfast',
    'lunch',
    'afternoon',
    'dinner',
    'before_sleep',
  ];
  if (input && validIds.includes(input as TimeSlotId)) {
    return input as TimeSlotId;
  }
  return undefined;
}

export function normalizeGeminiScanResult(
  raw: Partial<GeminiScanAnalysis>,
  existingSupplements: SupplementItem[]
): GeminiScanAnalysis {
  const name = (raw.name ?? '').trim() || 'Neues Supplement';
  const brand = (raw.brand ?? '').trim() || 'Unbekannte Marke';
  const dosageForm = normalizeDosageForm(raw.dosageForm);
  const ingredients: ActiveIngredient[] = Array.isArray(raw.ingredients)
    ? raw.ingredients
        .filter((i) => i && typeof i.name === 'string' && i.name.trim().length > 0)
        .map((i) => ({
          name: i.name.trim(),
          amount: (i.amount ?? '').trim() || 'k. A.',
          nrvPercent: i.nrvPercent ? i.nrvPercent.trim() : undefined,
        }))
    : [];

  const additives = Array.isArray(raw.additives)
    ? raw.additives.filter((a): a is string => typeof a === 'string' && a.trim().length > 0).map((a) => a.trim())
    : [];

  const ruleFallback = optimizeScheduleWithRules(
    {
      name,
      ingredients,
      preferredSlot: normalizeTimeSlot(raw.recommendedSlot),
    },
    existingSupplements
  );

  const recommendedSlot = normalizeTimeSlot(raw.recommendedSlot) ?? ruleFallback.recommendedSlot;
  const recommendedTime =
    raw.recommendedTime && /^\d{2}:\d{2}$/.test(raw.recommendedTime.trim())
      ? raw.recommendedTime.trim()
      : SLOT_BY_ID[recommendedSlot].defaultTime;

  const conflictResolution =
    raw.conflictResolution && raw.conflictResolution.summary
      ? {
          withSupplementName: raw.conflictResolution.withSupplementName || 'Bestehendes Supplement',
          minGapHours: Math.max(2, Number(raw.conflictResolution.minGapHours) || 3),
          summary: raw.conflictResolution.summary.trim(),
        }
      : ruleFallback.conflictResolution;

  const synergies: SynergyMatch[] =
    Array.isArray(raw.synergies) && raw.synergies.length > 0
      ? raw.synergies
          .filter((s) => s && s.withSupplementName && s.benefit)
          .map((s) => ({
            withSupplementName: s.withSupplementName.trim(),
            benefit: s.benefit.trim(),
          }))
      : ruleFallback.synergies;

  const accentTone: AccentTone = conflictResolution
    ? 'amber'
    : raw.accentTone === 'cyan' || raw.accentTone === 'emerald' || raw.accentTone === 'amber'
      ? raw.accentTone
      : ruleFallback.accentTone;

  return {
    name,
    brand,
    dosageForm,
    dosagePerServing: (raw.dosagePerServing ?? '').trim() || `1 ${dosageForm}`,
    servingInstruction:
      (raw.servingInstruction ?? '').trim() ||
      'Gemäß Herstellerempfehlung mit ausreichend Wasser einnehmen.',
    ingredients,
    additives,
    recommendedSlot,
    recommendedTime,
    whyThisTime: (raw.whyThisTime ?? '').trim() || ruleFallback.whyThisTime,
    conflictResolution,
    synergies,
    accentTone,
  };
}

export interface DailyHistoryEntry {
  takenCount: number;
  totalCount: number;
}

export type IntakeHistoryMap = Record<string, DailyHistoryEntry>;

export interface WeeklyDayStat {
  dateKey: string;
  weekdayShort: string;
  fullLabel: string;
  takenCount: number;
  totalCount: number;
  percentage: number;
  isToday: boolean;
  isComplete: boolean;
}

export interface WeeklyIntakeStats {
  days: WeeklyDayStat[];
  weeklyAveragePercent: number;
  currentStreakDays: number;
  completedDaysCount: number;
}

const WEEKDAYS_DE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function shiftDateByDays(baseDate: Date, deltaDays: number): Date {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + deltaDays);
  return copy;
}

export function createInitialSeedHistory(referenceDate: Date = new Date()): IntakeHistoryMap {
  const pattern: Array<{ offset: number; taken: number; total: number }> = [
    { offset: -6, taken: 2, total: 3 },
    { offset: -5, taken: 3, total: 3 },
    { offset: -4, taken: 3, total: 3 },
    { offset: -3, taken: 3, total: 3 },
    { offset: -2, taken: 3, total: 3 },
    { offset: -1, taken: 3, total: 3 },
  ];

  const history: IntakeHistoryMap = {};
  for (const item of pattern) {
    const key = getTodayDateKey(shiftDateByDays(referenceDate, item.offset));
    history[key] = { takenCount: item.taken, totalCount: item.total };
  }
  return history;
}

export function buildWeeklyIntakeStats(
  historyMap: IntakeHistoryMap,
  todayTakenCount: number,
  todayTotalCount: number,
  referenceDate: Date = new Date()
): WeeklyIntakeStats {
  const days: WeeklyDayStat[] = [];

  for (let offset = -6; offset <= 0; offset++) {
    const d = shiftDateByDays(referenceDate, offset);
    const dateKey = getTodayDateKey(d);
    const isToday = offset === 0;
    const entry = isToday
      ? { takenCount: todayTakenCount, totalCount: todayTotalCount }
      : historyMap[dateKey] ?? { takenCount: 0, totalCount: Math.max(todayTotalCount, 1) };

    const safeTotal = Math.max(0, entry.totalCount);
    const safeTaken = Math.min(safeTotal, Math.max(0, entry.takenCount));
    const percentage = safeTotal === 0 ? 0 : Math.round((safeTaken / safeTotal) * 100);
    const isComplete = safeTotal > 0 && safeTaken >= safeTotal;

    const weekdayShort = isToday ? 'Heute' : WEEKDAYS_DE[d.getDay()];
    const fullLabel = isToday
      ? 'Heute'
      : `${WEEKDAYS_DE[d.getDay()]}, ${String(d.getDate()).padStart(2, '0')}.${String(
          d.getMonth() + 1
        ).padStart(2, '0')}.`;

    days.push({
      dateKey,
      weekdayShort,
      fullLabel,
      takenCount: safeTaken,
      totalCount: safeTotal,
      percentage,
      isToday,
      isComplete,
    });
  }

  const weeklyAveragePercent = Math.round(
    days.reduce((sum, day) => sum + day.percentage, 0) / days.length
  );

  let currentStreakDays = 0;
  const startIndex = days[days.length - 1].isComplete ? days.length - 1 : days.length - 2;
  for (let i = startIndex; i >= 0; i--) {
    if (days[i].isComplete) {
      currentStreakDays += 1;
    } else {
      break;
    }
  }

  const completedDaysCount = days.filter((d) => d.isComplete).length;

  return {
    days,
    weeklyAveragePercent,
    currentStreakDays,
    completedDaysCount,
  };
}

