export type BloodMarkerStatus = 'niedrig' | 'optimal' | 'erhoeht';

export interface BloodMarkerItem {
  id: string;
  name: string;
  value: number;
  unit: string;
  referenceRange: string;
  status: BloodMarkerStatus;
  supplementRecommendation: string;
}

export interface BloodworkReport {
  id: string;
  labDate: string; // YYYY-MM-DD
  labName: string;
  summary: string;
  markers: BloodMarkerItem[];
  importedAt: string;
}

export interface RawBloodworkAnalysis {
  labDate?: string;
  labName?: string;
  summary?: string;
  markers?: Array<{
    name?: string;
    value?: number | string;
    unit?: string;
    referenceRange?: string;
    status?: string;
    supplementRecommendation?: string;
  }>;
}

export function normalizeBloodMarkerStatus(raw: unknown): BloodMarkerStatus {
  const s = String(raw ?? '')
    .toLowerCase()
    .trim();
  if (s.includes('niedrig') || s.includes('low') || s.includes('mangel') || s === '-') {
    return 'niedrig';
  }
  if (
    s.includes('erh') ||
    s.includes('high') ||
    s.includes('hoch') ||
    s === '+'
  ) {
    return 'erhoeht';
  }
  return 'optimal';
}

export function normalizeBloodworkAnalysis(
  raw: RawBloodworkAnalysis,
  now: Date = new Date()
): BloodworkReport | null {
  const rawMarkers = Array.isArray(raw.markers) ? raw.markers : [];
  const markers: BloodMarkerItem[] = [];

  rawMarkers.forEach((m, index) => {
    const cleanName = typeof m.name === 'string' ? m.name.trim() : '';
    const numVal =
      typeof m.value === 'number'
        ? m.value
        : typeof m.value === 'string'
          ? (() => {
              const cleaned = m.value.replace(',', '.').replace(/[^0-9.-]/g, '');
              return /\d/.test(cleaned) ? Number(cleaned) : NaN;
            })()
          : NaN;

    if (!cleanName || !Number.isFinite(numVal)) return;

    const status = normalizeBloodMarkerStatus(m.status);
    markers.push({
      id: `marker-${Date.now()}-${index}`,
      name: cleanName,
      value: Math.round(numVal * 100) / 100,
      unit: typeof m.unit === 'string' && m.unit.trim() ? m.unit.trim() : '',
      referenceRange:
        typeof m.referenceRange === 'string' && m.referenceRange.trim()
          ? m.referenceRange.trim()
          : 'Referenz prüfen',
      status,
      supplementRecommendation:
        typeof m.supplementRecommendation === 'string' &&
        m.supplementRecommendation.trim()
          ? m.supplementRecommendation.trim()
          : status === 'niedrig'
            ? 'Wert liegt im unteren Bereich – gezielte Supplementierung und ärztliche Kontrolle einplanen.'
            : status === 'erhoeht'
              ? 'Wert liegt über dem Referenzbereich – Dosierung prüfen und ärztlich abklären.'
              : 'Wert liegt im optimalen Zielbereich – aktuelle Routine beibehalten.',
    });
  });

  if (markers.length === 0) return null;

  const isoToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  return {
    id: `bloodwork-${Date.now()}`,
    labDate:
      typeof raw.labDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.labDate.trim())
        ? raw.labDate.trim()
        : isoToday,
    labName:
      typeof raw.labName === 'string' && raw.labName.trim()
        ? raw.labName.trim()
        : 'Laborbefund (Foto-Scan)',
    summary:
      typeof raw.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim()
        : `${markers.length} Biomarker erfolgreich aus dem Laborbefund erkannt.`,
    markers,
    importedAt: now.toISOString(),
  };
}

export function createSampleBloodworkReport(now: Date = new Date()): BloodworkReport {
  const isoToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  return {
    id: `bloodwork-sample-${now.getTime()}`,
    labDate: isoToday,
    labName: 'MVZ Mikronährstoff-Labor',
    summary:
      'Vitamin D (25-OH) leicht unter dem Optimalbereich, Ferritin im unteren Grenzbereich; Magnesium, Vitamin B12 und hs-CRP sehr stabil.',
    importedAt: now.toISOString(),
    markers: [
      {
        id: 'sample-vit-d',
        name: 'Vitamin D (25-OH)',
        value: 24.5,
        unit: 'ng/ml',
        referenceRange: '30 – 80 ng/ml',
        status: 'niedrig',
        supplementRecommendation:
          'Vitamin D3 + K2 Tropfen konstant zum Frühstück mit etwas Fett einnehmen und in 8–12 Wochen kontrollieren.',
      },
      {
        id: 'sample-ferritin',
        name: 'Ferritin',
        value: 31,
        unit: 'µg/l',
        referenceRange: '30 – 150 µg/l',
        status: 'niedrig',
        supplementRecommendation:
          'Eisenbisglycinat + Vitamin C morgens nüchtern beibehalten und 45 Min. Abstand zu Kaffee sowie 3 Std. zu Magnesium halten.',
      },
      {
        id: 'sample-magnesium',
        name: 'Magnesium (Serum)',
        value: 0.86,
        unit: 'mmol/l',
        referenceRange: '0,73 – 1,06 mmol/l',
        status: 'optimal',
        supplementRecommendation:
          'Optimal versorgt – abendliches Magnesiumbisglycinat (21:30 Uhr) unterstützt weiterhin Schlaf & Sport-Regeneration.',
      },
      {
        id: 'sample-b12',
        name: 'Vitamin B12',
        value: 485,
        unit: 'pg/ml',
        referenceRange: '211 – 911 pg/ml',
        status: 'optimal',
        supplementRecommendation:
          'Gute Versorgung im mittleren Zielbereich – aktuell kein zusätzlicher Handlungsbedarf.',
      },
      {
        id: 'sample-crp',
        name: 'hs-CRP',
        value: 0.4,
        unit: 'mg/l',
        referenceRange: '< 1,0 mg/l',
        status: 'optimal',
        supplementRecommendation:
          'Sehr niedrige Entzündungsaktivität – ideal für Regeneration und Mikronährstoff-Aufnahme.',
      },
    ],
  };
}

export function getBloodworkStatusCounts(report: BloodworkReport): {
  optimal: number;
  niedrig: number;
  erhoeht: number;
} {
  return report.markers.reduce(
    (acc, m) => {
      acc[m.status] += 1;
      return acc;
    },
    { optimal: 0, niedrig: 0, erhoeht: 0 }
  );
}
