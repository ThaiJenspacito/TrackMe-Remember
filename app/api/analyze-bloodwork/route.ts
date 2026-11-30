import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { normalizeBloodworkAnalysis } from '@/lib/bloodwork-engine';

const BLOODWORK_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    labDate: {
      type: Type.STRING,
      description: 'Datum des Laborbefunds im Format YYYY-MM-DD falls erkennbar, sonst leer',
    },
    labName: {
      type: Type.STRING,
      description: 'Name des Labors oder Titel des Befunds auf Deutsch',
    },
    summary: {
      type: Type.STRING,
      description:
        'Kurze, ruhige deutsche Gesamtzusammenfassung der Blutwerte (1-2 Sätze) inkl. Hinweis, dass dies keine ärztliche Diagnose ersetzt',
    },
    markers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: 'Name des Biomarkers auf Deutsch, z. B. Vitamin D (25-OH), Ferritin, Magnesium',
          },
          value: {
            type: Type.NUMBER,
            description: 'Numerischer Messwert',
          },
          unit: {
            type: Type.STRING,
            description: 'Einheit des Messwerts, z. B. ng/ml, µg/l, mmol/l, pg/ml, mg/l',
          },
          referenceRange: {
            type: Type.STRING,
            description: 'Erkannter Referenzbereich, z. B. 30 – 80 ng/ml',
          },
          status: {
            type: Type.STRING,
            enum: ['niedrig', 'optimal', 'erhoeht'],
            description: 'Einordnung gegenüber dem Referenzbereich',
          },
          supplementRecommendation: {
            type: Type.STRING,
            description:
              'Konkrete, sachliche deutsche Empfehlung mit Bezug zu Supplement-Timing oder Lebensstil',
          },
        },
        required: [
          'name',
          'value',
          'unit',
          'referenceRange',
          'status',
          'supplementRecommendation',
        ],
      },
    },
  },
  required: ['labName', 'summary', 'markers'],
};

interface ExistingSupplementBrief {
  name: string;
  recommendedTime: string;
  dosagePerServing: string;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY ist auf dem Server nicht konfiguriert.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
      existingSupplements?: ExistingSupplementBrief[];
    };

    if (!body.imageBase64) {
      return NextResponse.json(
        { error: 'Bitte lade ein Foto des Laborbefunds hoch.' },
        { status: 400 }
      );
    }

    const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, '');
    const mimeType = body.mimeType || 'image/jpeg';
    const existingList = (body.existingSupplements ?? [])
      .map((s) => `- ${s.name} (${s.dosagePerServing}, geplant ${s.recommendedTime} Uhr)`)
      .join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const prompt = `Du bist ein präziser medizinisch-biochemischer Analyse-Assistent für eine deutsche Supplement-App.
Analysiere das Foto dieses Laborbefunds (Blutwerte) und extrahiere alle lesbaren Biomarker (z. B. Vitamin D, Ferritin, Eisen, Magnesium, Vitamin B12, Folsäure, Zink, TSH, hs-CRP, HbA1c, Cholesterin, Omega-3-Index usw.).

Bereits aktive Supplements des Nutzers:
${existingList || '(noch keine)'}

Regeln:
- Antworte ausschließlich auf Deutsch im vorgegebenen JSON-Schema.
- Übernimm nur Werte, die im Bild lesbar sind. Erfinde keine nicht sichtbaren Werte.
- Ordne jeden Biomarker sachlich als 'niedrig', 'optimal' oder 'erhoeht' anhand des Referenzbereichs ein.
- Gib pro Biomarker eine kurze, konkrete Empfehlung für Supplement-Timing oder Lebensstil (keine Heilversprechen, sachlicher Ton).`;

    let responseText: string | undefined;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    data: cleanBase64,
                    mimeType,
                  },
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: BLOODWORK_SCHEMA,
            temperature: 0.1,
          },
        });
        responseText = response.text;
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        if (!isTransientError(err) || attempt === 2) break;
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }

    if (lastError) {
      const transient = isTransientError(lastError);
      return NextResponse.json(
        {
          error: transient
            ? 'Die KI-Analyse ist momentan kurzzeitig ausgelastet. Bitte versuche es in wenigen Sekunden erneut.'
            : 'Der Laborbefund konnte nicht analysiert werden. Achte auf gute Beleuchtung und scharfe Schrift.',
        },
        { status: transient ? 503 : 500 }
      );
    }

    if (!responseText) {
      return NextResponse.json(
        { error: 'Die KI-Analyse hat keine Blutwerte zurückgegeben.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(responseText);
    const report = normalizeBloodworkAnalysis(parsed);

    if (!report) {
      return NextResponse.json(
        {
          error:
            'Auf dem Foto konnten keine eindeutigen Blutwerte erkannt werden. Bitte nutze ein schärferes Foto oder trage die Werte manuell ein.',
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ report });
  } catch {
    return NextResponse.json(
      { error: 'Fehler bei der Verarbeitung des Blutwerte-Fotos.' },
      { status: 500 }
    );
  }
}
