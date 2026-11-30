import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import {
  normalizeGeminiScanResult,
  optimizeScheduleWithRules,
} from '@/lib/supplement-engine';
import type { SupplementItem } from '@/types/supplement';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface AnalyzeRequestBody {
  frontImageBase64?: string;
  frontMimeType?: string;
  backImageBase64?: string;
  backMimeType?: string;
  existingSupplements?: SupplementItem[];
  manualMode?: {
    name: string;
    brand?: string;
    dosageForm?: string;
    dosagePerServing?: string;
    ingredientsText?: string;
  };
}

function stripDataUrlPrefix(input: string): { base64: string; mimeType: string } {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(input.trim());
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: 'image/jpeg', base64: input.trim() };
}

const SCAN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: {
      type: Type.STRING,
      description: 'Produktname des Supplements auf Deutsch (ohne Markennamen, falls separat).',
    },
    brand: {
      type: Type.STRING,
      description: 'Marken- oder Herstellername von der Vorderseite.',
    },
    dosageForm: {
      type: Type.STRING,
      description: 'Exakt eine der Formen: Kapsel, Tropfen, Pulver, Tablette oder Softgel.',
    },
    dosagePerServing: {
      type: Type.STRING,
      description: 'Kompakte Dosierung pro Portion, z. B. "2 Softgels (2.000 mg Fischöl)".',
    },
    servingInstruction: {
      type: Type.STRING,
      description: 'Verzehrempfehlung des Herstellers auf Deutsch.',
    },
    ingredients: {
      type: Type.ARRAY,
      description: 'Alle erkannten Wirkstoffe und Dosierungen pro Tagesportion von der Rückseite.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: 'Name des Wirkstoffs.' },
          amount: { type: Type.STRING, description: 'Menge mit Einheit, z. B. 800 mg oder 2.000 IE.' },
          nrvPercent: { type: Type.STRING, description: 'Optionaler % NRV Wert, falls angegeben.' },
        },
        required: ['name', 'amount'],
      },
    },
    additives: {
      type: Type.ARRAY,
      description: 'Zusatzstoffe, Kapselhülle, Trägeröle oder Hilfsstoffe.',
      items: { type: Type.STRING },
    },
    recommendedSlot: {
      type: Type.STRING,
      description:
        'Exakt eines der Zeitfenster: morning_fasted, breakfast, lunch, afternoon, dinner, before_sleep.',
    },
    recommendedTime: {
      type: Type.STRING,
      description: 'Empfohlene Uhrzeit im 24h-Format HH:MM (z. B. 08:15 oder 21:30).',
    },
    whyThisTime: {
      type: Type.STRING,
      description:
        'Präzise, verständliche biochemische und chronobiologische Begründung auf Deutsch (2–3 Sätze).',
    },
    conflictResolution: {
      type: Type.OBJECT,
      nullable: true,
      description:
        'Falls wegen eines bestehenden Supplements zeitlich verschoben (mind. 2–3 Std. Abstand), sonst null.',
      properties: {
        withSupplementName: { type: Type.STRING },
        minGapHours: { type: Type.NUMBER },
        summary: {
          type: Type.STRING,
          description:
            'Kurzer deutscher Hinweis, z. B. "Automatisch auf 21:30 Uhr verschoben, um die Eisenaufnahme am Morgen nicht zu blockieren."',
        },
      },
      required: ['withSupplementName', 'minGapHours', 'summary'],
    },
    synergies: {
      type: Type.ARRAY,
      description: 'Synergien mit bereits vorhandenen Supplements oder integrierten Kofaktoren.',
      items: {
        type: Type.OBJECT,
        properties: {
          withSupplementName: { type: Type.STRING },
          benefit: { type: Type.STRING },
        },
        required: ['withSupplementName', 'benefit'],
      },
    },
    accentTone: {
      type: Type.STRING,
      description: 'amber bei Konfliktlösung/Hinweis, cyan bei nüchtern/Schlaf-Fokus, sonst emerald.',
    },
  },
  required: [
    'name',
    'brand',
    'dosageForm',
    'dosagePerServing',
    'servingInstruction',
    'ingredients',
    'additives',
    'recommendedSlot',
    'recommendedTime',
    'whyThisTime',
    'synergies',
    'accentTone',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AnalyzeRequestBody;
    const existingSupplements: SupplementItem[] = Array.isArray(body.existingSupplements)
      ? body.existingSupplements
      : [];

    // Fast deterministic route for manual supplement optimization without images
    if (body.manualMode && !body.frontImageBase64 && !body.backImageBase64) {
      const name = body.manualMode.name?.trim();
      if (!name) {
        return NextResponse.json(
          { error: 'Bitte gib mindestens den Namen des Supplements an.' },
          { status: 400 }
        );
      }
      const parsedIngredients = (body.manualMode.ingredientsText ?? '')
        .split(/[,;\n]+/)
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .map((chunk) => {
          const parts = chunk.split(/\s+(?=\d)/);
          return {
            name: parts[0] || chunk,
            amount: parts.slice(1).join(' ') || '1 Portion',
          };
        });

      const ruleResult = optimizeScheduleWithRules(
        {
          name,
          ingredients: parsedIngredients.length > 0 ? parsedIngredients : [{ name, amount: body.manualMode.dosagePerServing || '1 Portion' }],
        },
        existingSupplements
      );

      const analysis = normalizeGeminiScanResult(
        {
          name,
          brand: body.manualMode.brand?.trim() || 'Eigener Eintrag',
          dosageForm: (body.manualMode.dosageForm as SupplementItem['dosageForm']) || 'Kapsel',
          dosagePerServing: body.manualMode.dosagePerServing?.trim() || '1 Portion',
          servingInstruction: 'Gemäß individueller Planung mit ausreichend Wasser einnehmen.',
          ingredients:
            parsedIngredients.length > 0
              ? parsedIngredients
              : [{ name, amount: body.manualMode.dosagePerServing?.trim() || '1 Portion' }],
          additives: [],
          ...ruleResult,
        },
        existingSupplements
      );

      return NextResponse.json({ analysis, source: 'chronobiology-rules' });
    }

    if (!body.frontImageBase64 || !body.backImageBase64) {
      return NextResponse.json(
        { error: 'Bitte lade sowohl die Vorderseite als auch die Rückseite des Supplements hoch.' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY ist serverseitig nicht konfiguriert. Bitte prüfe den API-Key in den Secrets-Einstellungen.',
        },
        { status: 503 }
      );
    }

    const front = stripDataUrlPrefix(body.frontImageBase64);
    const back = stripDataUrlPrefix(body.backImageBase64);

    // Basic payload sanity guard (max ~10MB base64 per photo)
    if (front.base64.length > 14_000_000 || back.base64.length > 14_000_000) {
      return NextResponse.json(
        { error: 'Die hochgeladenen Fotos sind zu groß. Bitte wähle Bilder unter 8 MB.' },
        { status: 413 }
      );
    }

    const existingSummary =
      existingSupplements.length === 0
        ? 'Noch keine bestehenden Supplements vorhanden.'
        : existingSupplements
            .map(
              (s) =>
                `- ${s.name} (${s.brand}): Zeitfenster=${s.timeSlot} (${s.recommendedTime} Uhr), Wirkstoffe=${s.ingredients
                  .map((i) => `${i.name} ${i.amount}`)
                  .join(', ')}`
            )
            .join('\n');

    const prompt = `Du bist ein klinischer Experte für Mikronährstoffe, Chronobiologie und biochemische Supplement-Interaktionen.

Analysiere die beiden hochgeladenen Fotos eines Nahrungsergänzungsmittels:
- Bild 1: Vorderseite (Produktname, Marke, Darreichungsform: Kapsel, Tropfen, Pulver, Tablette oder Softgel).
- Bild 2: Rückseite (Nährwerttabelle, Wirkstoffe, Dosierungen pro Portion, Verzehrempfehlung, Zusatzstoffe).

Berechne anschließend unter Berücksichtigung der bereits vorhandenen Supplements des Nutzers den optimalen Einnahmezeitpunkt.

Bereits vorhandene Supplements des Nutzers:
${existingSummary}

Zwingende biochemische & chronobiologische Regeln:
1. Erlaubte Zeitfenster (recommendedSlot):
   - "morning_fasted" (Morgens nüchtern, ca. 07:00)
   - "breakfast" (Zum Frühstück, ca. 08:15)
   - "lunch" (Mittags, ca. 12:30)
   - "afternoon" (Nachmittags, ca. 15:30)
   - "dinner" (Zum Abendessen, ca. 19:00)
   - "before_sleep" (Vor dem Schlafen, ca. 21:30)
2. Synergien bündeln:
   - Vitamin D3, K2 und Omega-3 zusammen zu einer fetthaltigen Mahlzeit (z. B. breakfast).
   - Eisen + Vitamin C nüchtern (morning_fasted).
3. Konflikte zeitlich trennen (mindestens 2–3 Stunden Abstand) und in conflictResolution dokumentieren:
   - Eisen niemals gleichzeitig mit Calcium, Magnesium, Zink oder Kaffee/Grüntee.
   - Zink getrennt von hochdosiertem Kupfer oder Calcium.
4. Chronobiologie:
   - B-Vitamine, CoQ10 morgens (Energie).
   - Magnesiumbisglycinat, Ashwagandha, L-Theanin abends vor dem Schlafen (Regeneration/Schlaf).

Antworte ausschließlich auf Deutsch und strikt gemäß JSON-Schema.`;

    let response;
    let lastError: unknown = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: body.frontMimeType || front.mimeType,
                  data: front.base64,
                },
              },
              {
                inlineData: {
                  mimeType: body.backMimeType || back.mimeType,
                  data: back.base64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: SCAN_RESPONSE_SCHEMA,
          },
        });
        break;
      } catch (callErr: unknown) {
        lastError = callErr;
        const errText = callErr instanceof Error ? callErr.message : String(callErr);
        const isTransient =
          errText.includes('503') ||
          errText.includes('UNAVAILABLE') ||
          errText.includes('high demand') ||
          errText.includes('DEADLINE_EXCEEDED');
        if (!isTransient || attempt === maxAttempts) {
          throw callErr;
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 800));
      }
    }

    if (!response) {
      throw lastError ?? new Error('Keine Antwort vom Gemini-Dienst erhalten.');
    }

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'Die KI-Analyse hat eine leere Antwort geliefert. Bitte versuche es erneut.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);
    const analysis = normalizeGeminiScanResult(parsed, existingSupplements);

    return NextResponse.json({ analysis, source: 'gemini-vision' });
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error
        ? err.message
        : 'Unerwarteter Fehler bei der Supplement-Analyse.';

    if (
      rawMessage.includes('503') ||
      rawMessage.includes('UNAVAILABLE') ||
      rawMessage.includes('high demand')
    ) {
      return NextResponse.json(
        {
          error:
            'Der Gemini-Vision-Dienst ist kurzzeitig stark ausgelastet. Bitte tippe in wenigen Sekunden erneut auf „KI analysieren“.',
        },
        { status: 503 }
      );
    }

    const status =
      rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')
        ? 403
        : rawMessage.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;

    return NextResponse.json(
      {
        error: `KI-Analyse fehlgeschlagen: ${rawMessage}`,
      },
      { status }
    );
  }
}
