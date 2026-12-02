export type TimeSlotId =
  | 'morning_fasted'
  | 'breakfast'
  | 'lunch'
  | 'afternoon'
  | 'dinner'
  | 'before_sleep';

export type DosageForm =
  | 'Kapsel'
  | 'Tropfen'
  | 'Pulver'
  | 'Tablette'
  | 'Softgel';

export type AccentTone = 'emerald' | 'cyan' | 'amber';

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = So, 1 = Mo, ..., 6 = Sa

export type SupplementViewMode = 'cards' | 'list';

export interface ActiveIngredient {
  name: string;
  amount: string;
  nrvPercent?: string;
}

export interface ConflictResolution {
  withSupplementName: string;
  minGapHours: number;
  summary: string;
}

export interface SynergyMatch {
  withSupplementName: string;
  benefit: string;
}

export interface SupplementItem {
  id: string;
  name: string;
  brand: string;
  dosageForm: DosageForm;
  dosagePerServing: string;
  servingInstruction: string;
  ingredients: ActiveIngredient[];
  additives: string[];
  timeSlot: TimeSlotId;
  recommendedTime: string; // HH:MM
  daysOfWeek?: WeekdayIndex[]; // Wenn leer/undefiniert = täglich (alle 7 Tage)
  whyThisTime: string;
  conflictResolution?: ConflictResolution | null;
  synergies: SynergyMatch[];
  reminderEnabled: boolean;
  accentTone: AccentTone;
  frontPhotoDataUrl?: string;
  backPhotoDataUrl?: string;
  createdAt: string;
}

export interface TimeSlotDefinition {
  id: TimeSlotId;
  label: string;
  shortLabel: string;
  defaultTime: string;
  windowRange: string;
  chronobiologyNote: string;
  order: number;
}

export type SnoozeMinutes = 10 | 15 | 30;
export type NotificationPlatformStyle = 'ios' | 'android';
export type AppIconBadgeMode = 'remaining' | 'percentage';

export interface ReminderSettings {
  pushEnabled: boolean;
  emailEnabled: boolean;
  emailAddress: string;
  snoozeMinutes: SnoozeMinutes;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:MM
  quietHoursEnd: string; // HH:MM
  platformStyle: NotificationPlatformStyle;
  hapticsEnabled: boolean;
  appIconBadgeEnabled?: boolean;
  appIconBadgeMode?: AppIconBadgeMode;
}

export interface TakenTodayMap {
  [supplementId: string]: string; // ISO timestamp
}

export interface GeminiScanAnalysis {
  name: string;
  brand: string;
  dosageForm: DosageForm;
  dosagePerServing: string;
  servingInstruction: string;
  ingredients: ActiveIngredient[];
  additives: string[];
  recommendedSlot: TimeSlotId;
  recommendedTime: string;
  whyThisTime: string;
  conflictResolution?: ConflictResolution | null;
  synergies: SynergyMatch[];
  accentTone: AccentTone;
}

export type AppTab = 'today' | 'schedule' | 'reminders' | 'settings';
