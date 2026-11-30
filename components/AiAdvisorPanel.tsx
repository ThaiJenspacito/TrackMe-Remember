'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AI_PROVIDER_CATALOG,
  buildDefaultQuickQuestions,
  type AiAnalysisResult,
  type AiChatMessage,
  type AiProviderId,
  type AiProviderStatus,
  type BioAdvisorContext,
} from '@/lib/ai-advisor-engine';

interface AiAdvisorPanelProps {
  context: BioAdvisorContext;
}

export default function AiAdvisorPanel({ context }: AiAdvisorPanelProps) {
  const [providers, setProviders] = useState<AiProviderStatus[]>(() =>
    AI_PROVIDER_CATALOG.map((p) => ({ ...p, configured: p.id === 'gemini' }))
  );
  const [selectedProvider, setSelectedProvider] = useState<AiProviderId>('gemini');
  const [analysis, setAnalysis] = useState<AiAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [isSendingFollowup, setIsSendingFollowup] = useState(false);

  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    missingEnvVar?: string;
  } | null>(null);
  const msgCounterRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetch('/api/ai-advisor', { method: 'GET' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { providers?: AiProviderStatus[] } | null) => {
        if (!active || !data?.providers) return;
        setProviders(data.providers);
      })
      .catch(() => {
        // Keep initial provider catalog silently on network glitch
      });

    return () => {
      active = false;
    };
  }, []);

  const activeProviderMeta = useMemo(
    () => providers.find((p) => p.id === selectedProvider) ?? providers[0],
    [providers, selectedProvider]
  );

  const geminiAvailable = useMemo(
    () => providers.some((p) => p.id === 'gemini' && p.configured),
    [providers]
  );

  const quickQuestions = useMemo(() => {
    if (analysis && analysis.suggestedQuestions.length > 0) {
      return analysis.suggestedQuestions;
    }
    return buildDefaultQuickQuestions(context);
  }, [analysis, context]);

  const handleRunAnalysis = async () => {
    setErrorBanner(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          mode: 'analyze',
          context,
        }),
      });
      const data = (await res.json()) as {
        analysis?: AiAnalysisResult;
        error?: string;
        missingEnvVar?: string;
      };

      if (!res.ok || !data.analysis) {
        setErrorBanner({
          message:
            data.error ?? 'Die KI-Auswertung konnte nicht abgeschlossen werden.',
          missingEnvVar: data.missingEnvVar,
        });
        return;
      }

      setAnalysis(data.analysis);
    } catch {
      setErrorBanner({
        message: 'Verbindung zum KI-Server fehlgeschlagen. Bitte versuche es erneut.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const sendFollowupQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isSendingFollowup) return;

    setErrorBanner(null);
    msgCounterRef.current += 1;
    const userMsg: AiChatMessage = {
      id: `u-${msgCounterRef.current}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setQuestionInput('');
    setIsSendingFollowup(true);

    try {
      const res = await fetch('/api/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          mode: 'followup',
          context,
          question: trimmed,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await res.json()) as {
        answer?: {
          provider: AiProviderId;
          providerName: string;
          model: string;
          content: string;
          timestamp: string;
        };
        error?: string;
        missingEnvVar?: string;
      };

      if (!res.ok || !data.answer) {
        setErrorBanner({
          message:
            data.error ?? 'Die Rückfrage konnte momentan nicht beantwortet werden.',
          missingEnvVar: data.missingEnvVar,
        });
        return;
      }

      msgCounterRef.current += 1;
      const assistantId = `a-${msgCounterRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: 'assistant',
          content: data.answer!.content,
          provider: data.answer!.provider,
          providerName: data.answer!.providerName,
          model: data.answer!.model,
          timestamp: data.answer!.timestamp,
        },
      ]);
    } catch {
      setErrorBanner({
        message: 'Netzwerkfehler bei der Rückfrage. Bitte versuche es erneut.',
      });
    } finally {
      setIsSendingFollowup(false);
    }
  };

  const handleFollowupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendFollowupQuestion(questionInput);
  };

  return (
    <section
      id="section-ai-advisor"
      aria-label="Multi-KI Auswertung und Optimierungs-Rückfragen"
      className="rounded-[24px] bg-[#0D1424]/75 backdrop-blur-xl border border-cyan-400/25 p-4 space-y-4 shadow-[0_20px_42px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
            <Bot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>KI-API · Gemini · GPT · Claude · Grok</span>
          </div>
          <h2 className="font-display text-base font-semibold text-white mt-0.5">
            KI-Auswertung &amp; Rückfragen
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
            Wähle ein Modell für deine Bio-Auswertung, Optimierungs-Empfehlungen und gezielte Rückfragen zu deinen Daten.
          </p>
        </div>
      </div>

      {/* 4-Provider Selector Grid */}
      <div
        role="radiogroup"
        aria-label="KI-Anbieter auswählen"
        className="grid grid-cols-2 gap-2"
      >
        {providers.map((provider) => {
          const isSelected = selectedProvider === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => {
                setSelectedProvider(provider.id);
                setErrorBanner(null);
              }}
              className={`min-h-[58px] rounded-2xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isSelected
                  ? 'bg-emerald-500/14 border-emerald-400/50 shadow-[0_8px_20px_-10px_rgba(16,185,129,0.55)]'
                  : 'bg-[#070B14]/75 border-white/[0.08] hover:border-white/[0.16]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-white truncate">
                  {provider.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.5 rounded-md border shrink-0 ${
                    provider.configured
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                      : 'bg-white/[0.04] border-white/[0.1] text-slate-400'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      provider.configured ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  <span>{provider.configured ? 'Aktiv' : 'Secret'}</span>
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono truncate mt-1">
                {provider.vendor} · {provider.model}
              </p>
            </button>
          );
        })}
      </div>

      {/* Primary Analysis Trigger */}
      <button
        type="button"
        disabled={isAnalyzing}
        onClick={handleRunAnalysis}
        className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_10px_24px_-8px_rgba(16,185,129,0.65)]"
      >
        {isAnalyzing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{activeProviderMeta?.name} wertet deine Daten aus…</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              KI-Auswertung &amp; Empfehlungen mit {activeProviderMeta?.name} starten
            </span>
          </>
        )}
      </button>

      {/* Honest Server / Configuration Error Banner */}
      {errorBanner && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-500/12 border border-amber-400/35 p-3 space-y-2 text-xs text-amber-100"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="h-4 w-4 text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1 min-w-0">
              <p className="leading-relaxed">{errorBanner.message}</p>
              {errorBanner.missingEnvVar && (
                <p className="text-[11px] font-mono text-amber-300">
                  Server-Variable: {errorBanner.missingEnvVar}
                </p>
              )}
            </div>
          </div>

          {errorBanner.missingEnvVar && selectedProvider !== 'gemini' && geminiAvailable && (
            <button
              type="button"
              onClick={() => {
                setSelectedProvider('gemini');
                setErrorBanner(null);
              }}
              className="min-h-[36px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[11px] transition-colors"
            >
              Direkt zu Gemini wechseln
            </button>
          )}
        </div>
      )}

      {/* Structured AI Analysis Output */}
      {analysis && (
        <div className="rounded-2xl bg-[#070B14]/80 border border-emerald-400/25 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auswertung von {analysis.providerName}</span>
            </span>
            <span className="font-mono text-[10px] text-slate-400 truncate">
              {analysis.model}
            </span>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">{analysis.summary}</p>

          {analysis.recommendations.length > 0 && (
            <div className="space-y-2">
              {analysis.recommendations.map((rec, idx) => {
                const badgeTone =
                  rec.priority === 'hoch'
                    ? 'text-amber-300'
                    : rec.priority === 'optimal'
                      ? 'text-emerald-300'
                      : 'text-cyan-300';

                return (
                  <article
                    key={`ai-rec-${idx}`}
                    className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-slate-400 font-medium">{rec.category}</span>
                      <span className={`font-semibold ${badgeTone}`}>
                        {rec.priority === 'hoch'
                          ? 'Fokus'
                          : rec.priority === 'optimal'
                            ? 'Optimal'
                            : 'Optimierung'}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold text-white leading-snug">
                      {rec.title}
                    </h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {rec.detail}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          <p className="text-[10px] text-slate-500 leading-relaxed">
            {analysis.disclaimer}
          </p>
        </div>
      )}

      {/* Interactive Follow-Up Q&A Section */}
      <div className="pt-3 border-t border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <h3 className="font-display text-xs font-semibold text-white">
              Rückfragen zur Optimierung
            </h3>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              aria-label="Rückfragen-Verlauf leeren"
              className="min-h-[30px] px-2 rounded-lg text-[10px] text-slate-400 hover:text-rose-300 hover:bg-white/[0.05] flex items-center gap-1"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Leeren</span>
            </button>
          )}
        </div>

        {/* Context-Aware Quick Question Prompts */}
        <div className="flex flex-col gap-1.5">
          {quickQuestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSendingFollowup}
              onClick={() => void sendFollowupQuestion(q)}
              className="min-h-[38px] px-3 py-2 rounded-xl bg-[#070B14]/75 hover:bg-white/[0.07] border border-white/[0.09] text-left text-[11px] text-slate-200 leading-snug transition-colors disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Conversation Thread */}
        {messages.length > 0 && (
          <div
            aria-label="Rückfragen-Verlauf"
            className="space-y-2.5 max-h-72 overflow-y-auto phone-scroll pr-0.5"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-emerald-500/14 border border-emerald-400/25 text-emerald-50 ml-5'
                    : 'bg-[#070B14]/85 border border-white/[0.1] text-slate-200 mr-3'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] mb-1">
                  <span
                    className={
                      msg.role === 'user'
                        ? 'font-semibold text-emerald-300'
                        : 'font-semibold text-cyan-300'
                    }
                  >
                    {msg.role === 'user' ? 'Deine Rückfrage' : msg.providerName ?? 'KI-Berater'}
                  </span>
                  {msg.model && (
                    <span className="font-mono text-[9px] text-slate-500">
                      {msg.model}
                    </span>
                  )}
                </div>
                <p>{msg.content}</p>
              </div>
            ))}
            {isSendingFollowup && (
              <div className="rounded-2xl bg-[#070B14]/80 border border-white/[0.08] p-3 text-xs text-slate-400 flex items-center gap-2 mr-3">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" aria-hidden="true" />
                <span>{activeProviderMeta?.name} formuliert eine Antwort…</span>
              </div>
            )}
          </div>
        )}

        {/* Follow-up Input Form */}
        <form onSubmit={handleFollowupSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder={`Rückfrage an ${activeProviderMeta?.name} stellen…`}
            aria-label="Rückfrage zur Optimierung eingeben"
            maxLength={500}
            className="flex-1 min-h-[44px] rounded-xl bg-[#070B14] border border-white/[0.12] px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={isSendingFollowup || questionInput.trim().length < 2}
            aria-label="Rückfrage absenden"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 flex items-center justify-center shrink-0 transition-colors"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
