import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import {
  AI_PROVIDER_CATALOG,
  buildBioAdvisorContextText,
  getProviderDescriptor,
  isPlaceholderSecret,
  isValidAiProvider,
  parseStructuredAiAnalysis,
  sanitizeChatHistory,
  type AiAdvisorMode,
  type AiProviderId,
  type AiProviderStatus,
  type BioAdvisorContext,
} from '@/lib/ai-advisor-engine';

const ANALYSIS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description:
        'Präzise, ruhige deutsche Gesamtauswertung der aktuellen Bio-Health-Daten (2-3 Sätze).',
    },
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Kurzer, konkreter Empfehlungstitel' },
          detail: {
            type: Type.STRING,
            description: 'Konkreter, umsetzbarer Optimierungsschritt auf Deutsch (1-2 Sätze)',
          },
          category: {
            type: Type.STRING,
            description:
              'Kategorie wie Supplements, Blutwerte, Gewicht, Sport, Hydration, Fasten oder Schlaf',
          },
          priority: {
            type: Type.STRING,
            enum: ['hoch', 'mittel', 'optimal'],
            description: 'Priorität der Empfehlung',
          },
        },
        required: ['title', 'detail', 'category', 'priority'],
      },
    },
    suggestedQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 kurze, hilfreiche Rückfragen auf Deutsch zur weiteren Optimierung',
    },
    disclaimer: {
      type: Type.STRING,
      description: 'Kurzer sachlicher Hinweis, dass dies keine ärztliche Beratung ersetzt',
    },
  },
  required: ['summary', 'recommendations', 'suggestedQuestions'],
};

const SYSTEM_PROMPT_ANALYZE = `Du bist ein sachlicher, ruhiger Bio-Health- und Chronobiologie-Optimierungsberater für eine deutsche Supplement-App.
Analysiere die bereitgestellten Tagesdaten des Nutzers (Supplements, Hydration, Routinen, Sport, Gewicht, Fasten, Tagesbefinden, Vitalwerte und Blutwerte).
Regeln:
- Antworte ausschließlich auf Deutsch und gib valides JSON mit den Feldern "summary", "recommendations" (Array mit title, detail, category, priority: "hoch"|"mittel"|"optimal"), "suggestedQuestions" (3 kurze Rückfragen) und "disclaimer" zurück.
- Beziehe dich konkret auf die echten Zahlen und Einträge des Nutzers.
- Keine Heilversprechen, keine Diagnosen, keine übertriebene Sprache.`;

const SYSTEM_PROMPT_FOLLOWUP = `Du bist ein sachlicher, ruhiger Bio-Health- und Chronobiologie-Berater für eine deutsche Supplement-App.
Du beantwortest Rückfragen des Nutzers zur Optimierung seines Plans auf Basis seiner aktuellen Daten (Supplements, 7-Tage-History, Gewicht, Wasser, Sport, Fasten, Tagesbefinden, Vitalwerte, Blutwerte).
Regeln:
- Antworte ausschließlich auf Deutsch, klar strukturiert und praxisnah (max. 140 Wörter).
- Verzichte auf Markdown-Sternchen (** oder __); nutze saubere kurze Absätze und einfache Spiegelstriche (-).
- Nenne konkrete Uhrzeiten, Abstände oder realistische Alltagsschritte passend zu den Nutzerdaten.
- Stelle bei Bedarf am Ende eine kurze hilfreiche Rückfrage zur weiteren Feinjustierung.
- Keine ärztlichen Diagnosen oder Heilversprechen.`;

function readProviderApiKey(provider: AiProviderId): string | null {
  const keyMap: Record<AiProviderId, string | undefined> = {
    gemini: process.env.GEMINI_API_KEY,
    gpt: process.env.OPENAI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY,
    grok: process.env.XAI_API_KEY,
  };
  const raw = keyMap[provider]?.trim();
  if (!raw || isPlaceholderSecret(raw)) return null;
  return raw;
}

function isTransientStatus(status: number, message: string): boolean {
  return (
    status === 429 ||
    status === 503 ||
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED')
  );
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  mode: AiAdvisorMode;
  contextText: string;
  question?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const userPayload =
    params.mode === 'analyze'
      ? `Aktuelle Nutzerdaten:\n${params.contextText}\n\nErstelle jetzt eine strukturierte Auswertung und 3–4 konkrete Optimierungs-Empfehlungen als JSON.`
      : `Aktuelle Nutzerdaten:\n${params.contextText}\n\n${
          params.history.length > 0
            ? `Bisheriger Verlauf:\n${params.history
                .map((m) => `${m.role === 'user' ? 'Nutzer' : 'Berater'}: ${m.content}`)
                .join('\n')}\n\n`
            : ''
        }Neue Rückfrage des Nutzers:\n${params.question}`;

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: params.model,
        contents: userPayload,
        config:
          params.mode === 'analyze'
            ? {
                systemInstruction: SYSTEM_PROMPT_ANALYZE,
                responseMimeType: 'application/json',
                responseSchema: ANALYSIS_SCHEMA,
              }
            : {
                systemInstruction: SYSTEM_PROMPT_FOLLOWUP,
              },
      });
      const text = (response.text ?? '').trim();
      if (!text) throw new Error('Leere Antwort von Gemini erhalten.');
      return text;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err ?? '');
      if (!isTransientStatus(0, msg) || attempt === 2) break;
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError ?? new Error('Gemini Anfrage fehlgeschlagen.');
}

async function callOpenAiCompatible(params: {
  endpoint: 'https://api.openai.com/v1/chat/completions' | 'https://api.x.ai/v1/chat/completions';
  apiKey: string;
  model: string;
  mode: AiAdvisorMode;
  contextText: string;
  question?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<string> {
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    {
      role: 'system',
      content:
        params.mode === 'analyze'
          ? SYSTEM_PROMPT_ANALYZE
          : `${SYSTEM_PROMPT_FOLLOWUP}\n\nAktuelle Nutzerdaten:\n${params.contextText}`,
    },
  ];

  if (params.mode === 'analyze') {
    messages.push({
      role: 'user',
      content: `Aktuelle Nutzerdaten:\n${params.contextText}\n\nAntworte ausschließlich als valides JSON-Objekt mit summary, recommendations, suggestedQuestions und disclaimer.`,
    });
  } else {
    for (const h of params.history) {
      messages.push({ role: h.role, content: h.content });
    }
    messages.push({ role: 'user', content: params.question ?? '' });
  }

  const res = await fetch(params.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      messages,
      ...(params.mode === 'analyze' ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HTTP_${res.status}:${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Leere Antwort vom Modell erhalten.');
  return content;
}

async function callClaude(params: {
  apiKey: string;
  model: string;
  mode: AiAdvisorMode;
  contextText: string;
  question?: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<string> {
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> =
    params.mode === 'analyze'
      ? [
          {
            role: 'user',
            content: `Aktuelle Nutzerdaten:\n${params.contextText}\n\nAntworte ausschließlich als valides JSON-Objekt mit summary, recommendations, suggestedQuestions und disclaimer.`,
          },
        ]
      : [
          ...params.history,
          { role: 'user', content: params.question ?? '' },
        ];

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': params.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: 1024,
      system:
        params.mode === 'analyze'
          ? SYSTEM_PROMPT_ANALYZE
          : `${SYSTEM_PROMPT_FOLLOWUP}\n\nAktuelle Nutzerdaten:\n${params.contextText}`,
      messages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HTTP_${res.status}:${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = data.content
    ?.filter((b) => b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n')
    .trim();

  if (!text) throw new Error('Leere Antwort von Claude erhalten.');
  return text;
}

export async function GET() {
  const providers: AiProviderStatus[] = AI_PROVIDER_CATALOG.map((descriptor) => ({
    ...descriptor,
    configured: Boolean(readProviderApiKey(descriptor.id)),
  }));

  return NextResponse.json({ providers });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      provider?: unknown;
      mode?: unknown;
      context?: BioAdvisorContext;
      question?: unknown;
      history?: unknown;
    };

    if (!isValidAiProvider(body.provider)) {
      return NextResponse.json(
        { error: 'Ungültiger KI-Anbieter. Bitte wähle Gemini, GPT, Claude oder Grok.' },
        { status: 400 }
      );
    }

    const mode: AiAdvisorMode = body.mode === 'followup' ? 'followup' : 'analyze';
    const descriptor = getProviderDescriptor(body.provider);
    const apiKey = readProviderApiKey(body.provider);

    if (!apiKey) {
      return NextResponse.json(
        {
          error: `${descriptor.name} (${descriptor.vendor}) ist auf dem Server noch nicht verbunden. Hinterlege ${descriptor.envVar} in den Server-Secrets, oder nutze direkt einen aktiven Anbieter wie Gemini.`,
          missingEnvVar: descriptor.envVar,
          provider: descriptor.id,
        },
        { status: 503 }
      );
    }

    if (!body.context || typeof body.context !== 'object') {
      return NextResponse.json(
        { error: 'Bio-Health-Kontextdaten fehlen für die Auswertung.' },
        { status: 400 }
      );
    }

    const question =
      typeof body.question === 'string' ? body.question.trim().slice(0, 1000) : '';
    if (mode === 'followup' && question.length < 2) {
      return NextResponse.json(
        { error: 'Bitte gib eine konkrete Rückfrage zur Optimierung ein.' },
        { status: 400 }
      );
    }

    const contextText = buildBioAdvisorContextText(body.context);
    const history = sanitizeChatHistory(body.history);

    let rawResponse: string;
    if (body.provider === 'gemini') {
      rawResponse = await callGemini({
        apiKey,
        model: descriptor.model,
        mode,
        contextText,
        question,
        history,
      });
    } else if (body.provider === 'gpt') {
      rawResponse = await callOpenAiCompatible({
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey,
        model: descriptor.model,
        mode,
        contextText,
        question,
        history,
      });
    } else if (body.provider === 'grok') {
      rawResponse = await callOpenAiCompatible({
        endpoint: 'https://api.x.ai/v1/chat/completions',
        apiKey,
        model: descriptor.model,
        mode,
        contextText,
        question,
        history,
      });
    } else {
      rawResponse = await callClaude({
        apiKey,
        model: descriptor.model,
        mode,
        contextText,
        question,
        history,
      });
    }

    if (mode === 'analyze') {
      const analysis = parseStructuredAiAnalysis(
        rawResponse,
        body.provider,
        descriptor.model
      );
      if (!analysis) {
        return NextResponse.json(
          {
            error: `Die Antwort von ${descriptor.name} konnte nicht als strukturierte Auswertung gelesen werden. Bitte erneut versuchen.`,
          },
          { status: 502 }
        );
      }
      return NextResponse.json({ analysis });
    }

    return NextResponse.json({
      answer: {
        provider: descriptor.id,
        providerName: descriptor.name,
        model: descriptor.model,
        content: rawResponse,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err ?? '');
    const transient = isTransientStatus(0, msg);
    const authFail = msg.includes('HTTP_401') || msg.includes('HTTP_403') || msg.includes('API_KEY_INVALID');

    return NextResponse.json(
      {
        error: authFail
          ? 'Der hinterlegte API-Schlüssel wurde vom Anbieter abgelehnt. Bitte prüfe den Schlüssel in Settings > Secrets.'
          : transient
            ? 'Der gewählte KI-Dienst ist momentan ausgelastet. Bitte versuche es in wenigen Sekunden erneut.'
            : 'Die KI-Anfrage konnte momentan nicht abgeschlossen werden. Bitte prüfe die Verbindung oder versuche es erneut.',
      },
      { status: authFail ? 401 : transient ? 503 : 500 }
    );
  }
}
