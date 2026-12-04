"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { AiStatus } from "@/lib/ai";
import { CharacterBubble, Icon, Pill } from "@/components/ui";

type ChatMessage = {
  id: number;
  role: string;
  content: string;
  provider: string;
  feedback?: {
    corrections?: string[];
    suggestions?: string[];
    vocabulary?: { target: string; meaning: string }[];
    pronunciation?: string;
  } | null;
};

type ConversationSummary = { id: number; title: string; updatedAt: string };

const QUICK_PROMPTS = [
  "Explain the difference between ser and estar",
  "Check my sentence: I have went to the market yesterday",
  "How do I say “where is the station” in Spanish?",
  "Build me a 15-minute study plan",
];

export function TutorChat({
  initialConversationId,
  initialMessages,
  conversations,
  status,
  level,
  languageName,
  learnerName,
  initialInput = "",
}: {
  initialConversationId: number | null;
  initialMessages: ChatMessage[];
  conversations: ConversationSummary[];
  status: AiStatus;
  level: string;
  languageName: string;
  learnerName: string;
  initialInput?: string;
}) {
  const [conversationId, setConversationId] = useState<number | null>(initialConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState(initialInput);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ConversationSummary[]>(conversations);
  const endRef = useRef<HTMLDivElement | null>(null);
  const tempId = useRef(-1);

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;
    setSending(true);
    setError(null);
    const optimistic: ChatMessage = { id: tempId.current, role: "user", content: message, provider: "user" };
    tempId.current -= 1;
    setMessages((prev) => [...prev, optimistic]);
    setInput("");
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, conversationId }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        conversationId?: number;
        message?: ChatMessage;
      };
      if (!response.ok || !data.ok || !data.message) throw new Error(data.error ?? "The tutor could not reply.");
      setConversationId(data.conversationId ?? conversationId);
      setMessages((prev) => [...prev, data.message as ChatMessage]);
      const title = optimistic.content.slice(0, 54);
      setHistory((prev) => {
        if (data.conversationId && prev.some((item) => item.id === data.conversationId)) return prev;
        return [{ id: data.conversationId ?? 0, title, updatedAt: new Date().toISOString() }, ...prev].slice(0, 12);
      });
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 60);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "The tutor is unavailable.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
      <div className="mova-card flex min-h-[34rem] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 bg-ivory/60 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <CharacterBubble code="maya" size={36} />
            <div>
              <p className="text-sm font-semibold text-ink">MOVA Coach</p>
              <p className="text-[0.68rem] text-ink-muted">
                {status.configured ? `${status.provider} · ${status.model}` : "Built-in coaching engine"} · Level {level} · {languageName}
              </p>
            </div>
          </div>
          <Pill tone={status.configured ? "teal" : "powder"}>{status.configured ? "AI connected" : "Local engine"}</Pill>
        </div>

        {!status.configured && (
          <div className="border-b border-powder-deep/30 bg-powder/35 px-4 py-2.5 text-[0.72rem] leading-relaxed text-ink-soft">
            <strong className="text-ink">Awaiting AI provider configuration.</strong> {status.note}
          </div>
        )}

        <div className="mova-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="rounded-2xl border border-lavender/20 bg-lavender-soft/30 p-4">
              <p className="text-sm font-semibold text-ink">{learnerName}, what should we work on?</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                I can explain grammar at your {level} level, correct a sentence, translate a phrase from your lessons, or plan your next session. I remember this conversation.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => send(prompt)} className="rounded-full border border-lavender/25 bg-white/80 px-3 py-1.5 text-[0.72rem] font-medium text-ink transition hover:border-lavender/60">
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <div key={message.id} className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
                {!isUser && <CharacterBubble code="maya" size={30} />}
                <div className={`max-w-[86%] ${isUser ? "text-end" : ""}`}>
                  <div
                    className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[0.86rem] leading-relaxed ${
                      isUser ? "bg-navy text-ivory" : "border border-ink/8 bg-white/85 text-ink"
                    }`}
                  >
                    {message.content}
                  </div>
                  {!isUser && message.feedback && (
                    <div className="mt-1.5 space-y-1.5 text-start">
                      {message.feedback.corrections && message.feedback.corrections.length > 0 && (
                        <div className="rounded-xl border border-coral/25 bg-coral-soft/35 px-3 py-2">
                          <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-coral">Corrections</p>
                          <ul className="mt-1 space-y-0.5 text-xs text-ink-soft">
                            {message.feedback.corrections.map((correction) => (
                              <li key={correction}>• {correction}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {message.feedback.vocabulary && message.feedback.vocabulary.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {message.feedback.vocabulary.map((word) => (
                            <span key={word.target} className="rounded-full border border-teal/25 bg-teal-soft/50 px-2.5 py-1 text-[0.7rem] text-ink">
                              {word.target} · {word.meaning}
                            </span>
                          ))}
                        </div>
                      )}
                      {message.feedback.suggestions && message.feedback.suggestions.length > 0 && (
                        <p className="text-[0.7rem] text-ink-muted">{message.feedback.suggestions[0]}</p>
                      )}
                    </div>
                  )}
                  {message.provider && !isUser && (
                    <p className="mt-1 text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted/70">
                      {message.provider === "local" ? "Built-in engine" : message.provider}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
          {sending && <p className="text-xs text-ink-muted">MOVA Coach is writing…</p>}
          <div ref={endRef} />
        </div>

        {error && <p className="mx-4 mb-2 rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-xs text-ink">{error}</p>}

        <form
          className="flex items-end gap-2 border-t border-ink/8 bg-white/70 p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(input);
              }
            }}
            rows={2}
            placeholder="Ask about grammar, ask for a correction, or request a study plan…"
            className="mova-input min-h-[3rem] resize-none"
            aria-label="Message the MOVA tutor"
          />
          <button type="submit" className="mova-btn mova-btn-primary !px-4 !py-3" disabled={sending || !input.trim()}>
            <Icon name="send" className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </button>
        </form>
      </div>

      <aside className="space-y-3">
        <div className="mova-card p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Conversation history</p>
          <div className="mt-2 space-y-1.5">
            {history.length === 0 && <p className="text-xs text-ink-muted">Your saved conversations will appear here.</p>}
            {history.map((conversation) => (
              <Link
                key={conversation.id}
                href={`/tutor?c=${conversation.id}`}
                className={`block rounded-lg border px-2.5 py-2 text-xs transition ${
                  conversation.id === conversationId ? "border-lavender/40 bg-lavender-soft/40 text-ink" : "border-ink/8 bg-white/60 text-ink-soft hover:border-lavender/30"
                }`}
              >
                <span className="line-clamp-2">{conversation.title}</span>
              </Link>
            ))}
          </div>
          <Link href="/tutor?new=1" className="mt-3 inline-flex items-center gap-1 text-[0.72rem] font-semibold text-lavender-deep hover:text-coral">
            <Icon name="plus" className="h-3.5 w-3.5" /> New conversation
          </Link>
        </div>
        <div className="mova-card p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Tutor settings</p>
          <dl className="mt-2 space-y-1.5 text-xs text-ink-soft">
            <div className="flex justify-between gap-2">
              <dt>Level</dt>
              <dd className="font-semibold text-ink">{level}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Target language</dt>
              <dd className="font-semibold text-ink">{languageName}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Provider</dt>
              <dd className="font-semibold text-ink">{status.configured ? status.provider : "local"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Voice</dt>
              <dd className="font-semibold text-ink">{status.voice.provider}</dd>
            </div>
          </dl>
          <p className="mt-2 text-[0.68rem] leading-relaxed text-ink-muted">{status.voice.note}</p>
        </div>
      </aside>
    </div>
  );
}
