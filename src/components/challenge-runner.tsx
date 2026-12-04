"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, Pill, Progress } from "@/components/ui";

type ChallengeInfo = {
  id: number;
  title: string;
  description: string;
  durationSeconds: number;
  xpReward: number;
  level: string;
  questions: { prompt: string; options: string[]; answerIndex: number; explanation: string }[];
  bestScore: number | null;
};

type ResultState = {
  score: number;
  correctCount: number;
  totalCount: number;
  xpEarned: number;
  graded: { index: number; correct: boolean; answerIndex: number; explanation: string }[];
  unlocked?: { title: string; xpReward: number }[];
};

export function ChallengeRunner({ challenge }: { challenge: ChallengeInfo }) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(challenge.durationSeconds);
  const [result, setResult] = useState<ResultState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!started || result) return;
    if (secondsLeft <= 0) {
      void submit();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, secondsLeft, result]);

  async function submit(finalAnswers = answers) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: challenge.id, answers: finalAnswers }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string } & Partial<ResultState>;
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Could not save your challenge.");
      setResult({
        score: data.score ?? 0,
        correctCount: data.correctCount ?? 0,
        totalCount: data.totalCount ?? challenge.questions.length,
        xpEarned: data.xpEarned ?? 0,
        graded: data.graded ?? [],
        unlocked: data.unlocked,
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save your challenge.");
    } finally {
      setBusy(false);
    }
  }

  function answer(optionIndex: number) {
    const next = [...answers];
    next[index] = optionIndex;
    setAnswers(next);
  }

  if (!started) {
    return (
      <div className="mova-card overflow-hidden">
        <div className="mova-hero px-5 py-6">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="coral">Daily challenge</Pill>
            <Pill tone="powder">{challenge.level}</Pill>
            <Pill tone="teal">+{challenge.xpReward} XP</Pill>
          </div>
          <h2 className="mt-3 font-display text-2xl text-ink">{challenge.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{challenge.description}</p>
        </div>
        <div className="p-5">
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-ivory-deep/60 py-2">
              <dt className="text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">Questions</dt>
              <dd className="font-display text-lg text-ink">{challenge.questions.length}</dd>
            </div>
            <div className="rounded-xl bg-ivory-deep/60 py-2">
              <dt className="text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">Timer</dt>
              <dd className="font-display text-lg text-ink">{Math.round(challenge.durationSeconds / 60)}m</dd>
            </div>
            <div className="rounded-xl bg-ivory-deep/60 py-2">
              <dt className="text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">Best</dt>
              <dd className="font-display text-lg text-ink">{challenge.bestScore !== null ? `${challenge.bestScore}%` : "—"}</dd>
            </div>
          </dl>
          <button type="button" onClick={() => setStarted(true)} className="mova-btn mova-btn-coral mt-4 w-full">
            <Icon name="bolt" className="h-4 w-4" /> Start challenge
          </button>
          <p className="mt-2 text-center text-[0.68rem] text-ink-muted">Scores are saved to your account and count toward achievements.</p>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="mova-card overflow-hidden">
        <div className="mova-hero px-5 py-6 text-center">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-lavender-deep">Challenge complete</p>
          <p className="mt-2 font-display text-4xl text-ink">{result.score}%</p>
          <p className="mt-1 text-sm text-ink-soft">
            {result.correctCount} of {result.totalCount} correct · +{result.xpEarned} XP
          </p>
          {result.unlocked && result.unlocked.length > 0 && (
            <p className="mt-2 text-xs font-semibold text-teal">New achievement: {result.unlocked.map((item) => item.title).join(", ")}</p>
          )}
        </div>
        <div className="space-y-2 p-5">
          {challenge.questions.map((question, questionIndex) => {
            const grade = result.graded.find((entry) => entry.index === questionIndex);
            return (
              <div key={question.prompt} className={`rounded-xl border p-3 ${grade?.correct ? "border-teal/25 bg-teal-soft/30" : "border-coral/25 bg-coral-soft/25"}`}>
                <p className="text-sm font-medium text-ink">{question.prompt}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {grade?.correct ? "Correct" : `Answer: ${question.options[grade?.answerIndex ?? question.answerIndex]}`} — {question.explanation}
                </p>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setStarted(false);
                setResult(null);
                setAnswers([]);
                setIndex(0);
                setSecondsLeft(challenge.durationSeconds);
              }}
              className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]"
            >
              Try again
            </button>
            <Link href="/progress/achievements" className="mova-btn mova-btn-ghost !py-2 !text-[0.82rem]">
              Achievements
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const question = challenge.questions[index];
  if (!question) {
    void submit();
    return null;
  }

  return (
    <div className="mova-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Pill tone="coral">{secondsLeft}s left</Pill>
        <span className="text-xs text-ink-muted">
          {index + 1} / {challenge.questions.length}
        </span>
      </div>
      <div className="mt-2">
        <Progress value={(index / challenge.questions.length) * 100} tone="coral" />
      </div>
      <h2 className="mt-4 font-display text-xl text-ink">{question.prompt}</h2>
      <div className="mt-3 grid gap-2">
        {question.options.map((option, optionIndex) => (
          <button
            key={`${option}-${optionIndex}`}
            type="button"
            onClick={() => answer(optionIndex)}
            className={`rounded-xl border px-3 py-2.5 text-start text-sm transition ${
              answers[index] === optionIndex ? "border-coral bg-coral-soft/50 text-ink" : "border-ink/10 bg-white/70 text-ink hover:border-coral/40"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
      {error && <p className="mt-3 rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-xs text-ink">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => void submit()} className="text-xs font-semibold text-ink-muted hover:text-ink">
          Submit early
        </button>
        {index === challenge.questions.length - 1 ? (
          <button type="button" onClick={() => void submit()} className="mova-btn mova-btn-coral !py-2 !text-[0.82rem]" disabled={busy}>
            {busy ? "Scoring…" : "Finish challenge"}
          </button>
        ) : (
          <button type="button" onClick={() => setIndex(index + 1)} className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]" disabled={answers[index] === undefined}>
            Next <Icon name="arrow" className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
