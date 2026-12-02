export type HealthSource = 'google_health' | 'xiaomi' | 'bluetooth_fitband';

export interface BloodPressureMetric {
  systolic: number;
  diastolic: number;
  statusLabel: string;
}

export interface SleepMetric {
  totalMinutes: number;
  deepMinutes: number;
  remMinutes: number;
  qualityLabel: string;
}

export interface BloodOxygenMetric {
  spo2Percent: number;
  statusLabel: string;
}

export interface HeartRateMetric {
  restingBpm: number;
  avgBpm: number;
  statusLabel: string;
}

export interface HealthVitalsSnapshot {
  source: HealthSource;
  sourceLabel: string;
  importedAt: string;
  bloodPressure: BloodPressureMetric;
  sleep: SleepMetric;
  bloodOxygen: BloodOxygenMetric;
  heartRate: HeartRateMetric;
  chronobiologyHint: string;
}

export type HealthParseResult =
  | { ok: true; snapshot: HealthVitalsSnapshot }
  | { ok: false; error: string };

export function classifyBloodPressure(systolic: number, diastolic: number): string {
  if (systolic < 120 && diastolic < 80) return 'Optimal';
  if (systolic <= 129 && diastolic <= 84) return 'Normal';
  if (systolic <= 139 || diastolic <= 89) return 'Hoch-Normal';
  return 'Erhöht';
}

export function classifySpO2(spo2Percent: number): string {
  if (spo2Percent >= 96) return 'Optimal';
  if (spo2Percent >= 94) return 'Normal';
  return 'Beobachten';
}

export function classifySleep(totalMinutes: number): string {
  if (totalMinutes >= 450) return 'Sehr erholsam';
  if (totalMinutes >= 390) return 'Ausgewogen';
  return 'Kurz / Regenerationsbedarf';
}

export function classifyHeartRate(restingBpm: number): string {
  if (restingBpm <= 60) return 'Sehr ruhig';
  if (restingBpm <= 75) return 'Normal';
  return 'Leicht erhöht';
}

export function formatSleepDurationDE(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h} Std. ${String(m).padStart(2, '0')} Min.`;
}

export function deriveChronobiologyHint(params: {
  systolic: number;
  diastolic: number;
  sleepMinutes: number;
  spo2Percent: number;
  restingBpm: number;
}): string {
  if (params.sleepMinutes < 400) {
    return 'Kurze Schlafdauer erkannt: Abendliches Magnesiumbisglycinat (21:30 Uhr) unterstützt Tiefschlaf & Parasympathikus besonders gezielt.';
  }
  if (params.systolic >= 135 || params.diastolic >= 85) {
    return 'Leicht erhöhte Blutdruckwerte: Regelmäßige Hydration, Magnesium am Abend und Omega-3 zum Frühstück fördern die Gefäßelastizität.';
  }
  if (params.restingBpm > 74) {
    return 'Erhöhter Ruhepuls: Achte heute auf ausreichend Wasseraufnahme und verzichte am Nachmittag auf Koffein.';
  }
  return 'Stabile Regenerationswerte: Dein aktueller Supplement-Zeitplan harmoniert optimal mit Schlaf, Puls und Sauerstoffsättigung.';
}

function buildSnapshot(
  source: HealthSource,
  raw: {
    systolic: number;
    diastolic: number;
    sleepMinutes: number;
    deepMinutes?: number;
    remMinutes?: number;
    spo2Percent: number;
    restingBpm: number;
    avgBpm?: number;
  },
  now: Date = new Date()
): HealthVitalsSnapshot {
  const systolic = Math.min(220, Math.max(70, Math.round(raw.systolic)));
  const diastolic = Math.min(140, Math.max(40, Math.round(raw.diastolic)));
  const sleepMinutes = Math.min(900, Math.max(60, Math.round(raw.sleepMinutes)));
  const deepMinutes = Math.min(
    sleepMinutes,
    Math.max(0, Math.round(raw.deepMinutes ?? sleepMinutes * 0.22))
  );
  const remMinutes = Math.min(
    sleepMinutes - deepMinutes,
    Math.max(0, Math.round(raw.remMinutes ?? sleepMinutes * 0.2))
  );
  const spo2Percent = Math.min(100, Math.max(70, Math.round(raw.spo2Percent)));
  const restingBpm = Math.min(160, Math.max(35, Math.round(raw.restingBpm)));
  const avgBpm = Math.min(180, Math.max(restingBpm, Math.round(raw.avgBpm ?? restingBpm + 9)));

  return {
    source,
    sourceLabel: source === 'google_health' ? 'Google Health' : 'Xiaomi Mi Fitness',
    importedAt: now.toISOString(),
    bloodPressure: {
      systolic,
      diastolic,
      statusLabel: classifyBloodPressure(systolic, diastolic),
    },
    sleep: {
      totalMinutes: sleepMinutes,
      deepMinutes,
      remMinutes,
      qualityLabel: classifySleep(sleepMinutes),
    },
    bloodOxygen: {
      spo2Percent,
      statusLabel: classifySpO2(spo2Percent),
    },
    heartRate: {
      restingBpm,
      avgBpm,
      statusLabel: classifyHeartRate(restingBpm),
    },
    chronobiologyHint: deriveChronobiologyHint({
      systolic,
      diastolic,
      sleepMinutes,
      spo2Percent,
      restingBpm,
    }),
  };
}

function parseSimpleCsvRows(csvText: string): Array<Record<string, string>> {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0]
    .split(delimiter)
    .map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());

  return lines.slice(1).map((line) => {
    const values = line.split(delimiter).map((v) => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? '';
    });
    return row;
  });
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val.replace(',', '.'));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function parseBloodPressureString(str: unknown): { sys: number; dia: number } | null {
  if (typeof str !== 'string') return null;
  const match = /(\d{2,3})\s*[/\\-]\s*(\d{2,3})/.exec(str);
  if (!match) return null;
  return { sys: Number(match[1]), dia: Number(match[2]) };
}

/**
 * Parses Google Health / Health Connect JSON or CSV exports.
 */
export function parseGoogleHealthExport(
  content: string,
  now: Date = new Date()
): HealthParseResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: 'Die Google-Health-Datei ist leer.' };
  }

  // Try JSON first (Health Connect / Google Takeout JSON format)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const root = Array.isArray(parsed)
        ? (parsed[parsed.length - 1] as Record<string, unknown>)
        : parsed;

      const bpObj = (root.bloodPressure ?? root.blood_pressure ?? root) as Record<string, unknown>;
      const bpStr = parseBloodPressureString(root.bloodPressure ?? root.blood_pressure);
      const systolic =
        bpStr?.sys ?? pickNumber(bpObj, ['systolic', 'systolicMmHg', 'sys', 'blutdruck_sys']);
      const diastolic =
        bpStr?.dia ?? pickNumber(bpObj, ['diastolic', 'diastolicMmHg', 'dia', 'blutdruck_dia']);

      const sleepObj = (root.sleepSession ?? root.sleep ?? root) as Record<string, unknown>;
      const sleepMinutes = pickNumber(sleepObj, [
        'totalMinutes',
        'durationMinutes',
        'sleep_minutes',
        'sleepMinutes',
      ]);
      const deepMinutes = pickNumber(sleepObj, ['deepMinutes', 'deep_sleep_minutes', 'deep']);
      const remMinutes = pickNumber(sleepObj, ['remMinutes', 'rem_sleep_minutes', 'rem']);

      const oxyObj = (root.oxygenSaturation ?? root.bloodOxygen ?? root) as Record<string, unknown>;
      const spo2Percent = pickNumber(oxyObj, [
        'percentage',
        'spo2',
        'spo2Percent',
        'oxygenSaturation',
        'blood_oxygen',
      ]);

      const hrObj = (root.heartRate ?? root.heart_rate ?? root) as Record<string, unknown>;
      const restingBpm = pickNumber(hrObj, [
        'restingBpm',
        'resting_bpm',
        'bpm',
        'beatsPerMinute',
        'pulse',
      ]);
      const avgBpm = pickNumber(hrObj, ['avgBpm', 'averageBpm', 'avg_bpm']);

      if (
        systolic === undefined &&
        sleepMinutes === undefined &&
        spo2Percent === undefined &&
        restingBpm === undefined
      ) {
        return {
          ok: false,
          error:
            'Keine kompatiblen Google-Health-Felder (Blutdruck, Schlaf, SpO₂ oder Puls) gefunden.',
        };
      }

      return {
        ok: true,
        snapshot: buildSnapshot(
          'google_health',
          {
            systolic: systolic ?? 118,
            diastolic: diastolic ?? 76,
            sleepMinutes: sleepMinutes ?? 450,
            deepMinutes,
            remMinutes,
            spo2Percent: spo2Percent ?? 98,
            restingBpm: restingBpm ?? 60,
            avgBpm,
          },
          now
        ),
      };
    } catch {
      return {
        ok: false,
        error: 'Die Google-Health-JSON-Datei konnte nicht geparst werden.',
      };
    }
  }

  // CSV fallback for Google Fit / Health Connect CSV exports
  const rows = parseSimpleCsvRows(trimmed);
  if (rows.length === 0) {
    return {
      ok: false,
      error: 'Bitte wähle eine gültige Google-Health-JSON- oder CSV-Datei.',
    };
  }

  const latest = rows[rows.length - 1];
  const bpFromStr = parseBloodPressureString(latest.blood_pressure ?? latest.blutdruck);
  const systolic =
    bpFromStr?.sys ?? pickNumber(latest, ['systolic', 'systolic_mmhg', 'sys', 'blutdruck_sys']);
  const diastolic =
    bpFromStr?.dia ?? pickNumber(latest, ['diastolic', 'diastolic_mmhg', 'dia', 'blutdruck_dia']);
  const sleepMinutes = pickNumber(latest, ['sleep_minutes', 'sleep_duration', 'schlaf_min']);
  const deepMinutes = pickNumber(latest, ['deep_sleep_minutes', 'deep_min']);
  const remMinutes = pickNumber(latest, ['rem_sleep_minutes', 'rem_min']);
  const spo2Percent = pickNumber(latest, ['spo2', 'oxygen_saturation', 'blood_oxygen']);
  const restingBpm = pickNumber(latest, ['resting_bpm', 'heart_rate', 'bpm', 'puls']);

  if (
    systolic === undefined &&
    sleepMinutes === undefined &&
    spo2Percent === undefined &&
    restingBpm === undefined
  ) {
    return {
      ok: false,
      error: 'Keine gültigen Vitalspalten in der Google-Health-CSV erkannt.',
    };
  }

  return {
    ok: true,
    snapshot: buildSnapshot(
      'google_health',
      {
        systolic: systolic ?? 118,
        diastolic: diastolic ?? 76,
        sleepMinutes: sleepMinutes ?? 450,
        deepMinutes,
        remMinutes,
        spo2Percent: spo2Percent ?? 98,
        restingBpm: restingBpm ?? 60,
      },
      now
    ),
  };
}

/**
 * Parses Xiaomi Mi Fitness / Zepp Life CSV or JSON exports.
 */
export function parseXiaomiExport(
  content: string,
  now: Date = new Date()
): HealthParseResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: 'Die Xiaomi-Exportdatei ist leer.' };
  }

  // JSON format (Mi Fitness data export)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const root = Array.isArray(parsed)
        ? (parsed[parsed.length - 1] as Record<string, unknown>)
        : parsed;

      const bpObj = (root.blood_pressure ?? root.bloodPressure ?? root) as Record<string, unknown>;
      const bpStr = parseBloodPressureString(root.blood_pressure ?? root.bloodPressure);
      const systolic = bpStr?.sys ?? pickNumber(bpObj, ['systolic', 'high', 'sys']);
      const diastolic = bpStr?.dia ?? pickNumber(bpObj, ['diastolic', 'low', 'dia']);

      const sleepObj = (root.sleep ?? root) as Record<string, unknown>;
      const deepMinutes = pickNumber(sleepObj, ['deep_sleep_min', 'deepSleepTime', 'deep']);
      const remMinutes = pickNumber(sleepObj, ['rem_sleep_min', 'remTime', 'rem']);
      const lightMinutes = pickNumber(sleepObj, ['light_sleep_min', 'shallowSleepTime', 'light']);
      const explicitTotal = pickNumber(sleepObj, ['total_sleep_min', 'duration', 'sleep_minutes']);
      const sleepMinutes =
        explicitTotal ??
        (deepMinutes !== undefined || lightMinutes !== undefined
          ? (deepMinutes ?? 0) + (lightMinutes ?? 0) + (remMinutes ?? 0)
          : undefined);

      const spo2Percent = pickNumber(root, ['spo2', 'blood_oxygen', 'oxygen_saturation']);
      const restingBpm = pickNumber(root, ['resting_hr', 'heart_rate', 'hr', 'bpm', 'pulse']);
      const avgBpm = pickNumber(root, ['avg_hr', 'avg_heart_rate', 'avgBpm']);

      if (
        systolic === undefined &&
        sleepMinutes === undefined &&
        spo2Percent === undefined &&
        restingBpm === undefined
      ) {
        return {
          ok: false,
          error:
            'Keine kompatiblen Xiaomi-Felder (heart_rate, spo2, sleep, systolic/diastolic) gefunden.',
        };
      }

      return {
        ok: true,
        snapshot: buildSnapshot(
          'xiaomi',
          {
            systolic: systolic ?? 122,
            diastolic: diastolic ?? 79,
            sleepMinutes: sleepMinutes ?? 435,
            deepMinutes,
            remMinutes,
            spo2Percent: spo2Percent ?? 97,
            restingBpm: restingBpm ?? 62,
            avgBpm,
          },
          now
        ),
      };
    } catch {
      return {
        ok: false,
        error: 'Die Xiaomi-JSON-Datei konnte nicht geparst werden.',
      };
    }
  }

  // CSV format (Xiaomi Zepp Life / Mi Fitness export)
  const rows = parseSimpleCsvRows(trimmed);
  if (rows.length === 0) {
    return {
      ok: false,
      error: 'Bitte wähle eine gültige Xiaomi-CSV- oder JSON-Exportdatei.',
    };
  }

  const latest = rows[rows.length - 1];
  const bpFromStr = parseBloodPressureString(latest.blood_pressure ?? latest.blutdruck);
  const systolic = bpFromStr?.sys ?? pickNumber(latest, ['systolic', 'bp_sys', 'sys', 'high']);
  const diastolic = bpFromStr?.dia ?? pickNumber(latest, ['diastolic', 'bp_dia', 'dia', 'low']);
  const deepMinutes = pickNumber(latest, ['deep_sleep_min', 'deepsleeptime', 'deep']);
  const remMinutes = pickNumber(latest, ['rem_sleep_min', 'remtime', 'rem']);
  const lightMinutes = pickNumber(latest, ['light_sleep_min', 'shallowsleeptime', 'light']);
  const explicitSleep = pickNumber(latest, ['sleep_minutes', 'total_sleep_min', 'sleep_duration']);
  const sleepMinutes =
    explicitSleep ??
    (deepMinutes !== undefined || lightMinutes !== undefined
      ? (deepMinutes ?? 0) + (lightMinutes ?? 0) + (remMinutes ?? 0)
      : undefined);
  const spo2Percent = pickNumber(latest, ['spo2', 'blood_oxygen', 'sauerstoff']);
  const restingBpm = pickNumber(latest, ['resting_hr', 'heart_rate', 'hr', 'bpm', 'puls']);
  const avgBpm = pickNumber(latest, ['avg_hr', 'avg_bpm']);

  if (
    systolic === undefined &&
    sleepMinutes === undefined &&
    spo2Percent === undefined &&
    restingBpm === undefined
  ) {
    return {
      ok: false,
      error: 'Keine erkannten Vitalwerte in der Xiaomi-CSV-Datei gefunden.',
    };
  }

  return {
    ok: true,
    snapshot: buildSnapshot(
      'xiaomi',
      {
        systolic: systolic ?? 122,
        diastolic: diastolic ?? 79,
        sleepMinutes: sleepMinutes ?? 435,
        deepMinutes,
        remMinutes,
        spo2Percent: spo2Percent ?? 97,
        restingBpm: restingBpm ?? 62,
        avgBpm,
      },
      now
    ),
  };
}

export function getSampleGoogleHealthExportString(): string {
  return JSON.stringify(
    {
      provider: 'Google Health Connect',
      exportedAt: '2026-11-30T07:10:00.000Z',
      bloodPressure: { systolic: 118, diastolic: 76, unit: 'mmHg' },
      sleepSession: { totalMinutes: 462, deepMinutes: 108, remMinutes: 94 },
      oxygenSaturation: { percentage: 98 },
      heartRate: { restingBpm: 58, avgBpm: 67 },
    },
    null,
    2
  );
}

export function getSampleXiaomiExportString(): string {
  return [
    'date,systolic,diastolic,deep_sleep_min,light_sleep_min,rem_sleep_min,spo2,resting_hr,avg_hr',
    '2026-11-29,124,80,92,228,84,97,62,72',
    '2026-11-30,121,78,86,214,76,97,61,70',
  ].join('\n');
}
