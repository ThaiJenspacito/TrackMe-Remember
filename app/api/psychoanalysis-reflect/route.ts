import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import {
  buildFallbackReflectiveImpulse,
  type PsychoanalysisEntry,
} from '@/lib/psychoanalysis-engine';

interface ReflectRequestBody {
  entries?: PsychoanalysisEntry[];
}

const SYSTEM_INSTRUCTION = `Du begleitest eine deutschsprachige Person in einem ruhigen, psychoanalytisch und tiefenpsychologisch orientierten Reflexionsraum (z. B. beim Spazierengehen oder im Stillen).

Haltung und Regeln:
- Antworte ausschließlich auf Deutsch, ruhig, warm, respektvoll und unaufdringlich (maximal 2 bis 3 kurze Sätze).
- Stelle KEINE Diagnosen, verwende KEINE klinischen Bewertungs-Labels (wie "Abwehrmechanismus erkannt" oder "Projektion") und gib keine vorschnellen Ratschläge.
- Würdige Pausen ([Pause Xs]), Zögern, bildhafte Sprache, Träume oder wiederkehrende Begriffe behutsam.
- Formuliere am Ende höchstens eine offene, einladende Rückfrage, die Raum für freie Assoziation lässt.
- Wenn Anzeichen akuter Selbstgefährdung oder Krise erkennbar sind, weise ruhig und einfühlsam auf professionelle Hilfe hin (z. B. TelefonSeelsorge 0800 111 0 111 / 0800 111 0 222).`;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ReflectRequestBody;
    const entries = Array.isArray(body.entries) ? body.entries.slice(-12) : [];

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        text: buildFallbackReflectiveImpulse(entries),
        source: 'local-reflection',
      });
    }

    const transcript = entries
      .map((entry) => {
        const speaker = entry.author === 'user' ? 'Sprechende Person' : 'Reflexionsimpuls';
        return `${speaker}: ${entry.text}`;
      })
      .join('\n\n');

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents:
        transcript.length > 0
          ? `Bisheriger Sitzungsverlauf:\n\n${transcript}\n\nGib jetzt auf Wunsch der Person einen einzigen ruhigen, offenen Reflexionsimpuls (2–3 Sätze).`
          : 'Die Person öffnet gerade eine neue ruhige Sitzung. Begrüße sie behutsam in 2 Sätzen und lade zur freien Assoziation ein.',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    const text = response.text?.trim() || buildFallbackReflectiveImpulse(entries);
    return NextResponse.json({
      text,
      source: 'gemini',
    });
  } catch {
    return NextResponse.json(
      {
        text: buildFallbackReflectiveImpulse([]),
        source: 'local-reflection',
      },
      { status: 200 }
    );
  }
}
