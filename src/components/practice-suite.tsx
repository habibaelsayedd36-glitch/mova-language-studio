"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CharacterBubble, EmptyState, Icon, Pill, Progress } from "@/components/ui";

/* ----------------------------- vocabulary ----------------------------- */

type VocabItem = {
  id: number;
  term: string;
  translation: string;
  note: string | null;
  example: string | null;
  mastery: number;
  reviewCount: number;
};

export function VocabularyLibrary({ initialItems, languageName }: { initialItems: VocabItem[]; languageName: string }) {
  const [items, setItems] = useState(initialItems);
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const filtered = items.filter(
    (item) => item.term.toLowerCase().includes(query.toLowerCase()) || item.translation.toLowerCase().includes(query.toLowerCase()),
  );

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ term, translation, note }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; item?: VocabItem };
      if (!response.ok || !data.ok || !data.item) throw new Error(data.error ?? "Could not save this word.");
      setItems((prev) => [data.item as VocabItem, ...prev]);
      setTerm("");
      setTranslation("");
      setNote("");
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : "Could not save this word.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    const previous = items;
    setItems((prev) => prev.filter((item) => item.id !== id));
    const response = await fetch(`/api/vocabulary?id=${id}`, { method: "DELETE" });
    if (!response.ok) setItems(previous);
  }

  async function review(item: VocabItem, knew: boolean) {
    const response = await fetch("/api/vocabulary", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, knew, mastery: item.mastery }),
    });
    const data = (await response.json()) as { ok: boolean; item?: VocabItem };
    if (data.ok && data.item) {
      setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, ...data.item } : entry)));
    }
    setRevealed(false);
    setReviewIndex((index) => (index + 1) % Math.max(1, items.length));
  }

  if (reviewMode && items.length > 0) {
    const item = items[reviewIndex % items.length];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setReviewMode(false)} className="mova-btn mova-btn-ghost !py-2 !text-[0.8rem]">
            Exit review
          </button>
          <Pill tone="lavender">
            {reviewIndex + 1} / {items.length}
          </Pill>
        </div>
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mova-card flex min-h-56 w-full flex-col items-center justify-center gap-3 p-8 text-center transition hover:border-lavender/40"
        >
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-lavender-deep">{revealed ? "Meaning" : languageName}</p>
          <p className="font-display text-3xl text-ink" dir="auto">
            {revealed ? item.translation : item.term}
          </p>
          {revealed && item.example && <p className="max-w-md text-sm text-ink-muted" dir="auto">{item.example}</p>}
          {!revealed && <p className="text-xs text-ink-muted">Recall the meaning, then tap to reveal.</p>}
        </button>
        {revealed ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => void review(item, true)} className="mova-btn mova-btn-primary">
              I knew it
            </button>
            <button type="button" onClick={() => void review(item, false)} className="mova-btn mova-btn-ghost">
              Show again sooner
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setRevealed(true)} className="mova-btn mova-btn-soft w-full">
            Reveal meaning
          </button>
        )}
        <p className="text-center text-[0.7rem] text-ink-muted">Mastery levels schedule your next review automatically.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <Pill tone="powder">{items.length} saved words</Pill>
          <Pill tone="teal">{items.filter((item) => item.mastery >= 3).length} mastered</Pill>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setReviewMode(true)} className="mova-btn mova-btn-primary !py-2 !text-[0.8rem]" disabled={!items.length}>
            Review flashcards
          </button>
        </div>
      </div>

      <form onSubmit={add} className="mova-card grid gap-2 p-4 sm:grid-cols-[1fr_1fr_1.2fr_auto] sm:items-end">
        <label>
          <span className="mova-label">Word in {languageName}</span>
          <input className="mova-input" value={term} onChange={(event) => setTerm(event.target.value)} dir="auto" required placeholder="la estación" />
        </label>
        <label>
          <span className="mova-label">Meaning</span>
          <input className="mova-input" value={translation} onChange={(event) => setTranslation(event.target.value)} required placeholder="the station" />
        </label>
        <label>
          <span className="mova-label">Note (optional)</span>
          <input className="mova-input" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Heard at the train station" />
        </label>
        <button type="submit" className="mova-btn mova-btn-coral" disabled={busy}>
          <Icon name="plus" className="h-4 w-4" /> {busy ? "Saving" : "Add"}
        </button>
      </form>
      {error && <p className="rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-sm text-ink">{error}</p>}

      {items.length > 0 && (
        <label className="block max-w-sm">
          <span className="sr-only">Search vocabulary</span>
          <input className="mova-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your library…" />
        </label>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={items.length ? "No matches" : "Your library is waiting"}
          body={items.length ? "Try another search term." : "Save words from lessons, reading or conversation practice. MOVA schedules the next review for you."}
          icon="cards"
        />
      ) : (
        <div className="mova-card divide-y divide-ink/8">
          {filtered.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink" dir="auto">
                  {item.term} <span className="text-ink-muted">· {item.translation}</span>
                </p>
                {item.example && <p className="mt-0.5 text-xs text-ink-muted" dir="auto">{item.example}</p>}
                {item.note && <p className="mt-0.5 text-[0.7rem] italic text-ink-muted">{item.note}</p>}
              </div>
              <div className="flex items-center gap-2">
                <div className="w-16">
                  <Progress value={(item.mastery / 5) * 100} tone={item.mastery >= 3 ? "teal" : "coral"} />
                </div>
                <span className="text-[0.66rem] text-ink-muted">{item.reviewCount} reviews</span>
                <button type="button" onClick={() => void remove(item.id)} className="rounded-full p-1.5 text-ink-muted transition hover:bg-coral-soft hover:text-coral" aria-label={`Remove ${item.term}`}>
                  <Icon name="close" className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------- pronunciation ---------------------------- */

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

type DrillItem = {
  id: number;
  phrase: string;
  meaning: string;
  phonetic: string | null;
  tip: string;
  level: string;
  focus: string;
  languageCode: string;
  languageName: string;
};

function useVoice(languageCode: string) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const supported = typeof window !== "undefined" && Boolean((window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);

  function speak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setMessage("This browser does not support speech synthesis.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode === "en" ? "en-US" : `${languageCode}-${languageCode.toUpperCase()}`;
    utterance.rate = 0.88;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function listen(onText: (text: string) => void) {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) {
      setMessage("Live speech recognition is unavailable in this browser and no external voice provider is configured. Type your attempt or use self-assessment.");
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = languageCode === "en" ? "en-US" : `${languageCode}-${languageCode.toUpperCase()}`;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => onText(event.results[0]?.[0]?.transcript ?? "");
      recognition.onerror = () => {
        setMessage("Audio capture failed. Check microphone permissions, or type your attempt.");
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      setListening(true);
      setMessage(null);
      recognition.start();
    } catch {
      setMessage("Microphone access failed. Type your attempt instead.");
      setListening(false);
    }
  }

  return { speak, listen, listening, message, supported };
}

export function PronunciationStudio({ drills }: { drills: DrillItem[] }) {
  const [activeId, setActiveId] = useState(drills[0]?.id ?? 0);
  const [transcript, setTranscript] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const active = drills.find((drill) => drill.id === activeId) ?? drills[0];
  const { speak, listen, listening, message } = useVoice(active?.languageCode ?? "en");

  function compare(said: string) {
    if (!active) return;
    const normalize = (value: string) =>
      value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[¿¡.,!?;:"'«»“”]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    const target = normalize(active.phrase).split(" ").filter(Boolean);
    const spoken = new Set(normalize(said).split(" ").filter(Boolean));
    const hits = target.filter((word) => spoken.has(word)).length;
    setScore(target.length ? Math.round((hits / target.length) * 100) : 0);
  }

  if (!active) {
    return <EmptyState title="Drills are being prepared" body="No pronunciation drills are published for this language yet. Try another language in Settings." icon="mic" />;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[15rem_1fr]">
      <div className="mova-card max-h-[26rem] overflow-y-auto p-2">
        {drills.map((drill) => (
          <button
            key={drill.id}
            type="button"
            onClick={() => {
              setActiveId(drill.id);
              setTranscript("");
              setScore(null);
            }}
            className={`mb-1 w-full rounded-lg px-2.5 py-2 text-start text-xs transition ${drill.id === activeId ? "bg-navy text-ivory" : "text-ink-soft hover:bg-ink/5"}`}
          >
            <span className="block truncate font-medium" dir="auto">{drill.phrase}</span>
            <span className={`text-[0.64rem] ${drill.id === activeId ? "text-ivory/70" : "text-ink-muted"}`}>
              {drill.languageName} · {drill.focus} · {drill.level}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="mova-card p-5">
          <div className="flex items-center justify-between gap-2">
            <CharacterBubble code="sofia" size={40} />
            <Pill tone="teal">{active.focus}</Pill>
          </div>
          <p className="mt-4 font-display text-3xl leading-tight text-ink" dir="auto">{active.phrase}</p>
          {active.phonetic && <p className="mt-1 text-sm text-ink-muted">/{active.phonetic}/</p>}
          <p className="mt-1 text-sm text-ink-soft">{active.meaning}</p>
          <div className="mt-3 rounded-xl border border-lavender/20 bg-lavender-soft/30 p-3 text-xs text-ink-soft">
            <strong className="text-ink">Sofia&apos;s tip:</strong> {active.tip}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => speak(active.phrase)} className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]">
              <Icon name="speaker" className="h-4 w-4" /> Model
            </button>
            <button
              type="button"
              onClick={() =>
                listen((text) => {
                  setTranscript(text);
                  compare(text);
                })
              }
              className="mova-btn mova-btn-coral !py-2 !text-[0.82rem]"
            >
              <Icon name="mic" className="h-4 w-4" /> {listening ? "Listening…" : "Record"}
            </button>
          </div>
          {message && <p className="mt-3 rounded-lg border border-coral/25 bg-coral-soft/30 p-2.5 text-xs text-ink">{message}</p>}
          <label className="mt-3 block">
            <span className="mova-label">Your transcript</span>
            <div className="flex gap-2">
              <input className="mova-input" value={transcript} onChange={(event) => setTranscript(event.target.value)} dir="auto" placeholder="Your recording appears here" />
              <button type="button" onClick={() => compare(transcript)} className="mova-btn mova-btn-ghost !py-2">
                Compare
              </button>
            </div>
          </label>
          {score !== null && (
            <div className={`mt-3 rounded-xl border p-3 text-sm ${score >= 70 ? "border-teal/30 bg-teal-soft/50" : "border-coral/30 bg-coral-soft/40"}`}>
              <p className="font-semibold text-ink">Word match: {score}%</p>
              <p className="mt-0.5 text-xs text-ink-soft">
                {score >= 70
                  ? "Clear and recognisable. Record once more at natural speed to lock in the rhythm."
                  : "Repeat after the model slowly, then connect the words. Focus on word stress before speed."}
              </p>
              <p className="mt-1 text-[0.68rem] text-ink-muted">
                Matching compares your browser transcript with the target phrase. It is not a phoneme-level acoustic analysis.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ listening ------------------------------ */

type ListeningItem = {
  id: number;
  audioText: string;
  options: { id: string; text: string }[];
  answer: string;
  explanation: string | null;
  lessonTitle: string;
  languageCode: string;
  languageName: string;
  level: string;
};

export function ListeningStudio({ items }: { items: ListeningItem[] }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const active = items[index];

  function goTo(nextIndex: number) {
    setSelected(null);
    setChecked(false);
    setReveal(false);
    setMessage(null);
    setIndex(nextIndex);
  }

  if (!active) {
    return <EmptyState title="No listening sets yet" body="Listening exercises are generated from your lessons. Choose a programme to unlock them." icon="headphones" />;
  }

  function speak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setMessage("Speech synthesis is not available in this browser.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(active.audioText);
    utterance.lang = active.languageCode === "en" ? "en-US" : `${active.languageCode}-${active.languageCode.toUpperCase()}`;
    utterance.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Pill tone="powder">{active.languageName} · {active.level}</Pill>
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <button type="button" onClick={() => goTo(Math.max(0, index - 1))} className="mova-btn mova-btn-ghost !px-3 !py-1.5 !text-[0.75rem]" disabled={index === 0}>
            Previous
          </button>
          <span>
            {index + 1} / {items.length}
          </span>
          <button type="button" onClick={() => goTo(Math.min(items.length - 1, index + 1))} className="mova-btn mova-btn-ghost !px-3 !py-1.5 !text-[0.75rem]" disabled={index === items.length - 1}>
            Next
          </button>
        </div>
      </div>

      <div className="mova-card p-5">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-lavender-deep">Listening comprehension · {active.lessonTitle}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-powder-deep/40 bg-powder/40 p-3">
          <button type="button" onClick={speak} className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]">
            <Icon name="speaker" className="h-4 w-4" /> Play audio
          </button>
          <button type="button" onClick={() => setReveal(true)} className="mova-btn mova-btn-ghost !py-2 !text-[0.82rem]">
            <Icon name="eye" className="h-4 w-4" /> Transcript
          </button>
          <span className="text-xs text-ink-muted">Browser speech synthesis · natural speed</span>
        </div>
        {reveal && (
          <p className="mt-2 rounded-lg border border-ink/10 bg-white/70 p-3 text-sm text-ink" dir="auto">
            {active.audioText}
          </p>
        )}
        {message && <p className="mt-2 rounded-lg border border-coral/25 bg-coral-soft/30 p-2.5 text-xs text-ink">{message}</p>}

        <p className="mt-4 text-sm font-semibold text-ink">What did you hear?</p>
        <div className="mt-2 grid gap-2">
          {active.options.map((option) => {
            const isRight = checked && option.text === active.answer;
            const isWrong = checked && selected === option.text && option.text !== active.answer;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => !checked && setSelected(option.text)}
                className={`rounded-xl border px-3 py-2.5 text-start text-sm transition ${
                  isRight ? "border-teal bg-teal-soft/60" : isWrong ? "border-coral bg-coral-soft/50" : selected === option.text ? "border-lavender bg-lavender-soft/40" : "border-ink/10 bg-white/70 hover:border-lavender/40"
                }`}
              >
                {option.text}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={speak} className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink">
            <Icon name="headphones" className="h-4 w-4" /> Repetition builds comprehension
          </button>
          {checked ? (
            <button type="button" onClick={() => goTo(Math.min(items.length - 1, index + 1))} className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]">
              Next set <Icon name="arrow" className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" onClick={() => setChecked(true)} className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]" disabled={!selected}>
              Check
            </button>
          )}
        </div>
        {checked && (
          <div className={`mt-3 rounded-xl border p-3 text-sm ${selected === active.answer ? "border-teal/30 bg-teal-soft/40" : "border-coral/30 bg-coral-soft/40"}`}>
            <p className="font-semibold text-ink">{selected === active.answer ? "Correct" : `Correct answer: ${active.answer}`}</p>
            {active.explanation && <p className="mt-1 text-xs text-ink-soft">{active.explanation}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------- grammar ------------------------------- */

type GrammarItem = {
  id: number;
  title: string;
  level: string;
  summary: string;
  explanation: string;
  examples: { target: string; meaning: string }[];
  mistakes: { wrong: string; right: string; note: string }[];
  languageName: string;
};

export function GrammarExplorer({ topics }: { topics: GrammarItem[] }) {
  const levels = useMemo(() => ["all", ...Array.from(new Set(topics.map((topic) => topic.level)))], [topics]);
  const [level, setLevel] = useState("all");
  const [openId, setOpenId] = useState<number | null>(topics[0]?.id ?? null);
  const filtered = level === "all" ? topics : topics.filter((topic) => topic.level === level);

  if (!topics.length) {
    return <EmptyState title="Grammar notes are coming" body="Grammar topics for this language are being authored. In the meantime, ask the AI Tutor for an explanation at your level." icon="scale" action={<Link href="/tutor" className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]">Ask MOVA Coach</Link>} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {levels.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setLevel(option)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${level === option ? "border-navy bg-navy text-ivory" : "border-ink/12 bg-white/70 text-ink-soft hover:border-lavender/40"}`}
          >
            {option === "all" ? "All levels" : option}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {filtered.map((topic) => {
          const open = openId === topic.id;
          return (
            <div key={topic.id} className="mova-card overflow-hidden">
              <button type="button" onClick={() => setOpenId(open ? null : topic.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start" aria-expanded={open}>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{topic.title}</span>
                    <Pill tone="lavender">{topic.level}</Pill>
                    <Pill tone="powder">{topic.languageName}</Pill>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{topic.summary}</p>
                </div>
                <Icon name="arrow" className={`h-4 w-4 shrink-0 text-ink-muted transition ${open ? "rotate-90" : ""}`} />
              </button>
              {open && (
                <div className="border-t border-ink/8 bg-ivory/40 px-4 py-4">
                  <div className="flex items-start gap-3">
                    <CharacterBubble code="nora" size={36} />
                    <p className="text-sm leading-relaxed text-ink-soft">{topic.explanation}</p>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-teal/20 bg-teal-soft/30 p-3">
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-teal">Examples</p>
                      <ul className="mt-1.5 space-y-1.5 text-xs">
                        {topic.examples.map((example) => (
                          <li key={example.target}>
                            <p className="font-semibold text-ink" dir="auto">{example.target}</p>
                            <p className="text-ink-muted">{example.meaning}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-coral/20 bg-coral-soft/25 p-3">
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-coral">Common mistakes</p>
                      <ul className="mt-1.5 space-y-1.5 text-xs">
                        {topic.mistakes.map((mistake) => (
                          <li key={mistake.wrong}>
                            <p className="text-ink-muted line-through" dir="auto">{mistake.wrong}</p>
                            <p className="font-semibold text-ink" dir="auto">{mistake.right}</p>
                            <p className="text-ink-muted">{mistake.note}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <Link href={`/tutor?q=${encodeURIComponent(`Explain ${topic.title} at ${topic.level} level with two more examples`)}`} className="mova-btn mova-btn-soft mt-3 !py-2 !text-[0.8rem]">
                    Ask Nora in the AI Tutor
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------- hooks -------------------------------- */

export function useCountdown(seconds: number, running: boolean) {
  const [left, setLeft] = useState(seconds);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!running) return;
    ref.current = setInterval(() => setLeft((value) => (value <= 1 ? 0 : value - 1)), 1000);
    return () => {
      if (ref.current) clearInterval(ref.current);
    };
  }, [running]);
  return left;
}
