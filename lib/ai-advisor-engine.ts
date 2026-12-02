export type AiProviderId = 'gemini' | 'gpt' | 'claude' | 'grok';

export type AiAdvisorMode = 'analyze' | 'followup';

export interface AiProviderDescriptor {
  id: AiProviderId;
  name: string;
  vendor: string;
  model: string;
  envVar: string;
  tagline: string;
}

export interface AiProviderStatus extends AiProviderDescriptor {
  configured: boolean;
}

export interface BioAdvisorContext {
  todayKey: string;
  supplements: Array<{
    name: string;
    dosagePerServing: string;
    recommendedTime: string;
    takenToday: boolean;
  }>;
  weeklyAdherencePercent: number;
  currentStreakDays: number;
  weeklyHistory?: Array<{
    dateKey: string;
    weekdayShort: string;
    percent: number;
    takenCount: number;
    totalCount: number;
  }>;
  waterIntakeMl: number;
  waterGoalMl: number;
  routinesCompleted: number;
  routinesTotal: number;
  sportSessions: Array<{
    title: string;
    time: string;
    durationMin: number;
    intensity: string;
    completed: boolean;
  }>;
  weight: {
    latestKg: number | null;
    goalKg: number;
    delta7DaysKg: number | null;
    bmi: number | null;
    bmiLabel: string;
  };
  fastingTodayProtocol: string | null;
  fastingDaysLast7: number;
  moodToday: string | null;
  moodTodayNote: string | null;
  healthVitals: {
    sourceLabel: string;
    bloodPressure: string;
    sleepMinutes: number;
    sleepQuality: string;
    spo2Percent: number;
    restingBpm: number;
  } | null;
  bloodwork: {
    labName: string;
    labDate: string;
    markers: Array<{
      name: string;
      value: number;
      unit: string;
      status: string;
      referenceRange: string;
    }>;
  } | null;
}

export interface AiAdvisorRecommendation {
  title: string;
  detail: string;
  category: string;
  priority: 'hoch' | 'mittel' | 'optimal';
}

export interface AiAnalysisResult {
  provider: AiProviderId;
  providerName: string;
  model: string;
  summary: string;
  recommendations: AiAdvisorRecommendation[];
  suggestedQuestions: string[];
  disclaimer: string;
  generatedAt: string;
}

export interface AiFollowupTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiChatMessage extends AiFollowupTurn {
  id: string;
  provider?: AiProviderId;
  providerName?: string;
  model?: string;
  timestamp: string;
}

export const AI_PROVIDER_CATALOG: readonly AiProviderDescriptor[] = [
  {
    id: 'gemini',
    name: 'Gemini',
    vendor: 'Google',
    model: 'gemini-4-hydrogen',
    envVar: 'GEMINI_API_KEY',
    tagline: 'Schnelle Bio-Synthese & Chronobiologie',
  },
  {
    id: 'gpt',
    name: 'GPT',
    vendor: 'OpenAI',
    model: 'gpt-4o-mini',
    envVar: 'OPENAI_API_KEY',
    tagline: 'Strukturierte Plan-Optimierung',
  },
  {
    id: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    model: 'claude-sonnet-4-20250514',
    envVar: 'ANTHROPIC_API_KEY',
    tagline: 'Nuancierte Detail-Auswertung',
  },
  {
    id: 'grok',
    name: 'Grok',
    vendor: 'xAI',
    model: 'grok-3-mini',
    envVar: 'XAI_API_KEY',
    tagline: 'Direkte Performance-Impulse',
  },
] as const;

export function isValidAiProvider(value: unknown): value is AiProviderId {
  return value === 'gemini' || value === 'gpt' || value === 'claude' || value === 'grok';
}

export function isPlaceholderSecret(raw: string | undefined): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (trimmed.length < 8) return true;
  const upper = trimmed.toUpperCase();
  return (
    upper.startsWith('DEIN_') ||
    upper.startsWith('YOUR_') ||
    upper.startsWith('REPLACE_') ||
    upper.startsWith('PLACEHOLDER') ||
    upper.includes('API_KEY_HERE') ||
    upper.includes('HIER_EINTRAGEN') ||
    trimmed.startsWith('<')
  );
}

export function getProviderDescriptor(id: AiProviderId): AiProviderDescriptor {
  return (
    AI_PROVIDER_CATALOG.find((item) => item.id === id) ?? AI_PROVIDER_CATALOG[0]
  );
}

export function sanitizeChatHistory(raw: unknown): AiFollowupTurn[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: AiFollowupTurn[] = [];
  for (const entry of raw.slice(-8)) {
    if (!entry || typeof entry !== 'object') continue;
    const role = (entry as { role?: unknown }).role;
    const content = (entry as { content?: unknown }).content;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string') {
      const trimmed = content.trim();
      if (trimmed.length > 0) {
        cleaned.push({ role, content: trimmed.slice(0, 2000) });
      }
    }
  }
  return cleaned;
}

export function buildBioAdvisorContextText(ctx: BioAdvisorContext): string {
  const lines: string[] = [
    `Datum: ${ctx.todayKey}`,
    `Wochen-Konsistenz Supplements: ${ctx.weeklyAdherencePercent}% (Aktuelle Serie: ${ctx.currentStreakDays} Tage)`,
    `Wasseraufnahme: ${ctx.waterIntakeMl} ml / Ziel ${ctx.waterGoalMl} ml`,
    `Morgenroutinen: ${ctx.routinesCompleted}/${ctx.routinesTotal} erledigt`,
  ];

  if (ctx.supplements.length > 0) {
    lines.push('Aktive Supplements:');
    ctx.supplements.slice(0, 15).forEach((s) => {
      lines.push(
        `- ${s.name} (${s.dosagePerServing}, ${s.recommendedTime} Uhr, heute: ${
          s.takenToday ? 'eingenommen' : 'offen'
        })`
      );
    });
  } else {
    lines.push('Aktive Supplements: keine erfasst');
  }

  if (ctx.weeklyHistory && ctx.weeklyHistory.length > 0) {
    const historySummary = ctx.weeklyHistory
      .slice(-7)
      .map((d) => `${d.weekdayShort} (${d.dateKey}): ${d.takenCount}/${d.totalCount} (${d.percent}%)`)
      .join(' | ');
    lines.push(`Supplement-History (7 Tage): ${historySummary}`);
  }

  if (ctx.sportSessions.length > 0) {
    lines.push('Sporteinheiten heute:');
    ctx.sportSessions.slice(0, 8).forEach((sp) => {
      lines.push(
        `- ${sp.title} (${sp.time} Uhr, ${sp.durationMin} Min., Intensität: ${sp.intensity}, ${
          sp.completed ? 'abgeschlossen' : 'geplant'
        })`
      );
    });
  }

  if (ctx.weight.latestKg !== null) {
    lines.push(
      `Gewicht: aktuell ${ctx.weight.latestKg} kg, Ziel ${ctx.weight.goalKg} kg, 7-Tage-Trend: ${
        ctx.weight.delta7DaysKg !== null ? `${ctx.weight.delta7DaysKg} kg` : 'k.A.'
      }, BMI: ${ctx.weight.bmi ?? 'k.A.'} (${ctx.weight.bmiLabel})`
    );
  }

  lines.push(
    `Fasten: heute ${ctx.fastingTodayProtocol ? `aktiv (${ctx.fastingTodayProtocol})` : 'inaktiv'}, ${ctx.fastingDaysLast7} Fastentage in den letzten 7 Tagen`
  );
  lines.push(
    `Tagesbefinden heute: ${ctx.moodToday ?? 'noch nicht erfasst'}${
      ctx.moodTodayNote ? ` (Notiz: ${ctx.moodTodayNote})` : ''
    }`
  );

  if (ctx.healthVitals) {
    lines.push(
      `Vitalwerte (${ctx.healthVitals.sourceLabel}): Blutdruck ${ctx.healthVitals.bloodPressure}, Schlaf ${ctx.healthVitals.sleepMinutes} Min. (${ctx.healthVitals.sleepQuality}), SpO2 ${ctx.healthVitals.spo2Percent}%, Ruhepuls ${ctx.healthVitals.restingBpm} bpm`
    );
  }

  if (ctx.bloodwork && ctx.bloodwork.markers.length > 0) {
    lines.push(`Blutwerte (${ctx.bloodwork.labName}, ${ctx.bloodwork.labDate}):`);
    ctx.bloodwork.markers.slice(0, 12).forEach((m) => {
      lines.push(
        `- ${m.name}: ${m.value} ${m.unit} (${m.status}, Referenz: ${m.referenceRange})`
      );
    });
  }

  return lines.join('\n');
}

export function buildDefaultQuickQuestions(ctx: BioAdvisorContext): string[] {
  const qs: string[] = [];

  if (ctx.bloodwork && ctx.bloodwork.markers.some((m) => m.status !== 'optimal')) {
    qs.push('Wie optimiere ich meine auffälligen Blutwerte mit meinem aktuellen Plan?');
  }
  if (ctx.fastingTodayProtocol) {
    qs.push(`Wann nehme ich meine Supplements idealerweise beim ${ctx.fastingTodayProtocol}-Fasten?`);
  }
  if (ctx.sportSessions.length > 0) {
    qs.push('Wie stimme ich Wasser, Eisen und Magnesium optimal auf mein Training ab?');
  }
  if (ctx.weight.latestKg !== null && ctx.weight.latestKg > ctx.weight.goalKg) {
    qs.push('Welche kleinen Anpassungen helfen mir nachhaltig Richtung Zielgewicht?');
  }

  const defaults = [
    'Gibt es Wechselwirkungen oder bessere Uhrzeiten in meinem Einnahmeplan?',
    'Wie verbessere ich Schlafqualität und Regeneration am Abend?',
    'Was ist heute mein wichtigster Hebel für mehr Energie?',
  ];

  for (const fallback of defaults) {
    if (qs.length >= 3) break;
    if (!qs.includes(fallback)) qs.push(fallback);
  }

  return qs.slice(0, 3);
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export function parseStructuredAiAnalysis(
  rawText: string,
  provider: AiProviderId,
  model: string,
  now: Date = new Date()
): AiAnalysisResult | null {
  const cleaned = stripJsonCodeFences(rawText);
  if (!cleaned) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Attempt to extract first JSON object block if wrapped in prose
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace <= firstBrace) return null;
    try {
      parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    } catch {
      return null;
    }
  }

  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;
  const summary = typeof obj.summary === 'string' ? obj.summary.trim() : '';
  if (!summary) return null;

  const rawRecs = Array.isArray(obj.recommendations) ? obj.recommendations : [];
  const recommendations: AiAdvisorRecommendation[] = [];
  for (const item of rawRecs.slice(0, 6)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    const detail = typeof rec.detail === 'string' ? rec.detail.trim() : '';
    if (!title || !detail) continue;

    const rawPrio = String(rec.priority ?? 'mittel').toLowerCase();
    const priority: AiAdvisorRecommendation['priority'] =
      rawPrio.includes('hoch') || rawPrio.includes('high')
        ? 'hoch'
        : rawPrio.includes('opt') || rawPrio.includes('low')
          ? 'optimal'
          : 'mittel';

    recommendations.push({
      title,
      detail,
      category:
        typeof rec.category === 'string' && rec.category.trim()
          ? rec.category.trim()
          : 'Optimierung',
      priority,
    });
  }

  const rawQuestions = Array.isArray(obj.suggestedQuestions) ? obj.suggestedQuestions : [];
  const suggestedQuestions = rawQuestions
    .filter((q): q is string => typeof q === 'string' && q.trim().length > 4)
    .map((q) => q.trim())
    .slice(0, 3);

  const descriptor = getProviderDescriptor(provider);

  return {
    provider,
    providerName: descriptor.name,
    model,
    summary,
    recommendations,
    suggestedQuestions,
    disclaimer:
      typeof obj.disclaimer === 'string' && obj.disclaimer.trim()
        ? obj.disclaimer.trim()
        : 'Hinweis: Diese KI-Auswertung dient der allgemeinen Orientierung und ersetzt keine ärztliche Diagnose oder Beratung.',
    generatedAt: now.toISOString(),
  };
}
