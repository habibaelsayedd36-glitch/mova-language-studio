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
  } | null;
};

type ScenarioInfo = {
  id: number;
  title: string;
  description: string;
  setting: string;
  goal: string;
  openingLine: string;
  personaCode: string;
  personaName: string;
  personaRole: string;
  level: string;
  vocabFocus: string[];
  phrases: { target: string; meaning: string }[];
};

export function ConversationRoom({
  scenario,
  initialConversationId,
  initialMessages,
  status,
  languageName,
  phrases,
}: {
  scenario: ScenarioInfo;
  initialConversationId: number | null;
  initialMessages: ChatMessage[];
  status: AiStatus;
  languageName: string;
  phrases: { target: string; meaning: string }[];
}) {
  const [conversationId, setConversationId] = useState<number | null>(initialConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages.length
      ? initialMessages
      : [
          {
            id: 0,
            role: "assistant",
            content: `${scenario.openingLine}`,
            provider: "local",
            feedback: null,
          },
        ],
  );
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const tempId = useRef(-1);

  const learnerTurns = messages.filter((message) => message.role === "user");
  const words = learnerTurns.reduce((total, turn) => total + turn.content.trim().split(/\s+/).filter(Boolean).length, 0);

  function speak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceMessage("Speech synthesis is unavailable in this browser. The script is always available as text.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function record() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage(
        "Browser speech recognition is not available here, and no external voice provider is configured. Type your turn instead — it is graded the same way.",
      );
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const said = event.results[0]?.[0]?.transcript ?? "";
        setInput((prev) => (prev ? `${prev} ${said}` : said));
      };
      recognition.onerror = () => {
        setVoiceMessage("Microphone capture failed. Check browser permissions, or type your response.");
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      setListening(true);
      setVoiceMessage(null);
      recognition.start();
    } catch {
      setVoiceMessage("Microphone access failed. Type your response instead.");
      setListening(false);
    }
  }

  async function send() {
    const message = input.trim();
    if (!message || sending) return;
    setSending(true);
    setError(null);
    setMessages((prev) => [...prev, { id: tempId.current, role: "user", content: message, provider: "user" }]);
    tempId.current -= 1;
    setInput("");
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, conversationId, mode: "scenario", scenarioId: scenario.id }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; conversationId?: number; message?: ChatMessage };
      if (!response.ok || !data.ok || !data.message) throw new Error(data.error ?? "Conversation failed.");
      setConversationId(data.conversationId ?? conversationId);
      setMessages((prev) => [...prev, data.message as ChatMessage]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Conversation failed.");
    } finally {
      setSending(false);
    }
  }

  const recentFeedback = [...messages].reverse().find((message) => message.role === "assistant" && message.feedback);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_17rem]">
      <div className="mova-card flex min-h-[32rem] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 bg-ivory/60 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <CharacterBubble code={scenario.personaCode} size={38} />
            <div>
              <p className="text-sm font-semibold text-ink">
                {scenario.personaName} <span className="font-normal text-ink-muted">· {scenario.personaRole}</span>
              </p>
              <p className="text-[0.68rem] text-ink-muted">{scenario.setting}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Pill tone="powder">{scenario.level}</Pill>
            <Pill tone={status.configured ? "teal" : "lavender"}>{status.configured ? "AI roleplay" : "Scaffolded roleplay"}</Pill>
          </div>
        </div>

        {!status.configured && (
          <div className="border-b border-powder-deep/30 bg-powder/35 px-4 py-2.5 text-[0.72rem] leading-relaxed text-ink-soft">
            <strong className="text-ink">Scaffolded mode.</strong> Partner turns come from MOVA&apos;s scenario scripts in English, while you practise producing {languageName}. Configure an AI provider to make {scenario.personaName} respond freely in the target language.
          </div>
        )}

        <div className="mova-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
          <div className="rounded-xl border border-lavender/20 bg-lavender-soft/25 p-3 text-xs text-ink-soft">
            <strong className="text-ink">Goal:</strong> {scenario.goal}
          </div>
          {messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <div key={`${message.id}-${message.content.slice(0, 8)}`} className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
                {!isUser && <CharacterBubble code={scenario.personaCode} size={28} />}
                <div className={`max-w-[85%] ${isUser ? "text-end" : ""}`}>
                  <div className={`rounded-2xl px-3.5 py-2.5 text-[0.87rem] leading-relaxed ${isUser ? "bg-teal text-white" : "border border-ink/8 bg-white/85 text-ink"}`}>
                    {message.content}
                  </div>
                  {!isUser && (
                    <button type="button" onClick={() => speak(message.content)} className="mt-1 inline-flex items-center gap-1 text-[0.65rem] text-ink-muted hover:text-ink">
                      <Icon name="speaker" className="h-3.5 w-3.5" /> Play line
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {sending && <p className="text-xs text-ink-muted">{scenario.personaName} is responding…</p>}
          <div ref={endRef} />
        </div>

        {error && <p className="mx-4 mb-2 rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-xs text-ink">{error}</p>}
        {voiceMessage && <p className="mx-4 mb-2 rounded-lg border border-coral/25 bg-coral-soft/30 px-3 py-2 text-xs text-ink">{voiceMessage}</p>}

        <div className="border-t border-ink/8 bg-white/70 p-3">
          <div className="flex gap-2">
            <textarea
              className="mova-input min-h-[2.8rem] resize-none"
              rows={2}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              placeholder={`Reply to ${scenario.personaName}…`}
              aria-label="Your conversation turn"
            />
            <div className="flex flex-col gap-1.5">
              <button type="button" onClick={record} className="mova-btn mova-btn-ghost !px-3 !py-2" aria-label="Record with your voice">
                <Icon name="mic" className={`h-4 w-4 ${listening ? "text-coral" : ""}`} />
              </button>
              <button type="button" onClick={() => void send()} className="mova-btn mova-btn-primary !px-3 !py-2" disabled={sending || !input.trim()} aria-label="Send turn">
                <Icon name="send" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-3">
        <div className="mova-card p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Phrase support</p>
          <ul className="mt-2 space-y-1.5 text-xs">
            {(phrases.length ? phrases : scenario.phrases).map((phrase) => (
              <li key={phrase.target} className="rounded-lg border border-ink/8 bg-white/60 px-2.5 py-2">
                <p className="font-semibold text-ink">{phrase.target}</p>
                <p className="text-ink-muted">{phrase.meaning}</p>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => speak((phrases[0] ?? scenario.phrases[0])?.target ?? scenario.openingLine)} className="mt-2 inline-flex items-center gap-1 text-[0.72rem] font-semibold text-lavender-deep">
            <Icon name="speaker" className="h-3.5 w-3.5" /> Hear first phrase
          </button>
        </div>

        {recentFeedback?.feedback && (
          <div className="mova-card p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Latest feedback</p>
            {recentFeedback.feedback.corrections && recentFeedback.feedback.corrections.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-ink-soft">
                {recentFeedback.feedback.corrections.slice(0, 3).map((correction) => (
                  <li key={correction}>• {correction}</li>
                ))}
              </ul>
            )}
            {recentFeedback.feedback.suggestions && recentFeedback.feedback.suggestions.length > 0 && (
              <p className="mt-2 text-xs text-ink-muted">{recentFeedback.feedback.suggestions[0]}</p>
            )}
          </div>
        )}

        <div className="mova-card p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Session</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-lg bg-ivory-deep/70 py-2">
              <p className="font-display text-lg text-ink">{learnerTurns.length}</p>
              <p className="text-[0.62rem] uppercase tracking-[0.1em] text-ink-muted">Turns</p>
            </div>
            <div className="rounded-lg bg-ivory-deep/70 py-2">
              <p className="font-display text-lg text-ink">{words}</p>
              <p className="text-[0.62rem] uppercase tracking-[0.1em] text-ink-muted">Words</p>
            </div>
          </div>
          <button type="button" onClick={() => setShowSummary(true)} className="mova-btn mova-btn-soft mt-2 w-full !py-2 !text-[0.78rem]">
            End &amp; view summary
          </button>
          <p className="mt-2 text-[0.68rem] leading-relaxed text-ink-muted">{status.voice.note}</p>
        </div>
      </aside>

      {showSummary && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/45 p-4" role="dialog" aria-modal="true">
          <div className="mova-card w-full max-w-lg p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-lavender-deep">Conversation summary</p>
                <h3 className="font-display text-xl text-ink">{scenario.title}</h3>
              </div>
              <button type="button" onClick={() => setShowSummary(false)} aria-label="Close summary">
                <Icon name="close" className="h-5 w-5 text-ink-muted" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-ink-soft">
              <p>
                You took <strong className="text-ink">{learnerTurns.length}</strong> turns and produced <strong className="text-ink">{words}</strong> words
                {learnerTurns.length > 0 ? ` (about ${Math.round(words / learnerTurns.length)} per turn)` : ""}.
              </p>
              <div className="rounded-xl border border-teal/20 bg-teal-soft/40 p-3">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-teal">Strengths</p>
                <ul className="mt-1 space-y-0.5 text-xs">
                  <li>• {learnerTurns.length >= 3 ? "You sustained the exchange across several turns." : "You opened the conversation — the hardest step."}</li>
                  <li>• {words >= 15 ? "Your replies carried real detail." : "Your replies were short and clear."}</li>
                </ul>
              </div>
              <div className="rounded-xl border border-coral/20 bg-coral-soft/30 p-3">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-coral">Next focus</p>
                <ul className="mt-1 space-y-0.5 text-xs">
                  <li>• Add one follow-up question to each reply.</li>
                  <li>• Use a phrase from the support panel in your next turn.</li>
                </ul>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/conversation" className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]">
                More scenarios
              </Link>
              <button type="button" onClick={() => { setShowSummary(false); setMessages([]); setConversationId(null); }} className="mova-btn mova-btn-ghost !py-2 !text-[0.82rem]">
                Start again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
