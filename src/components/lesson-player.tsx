"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ExercisePayload } from "@/db/schema";
import { CharacterBubble, Icon, Pill, Progress } from "@/components/ui";

type PlayerExercise = {
  id: number;
  type: string;
  prompt: string;
  instructions: string | null;
  payload: ExercisePayload;
  points: number;
  explanation: string | null;
};

type GradedResult = {
  exerciseId: number;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
};

type SubmitResponse = {
  ok: boolean;
  error?: string;
  score?: number;
  correctCount?: number;
  totalCount?: number;
  xpEarned?: number;
  streak?: number;
  graded?: GradedResult[];
  unlocked?: { code: string; title: string; xpReward: number }[];
};

const TYPE_LABEL: Record<string, string> = {
  multiple_choice: "Multiple choice",
  word_matching: "Word matching",
  sentence_building: "Sentence building",
  fill_blank: "Fill in the blank",
  listening: "Listening comprehension",
  audio_recognition: "Audio recognition",
  translation: "Translation",
  reading_comprehension: "Reading comprehension",
  grammar: "Grammar",
  vocabulary_flashcard: "Flashcards",
  pronunciation: "Pronunciation",
  speaking: "Speaking",
  dictation: "Dictation",
  timed_challenge: "Timed challenge",
  conversation_simulation: "Conversation",
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[¿¡.,!?;:"'«»“”()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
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

export function LessonPlayer({
  lesson,
  exercises,
  nextLessonId,
  backHref,
  backLabel,
  languageCode,
  languageName,
}: {
  lesson: { id: number; title: string; description: string; xpReward: number; characterCode: string };
  exercises: PlayerExercise[];
  nextLessonId: number | null;
  backHref: string;
  backLabel: string;
  languageCode: string;
  languageName: string;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [activeLeft, setActiveLeft] = useState<string | null>(null);
  const [tokens, setTokens] = useState<string[]>([]);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);
  const [selfAssess, setSelfAssess] = useState<boolean | null>(null);
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [localCorrect, setLocalCorrect] = useState(false);
  const [answers, setAnswers] = useState<{ exerciseId: number; response: unknown }[]>([]);
  const [result, setResult] = useState<SubmitResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startedAt] = useState(() => Date.now());
  const [secondsLeft, setSecondsLeft] = useState(60);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const exercise = exercises[index];
  const payload = exercise?.payload ?? {};
  const isAudioType = ["listening", "audio_recognition", "dictation", "pronunciation"].includes(exercise?.type ?? "");
  const isChoiceType = ["multiple_choice", "listening", "audio_recognition", "timed_challenge", "reading_comprehension", "grammar"].includes(
    exercise?.type ?? "",
  );

  const progress = useMemo(() => Math.round((index / Math.max(1, exercises.length)) * 100), [index, exercises.length]);

  useEffect(() => {
    if (exercise?.type !== "timed_challenge" || checked) return;
    const timer = setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          clearInterval(timer);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, checked]);

  function speak(text: string | undefined) {
    if (!text) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceError("This browser does not expose speech synthesis. Read the transcript instead.");
      return;
    }
    setVoiceError(null);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode === "en" ? "en-US" : `${languageCode}-${languageCode.toUpperCase()}`;
    utterance.rate = 0.92;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function startRecording() {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError(
        "Live speech recognition is unavailable in this browser. No external voice provider is configured for MOVA, so use the self-assessment option or type your answer.",
      );
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = languageCode === "en" ? "en-US" : `${languageCode}-${languageCode.toUpperCase()}`;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const said = event.results[0]?.[0]?.transcript ?? "";
        setTranscript(said);
        setTyped(said);
      };
      recognition.onerror = () => {
        setVoiceError("The browser could not capture audio. Check microphone permissions and try again.");
        setListening(false);
      };
      recognition.onend = () => setListening(false);
      setListening(true);
      setVoiceError(null);
      recognition.start();
    } catch {
      setVoiceError("Microphone access failed. You can still self-assess or type your response.");
      setListening(false);
    }
  }

  function resetExerciseState() {
    setSelected(null);
    setTyped("");
    setMatches({});
    setActiveLeft(null);
    setTokens([]);
    setFlashcardFlipped(false);
    setSelfAssess(null);
    setTranscript("");
    setChecked(false);
    setLocalCorrect(false);
    setError(null);
    setSecondsLeft(60);
    if (timerRef.current) clearInterval(timerRef.current);
  }

  function buildResponse(): unknown {
    switch (exercise.type) {
      case "word_matching":
        return matches;
      case "sentence_building":
        return tokens.join(" ");
      case "vocabulary_flashcard":
        return { knew: selfAssess === true };
      case "pronunciation":
        return { transcript: transcript || typed, selfScore: selfAssess === true };
      default:
        return isChoiceType ? selected ?? "" : typed;
    }
  }

  function computeLocalCorrect(response: unknown): boolean {
    const text = typeof response === "string" ? response : "";
    const answer = payload.answer ?? "";
    const accepted = [answer, ...(payload.accepted ?? [])].filter(Boolean).map(normalize);
    switch (exercise.type) {
      case "word_matching":
        return Boolean(payload.pairs?.length) && (payload.pairs ?? []).every((pair) => normalize(matches[pair.left] ?? "") === normalize(pair.right));
      case "vocabulary_flashcard":
        return selfAssess === true;
      case "pronunciation": {
        const said = normalize(transcript || typed);
        const target = normalize(answer).split(" ").filter(Boolean);
        if (said) {
          const words = new Set(said.split(" "));
          const hits = target.filter((word) => words.has(word)).length;
          return target.length > 0 ? hits / target.length >= 0.6 : false;
        }
        return selfAssess === true;
      }
      case "speaking":
      case "conversation_simulation": {
        const words = normalize(text).split(" ").filter(Boolean);
        return words.length >= (payload.minWords ?? 5);
      }
      default:
        return accepted.includes(normalize(text));
    }
  }

  function hasAnswer(): boolean {
    if (exercise.type === "word_matching") return Object.keys(matches).length === (payload.pairs?.length ?? 0);
    if (exercise.type === "sentence_building") return tokens.length > 0;
    if (exercise.type === "vocabulary_flashcard") return selfAssess !== null;
    if (isChoiceType) return Boolean(selected);
    return typed.trim().length > 0;
  }

  function check() {
    if (!hasAnswer()) {
      setError("Add your answer before checking.");
      return;
    }
    const response = buildResponse();
    const correct = computeLocalCorrect(response);
    setLocalCorrect(correct);
    setChecked(true);
    setAnswers((prev) => [...prev.filter((entry) => entry.exerciseId !== exercise.id), { exerciseId: exercise.id, response }]);
  }

  async function submitAll(finalAnswers: { exerciseId: number; response: unknown }[]) {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/lessons/${lesson.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: finalAnswers, durationSeconds: Math.round((Date.now() - startedAt) / 1000) }),
      });
      const data = (await response.json()) as SubmitResponse;
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Could not save this lesson.");
      setResult(data);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save this lesson.");
    } finally {
      setSubmitting(false);
    }
  }

  async function next() {
    const isLast = index === exercises.length - 1;
    if (!isLast) {
      setIndex(index + 1);
      resetExerciseState();
      if (exercises[index + 1]?.type === "timed_challenge") startTimer();
      return;
    }
    const finalAnswers = answers;
    await submitAll(finalAnswers);
  }

  function startTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
    setSecondsLeft(60);
    timerRef.current = setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
  }

  if (result) {
    const score = result.score ?? 0;
    const circumference = 2 * Math.PI * 42;
    return (
      <div className="space-y-5">
        <div className="mova-card overflow-hidden">
          <div className="mova-hero px-6 py-7 text-center">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-lavender-deep">Lesson complete</p>
            <h1 className="mt-2 font-display text-3xl text-ink">{score >= 80 ? "Beautifully done." : score >= 50 ? "Solid progress." : "Good start — review and repeat."}</h1>
            <div className="mx-auto mt-5 grid h-32 w-32 place-items-center">
              <svg viewBox="0 0 100 100" className="absolute h-32 w-32 -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(20,28,53,0.1)" strokeWidth="8" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#1c8a7e"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - (score / 100) * circumference}
                />
              </svg>
              <div>
                <p className="font-display text-3xl text-ink">{score}%</p>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Accuracy</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Pill tone="teal">+{result.xpEarned} XP</Pill>
              <Pill tone="coral">{result.correctCount}/{result.totalCount} correct</Pill>
              <Pill tone="lavender">{result.streak ?? 0} day streak</Pill>
            </div>
          </div>
          <div className="space-y-4 p-6">
            <CharacterBubble code="maya" size={44} className="float-slow" />
            <p className="text-sm leading-relaxed text-ink-soft">
              {score >= 80
                ? "You recalled most of this lesson without support. Move on while the memory is strong — the next lesson builds directly on this vocabulary."
                : "Repeat the words you missed in the Vocabulary Library, then replay this lesson tomorrow. Spacing beats cramming."}
            </p>
            {result.unlocked && result.unlocked.length > 0 && (
              <div className="rounded-xl border border-teal/25 bg-teal-soft/60 p-3">
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-teal">Achievements unlocked</p>
                <ul className="mt-1 space-y-1 text-sm text-ink">
                  {result.unlocked.map((achievement) => (
                    <li key={achievement.code} className="flex items-center justify-between gap-2">
                      <span>{achievement.title}</span>
                      <span className="text-xs font-semibold text-teal">+{achievement.xpReward} XP</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="mova-card p-5">
          <h2 className="font-display text-xl text-ink">Review the lesson</h2>
          <div className="mt-3 space-y-2">
            {exercises.map((item, i) => {
              const grade = result.graded?.find((entry) => entry.exerciseId === item.id);
              return (
                <details key={item.id} className="rounded-xl border border-ink/8 bg-ivory/60 px-3 py-2">
                  <summary className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold ${grade?.isCorrect ? "bg-teal text-white" : "bg-coral text-white"}`}>
                      {grade?.isCorrect ? "✓" : "!"}
                    </span>
                    <span className="truncate">
                      {i + 1}. {item.prompt}
                    </span>
                  </summary>
                  <div className="mt-2 space-y-1 ps-7 text-xs text-ink-muted">
                    {!grade?.isCorrect && <p className="text-ink">Correct answer: <strong className="text-ink">{grade?.correctAnswer ?? item.payload.answer ?? "See explanation"}</strong></p>}
                    <p>{grade?.explanation || item.explanation}</p>
                  </div>
                </details>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {nextLessonId ? (
            <Link href={`/lessons/${nextLessonId}`} className="mova-btn mova-btn-primary">
              Next lesson <Icon name="arrow" className="h-4 w-4" />
            </Link>
          ) : (
            <Link href={backHref} className="mova-btn mova-btn-primary">
              Back to {backLabel}
            </Link>
          )}
          <Link href="/practice/vocabulary" className="mova-btn mova-btn-ghost">
            Review vocabulary
          </Link>
          <Link href="/home" className="mova-btn mova-btn-ghost">
            Home
          </Link>
        </div>
      </div>
    );
  }

  if (!exercise) {
    return <div className="mova-card p-6 text-sm text-ink-muted">This lesson has no exercises yet. Please check back soon.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted transition hover:text-ink">
          <Icon name="close" className="h-4 w-4" /> Exit
        </Link>
        <div className="flex items-center gap-2">
          <Pill tone="lavender">{languageName}</Pill>
          <Pill tone="teal">+{lesson.xpReward} XP</Pill>
          {exercise.type === "timed_challenge" && <Pill tone="coral">{secondsLeft}s</Pill>}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-[0.7rem] font-semibold text-ink-muted">
          <span>{lesson.title}</span>
          <span>
            {index + 1} / {exercises.length}
          </span>
        </div>
        <Progress value={progress} tone="lavender" />
      </div>

      <div className="mova-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <CharacterBubble code={lesson.characterCode} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-lavender-deep">{TYPE_LABEL[exercise.type] ?? exercise.type}</p>
            <h1 className="mt-1 font-display text-[1.35rem] leading-snug text-ink sm:text-[1.6rem]" dir={payload.hint && /[\u0600-\u06FF]/.test(payload.hint) ? "rtl" : undefined}>
              {exercise.prompt}
            </h1>
            {exercise.instructions && <p className="mt-1.5 text-sm text-ink-muted">{exercise.instructions}</p>}
          </div>
        </div>

        {isAudioType && (payload.audioText || payload.answer) && (
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-powder-deep/40 bg-powder/40 p-3">
            <button type="button" onClick={() => speak(payload.audioText ?? payload.answer)} className="mova-btn mova-btn-primary !px-4 !py-2 !text-[0.8rem]">
              <Icon name="speaker" className="h-4 w-4" /> Play audio
            </button>
            <span className="text-xs text-ink-muted">Browser speech synthesis · {languageName}</span>
          </div>
        )}

        <div className="mt-5">
          {isChoiceType && payload.options && (
            <div className="grid gap-2">
              {payload.options.map((option) => {
                const isChosen = selected === option.text;
                const isRight = checked && normalize(option.text) === normalize(payload.answer ?? "");
                const isWrongChoice = checked && isChosen && !isRight;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => !checked && setSelected(option.text)}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-start text-sm transition ${
                      isRight
                        ? "border-teal bg-teal-soft/70 text-ink"
                        : isWrongChoice
                          ? "border-coral bg-coral-soft/60 text-ink"
                          : isChosen
                            ? "border-lavender bg-lavender-soft/60 text-ink"
                            : "border-ink/10 bg-white/70 text-ink hover:border-lavender/40"
                    }`}
                    aria-pressed={isChosen}
                    dir="auto"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-ink/15 text-[0.68rem] font-bold text-ink-muted">{option.id.replace("opt-", "")}</span>
                    <span>{option.text}</span>
                  </button>
                );
              })}
            </div>
          )}

          {exercise.type === "word_matching" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Target</p>
                {(payload.pairs ?? []).map((pair) => {
                  const paired = matches[pair.left];
                  const isRight = checked && normalize(paired ?? "") === normalize(pair.right);
                  return (
                    <button
                      key={pair.left}
                      type="button"
                      dir="auto"
                      onClick={() => !checked && setActiveLeft(pair.left)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start text-sm transition ${
                        isRight ? "border-teal bg-teal-soft/70" : paired ? "border-lavender bg-lavender-soft/50" : activeLeft === pair.left ? "border-lavender bg-lavender-soft/30" : "border-ink/10 bg-white/70"
                      }`}
                    >
                      <span className="text-ink">{pair.left}</span>
                      <span className="truncate text-xs text-ink-muted">{paired ?? "—"}</span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Meaning</p>
                {(payload.pairs ?? [])
                  .slice()
                  .sort((a, b) => a.right.localeCompare(b.right))
                  .map((pair) => (
                    <button
                      key={pair.right}
                      type="button"
                      disabled={!activeLeft || checked}
                      onClick={() => {
                        if (!activeLeft) return;
                        setMatches((prev) => ({ ...prev, [activeLeft]: pair.right }));
                        setActiveLeft(null);
                      }}
                      className={`w-full rounded-xl border px-3 py-2.5 text-start text-sm transition ${
                        Object.entries(matches).some(([, value]) => value === pair.right)
                          ? "border-teal/40 bg-teal-soft/40 text-ink"
                          : "border-ink/10 bg-white/70 text-ink hover:border-lavender/40 disabled:opacity-60"
                      }`}
                    >
                      {pair.right}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {exercise.type === "sentence_building" && (
            <div className="space-y-4">
              <div className="min-h-16 rounded-xl border border-dashed border-ink/20 bg-white/60 p-3">
                <div className="flex flex-wrap gap-2">
                  {tokens.length === 0 && <span className="text-sm text-ink-muted">Tap the words below in order…</span>}
                  {tokens.map((token, tokenIndex) => (
                    <button
                      key={`${token}-${tokenIndex}`}
                      type="button"
                      dir="auto"
                      onClick={() => !checked && setTokens(tokens.filter((_, i) => i !== tokenIndex))}
                      className="rounded-lg border border-lavender/30 bg-lavender-soft/70 px-2.5 py-1.5 text-sm text-ink"
                    >
                      {token}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(payload.tokens ?? []).map((token, tokenIndex) => {
                  const usedCount = tokens.filter((value) => value === token).length;
                  const bankCount = (payload.tokens ?? []).filter((value) => value === token).length;
                  const used = usedCount >= bankCount;
                  return (
                    <button
                      key={`${token}-bank-${tokenIndex}`}
                      type="button"
                      dir="auto"
                      disabled={used || checked}
                      onClick={() => setTokens([...tokens, token])}
                      className={`rounded-lg border px-2.5 py-1.5 text-sm transition ${used ? "border-ink/5 bg-ink/5 text-ink-muted" : "border-ink/15 bg-white text-ink hover:border-lavender/50"}`}
                    >
                      {token}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {exercise.type === "vocabulary_flashcard" && payload.flashcard && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setFlashcardFlipped(!flashcardFlipped)}
                className="min-h-40 w-full rounded-2xl border border-lavender/25 bg-gradient-to-br from-lavender-soft/70 to-powder/50 p-6 text-center transition hover:border-lavender/50"
              >
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-lavender-deep">{flashcardFlipped ? "Meaning" : "Target word"}</p>
                <p className="mt-4 font-display text-3xl text-ink" dir="auto">
                  {flashcardFlipped ? payload.flashcard.back : payload.flashcard.front}
                </p>
                {flashcardFlipped && payload.flashcard.example && <p className="mt-3 text-sm text-ink-muted" dir="auto">{payload.flashcard.example}</p>}
                <p className="mt-4 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">{flashcardFlipped ? "Tap to flip back" : "Tap to reveal"}</p>
              </button>
              <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => setSelfAssess(true)} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${selfAssess === true ? "border-teal bg-teal-soft" : "border-ink/12 bg-white/70 text-ink"}`}>
                  I knew it
                </button>
                <button type="button" onClick={() => setSelfAssess(false)} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${selfAssess === false ? "border-coral bg-coral-soft" : "border-ink/12 bg-white/70 text-ink"}`}>
                  Still learning
                </button>
              </div>
            </div>
          )}

          {exercise.type === "pronunciation" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-teal/20 bg-teal-soft/40 p-4 text-center">
                <p className="font-display text-2xl text-ink" dir="auto">{payload.audioText ?? payload.answer}</p>
                {payload.translation && <p className="mt-1 text-sm text-ink-muted">{payload.translation}</p>}
                {payload.hint && <p className="mt-2 text-xs text-teal">{payload.hint}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => speak(payload.audioText ?? payload.answer)} className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]">
                  <Icon name="speaker" className="h-4 w-4" /> Hear the model
                </button>
                <button type="button" onClick={startRecording} className="mova-btn mova-btn-coral !py-2 !text-[0.82rem]">
                  <Icon name="mic" className="h-4 w-4" /> {listening ? "Listening…" : "Record"}
                </button>
              </div>
              {voiceError && <p className="rounded-lg border border-coral/25 bg-coral-soft/40 p-2.5 text-xs text-ink">{voiceError}</p>}
              <label className="block">
                <span className="mova-label">Transcript or your attempt</span>
                <input className="mova-input" value={typed} onChange={(event) => setTyped(event.target.value)} dir="auto" placeholder="Your speech appears here, or type what you said" />
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => setSelfAssess(true)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${selfAssess === true ? "border-teal bg-teal-soft" : "border-ink/12 bg-white/70 text-ink"}`}>
                  I matched it clearly
                </button>
                <button type="button" onClick={() => setSelfAssess(false)} className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${selfAssess === false ? "border-coral bg-coral-soft" : "border-ink/12 bg-white/70 text-ink"}`}>
                  Needs another try
                </button>
              </div>
            </div>
          )}

          {["fill_blank", "translation", "dictation", "speaking", "conversation_simulation"].includes(exercise.type) && (
            <div className="space-y-3">
              {payload.hint && <p className="rounded-lg border border-lavender/20 bg-lavender-soft/40 p-3 text-sm text-ink" dir="auto">{payload.hint}</p>}
              {payload.passage && <p className="rounded-lg border border-ink/10 bg-white/70 p-3 text-sm leading-relaxed text-ink" dir="auto">{payload.passage}</p>}
              <label className="block">
                <span className="mova-label">Your answer</span>
                <textarea
                  className="mova-input min-h-24"
                  value={typed}
                  dir="auto"
                  onChange={(event) => setTyped(event.target.value)}
                  placeholder={exercise.type === "speaking" ? `Write ${payload.minWords ?? 6}+ words in the target language` : "Type your answer…"}
                />
              </label>
              {exercise.type === "speaking" && (
                <button type="button" onClick={startRecording} className="mova-btn mova-btn-ghost !py-2 !text-[0.82rem]">
                  <Icon name="mic" className="h-4 w-4" /> {listening ? "Listening…" : "Dictate with your voice"}
                </button>
              )}
              {exercise.type === "conversation_simulation" && (
                <Link href="/conversation" className="mova-btn mova-btn-soft !py-2 !text-[0.82rem]">
                  Open conversation practice <Icon name="arrow" className="h-4 w-4" />
                </Link>
              )}
              {voiceError && <p className="text-xs text-coral">{voiceError}</p>}
            </div>
          )}
        </div>

        {checked && (
          <div className={`mt-5 rounded-xl border p-4 ${localCorrect ? "border-teal/30 bg-teal-soft/50" : "border-coral/30 bg-coral-soft/40"}`}>
            <p className="flex items-center gap-2 text-sm font-bold text-ink">
              <Icon name={localCorrect ? "check" : "help"} className="h-4 w-4" />
              {localCorrect ? "Correct" : "Not quite yet"}
            </p>
            {!localCorrect && payload.answer && (
              <p className="mt-1.5 text-sm text-ink">
                Answer: <strong dir="auto">{payload.answer}</strong>
              </p>
            )}
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{exercise.explanation}</p>
          </div>
        )}

        {error && <p className="mt-3 rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-sm text-ink">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => speak(payload.audioText ?? payload.answer ?? exercise.prompt)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink">
            <Icon name="speaker" className="h-4 w-4" /> Hear it
          </button>
          {!checked ? (
            <button type="button" onClick={check} className="mova-btn mova-btn-primary" disabled={submitting}>
              Check answer
            </button>
          ) : (
            <button type="button" onClick={next} className="mova-btn mova-btn-primary" disabled={submitting}>
              {submitting ? "Saving…" : index === exercises.length - 1 ? "Finish lesson" : "Continue"} <Icon name="arrow" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <p className="text-center text-[0.7rem] text-ink-muted">Progress, answers and XP are saved to your MOVA account when you finish.</p>
    </div>
  );
}
