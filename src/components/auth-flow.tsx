"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CharacterBubble, Icon, Pill, Progress } from "@/components/ui";

export function AuthForm({ mode, token }: { mode: "login" | "register" | "forgot" | "reset"; token?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetPath, setResetPath] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    setResetPath(null);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, token }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; redirect?: string; message?: string; resetPath?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Something went wrong.");
      if (data.resetPath) {
        setResetPath(data.resetPath);
        setNotice(data.message ?? "Reset link created.");
        return;
      }
      if (data.message) setNotice(data.message);
      if (data.redirect) {
        router.push(data.redirect);
        router.refresh();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "login" ? "Welcome back" : mode === "register" ? "Create your MOVA account" : mode === "forgot" ? "Reset your password" : "Choose a new password";

  return (
    <div className="w-full max-w-md">
      <div className="mova-card p-6 sm:p-7">
        <div className="flex items-center gap-2.5">
          <CharacterBubble code={mode === "register" ? "maya" : "adam"} size={38} />
          <div>
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-lavender-deep">MOVA account</p>
            <h1 className="font-display text-xl text-ink">{title}</h1>
          </div>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3">
          {mode === "register" && (
            <label className="block">
              <span className="mova-label">Your name</span>
              <input className="mova-input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required minLength={2} placeholder="Amina Haddad" />
            </label>
          )}
          {mode !== "reset" && (
            <label className="block">
              <span className="mova-label">Email</span>
              <input className="mova-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com" />
            </label>
          )}
          {mode !== "forgot" && (
            <label className="block">
              <span className="mova-label">Password</span>
              <div className="relative">
                <input
                  className="mova-input pe-10"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 end-2 my-auto grid h-7 w-7 place-items-center rounded-full text-ink-muted" aria-label={showPassword ? "Hide password" : "Show password"}>
                  <Icon name="eye" className="h-4 w-4" />
                </button>
              </div>
            </label>
          )}

          {error && <p className="rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-sm text-ink">{error}</p>}
          {notice && (
            <div className="rounded-lg border border-teal/30 bg-teal-soft/40 px-3 py-2 text-sm text-ink">
              <p>{notice}</p>
              {resetPath && (
                <Link href={resetPath} className="mova-link mt-1 inline-block text-xs">
                  Open your secure reset link
                </Link>
              )}
            </div>
          )}

          <button type="submit" className="mova-btn mova-btn-primary w-full" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "register" ? "Create free account" : mode === "forgot" ? "Create reset link" : "Save new password"}
          </button>
        </form>

        {mode === "login" && (
          <form action="/api/auth/demo" method="post" className="mt-2">
            <button type="submit" className="mova-btn mova-btn-ghost w-full !text-[0.85rem]">
              Explore the demo account
            </button>
          </form>
        )}

        <div className="mt-4 space-y-1.5 text-center text-xs text-ink-muted">
          {mode === "login" && (
            <>
              <p>
                New to MOVA?{" "}
                <Link href="/register" className="mova-link">
                  Create an account
                </Link>
              </p>
              <p>
                <Link href="/forgot-password" className="mova-link">
                  Forgot your password?
                </Link>
              </p>
            </>
          )}
          {mode !== "login" && (
            <p>
              <Link href="/login" className="mova-link">
                Back to sign in
              </Link>
            </p>
          )}
          <p className="pt-1 text-[0.68rem]">Everything on MOVA is free. No payment details are ever requested.</p>
        </div>
      </div>
      {mode === "login" && (
        <div className="mt-3 rounded-xl border border-lavender/20 bg-lavender-soft/30 p-3 text-[0.72rem] leading-relaxed text-ink-soft">
          <strong className="text-ink">Demo credentials</strong> · demo@mova.app / MovaDemo123! · Admin: admin@mova.app / MovaAdmin123!
        </div>
      )}
    </div>
  );
}

type LanguageOption = { id: number; code: string; name: string; nativeName: string; dir: string };

const GOALS = [
  { code: "travel", label: "Travel confidently" },
  { code: "conversation", label: "Everyday conversation" },
  { code: "career", label: "Career & business" },
  { code: "study", label: "Study & exams" },
  { code: "culture", label: "Culture & media" },
  { code: "confidence", label: "Speak without freezing" },
];

const LEVELS = [
  { code: "A1", label: "A1 · Complete beginner", note: "I am starting from zero." },
  { code: "A2", label: "A2 · Basic phrases", note: "I can handle simple exchanges." },
  { code: "B1", label: "B1 · Intermediate", note: "I can hold a conversation with effort." },
  { code: "B2", label: "B2 · Upper intermediate", note: "I speak with some fluency." },
  { code: "C1", label: "C1 · Advanced", note: "I want precision and range." },
  { code: "C2", label: "C2 · Mastery", note: "I want to refine nuance." },
];

export function OnboardingWizard({ languages, locale }: { languages: LanguageOption[]; locale: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [nativeId, setNativeId] = useState<number | null>(null);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [proficiency, setProficiency] = useState("A1");
  const [goals, setGoals] = useState<string[]>(["conversation"]);
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [weeklyGoalDays, setWeeklyGoalDays] = useState(5);
  const [uiLocale, setUiLocale] = useState(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps = ["Welcome", "Native language", "Target language", "Level", "Goals", "Rhythm"];
  const progress = Math.round((step / (steps.length - 1)) * 100);

  function toggleGoal(code: string) {
    setGoals((prev) => (prev.includes(code) ? prev.filter((goal) => goal !== code) : [...prev, code].slice(0, 4)));
  }

  async function finish(skipPlacement = false) {
    if (!targetId) {
      setError("Choose the language you want to learn.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nativeLanguageId: nativeId ?? targetId,
          targetLanguageId: targetId,
          proficiency,
          goals,
          dailyMinutes,
          weeklyGoalDays,
          uiLocale,
          name: name || undefined,
        }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; redirect?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Could not save your setup.");
      router.push(skipPlacement ? "/home" : "/placement");
      router.refresh();
    } catch (finishError) {
      setError(finishError instanceof Error ? finishError.message : "Could not save your setup.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-3xl">
      <div className="mova-card overflow-hidden">
        <div className="border-b border-ink/8 bg-ivory/60 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CharacterBubble code="maya" size={36} />
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-lavender-deep">Set up your learning</p>
                <p className="text-sm font-semibold text-ink">{steps[step]}</p>
              </div>
            </div>
            <Pill tone="lavender">
              Step {step + 1} of {steps.length}
            </Pill>
          </div>
          <div className="mt-3">
            <Progress value={progress} tone="lavender" />
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {step === 0 && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl text-ink sm:text-3xl">Let&apos;s make this yours.</h1>
              <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
                MOVA adapts every lesson, explanation and challenge to your level, your goals and the time you actually have. Six short steps and your learning path is ready.
              </p>
              <label className="block max-w-sm">
                <span className="mova-label">What should we call you?</span>
                <input className="mova-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your first name" />
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { title: "Cinematic guides", body: "Five original characters, each with a teaching specialism." },
                  { title: "Real progression", body: "CEFR-aligned units, revision and final assessments." },
                  { title: "Always free", body: "All languages and tools included. No paywalls." },
                ].map((item) => (
                  <div key={item.title} className="rounded-xl border border-ink/8 bg-ivory/50 p-3">
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="mt-1 text-xs text-ink-muted">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <LanguageGrid
              title="Which language do you think in?"
              subtitle="We keep instructions, feedback and translations in your native language."
              languages={languages}
              selectedId={nativeId}
              onSelect={setNativeId}
            />
          )}

          {step === 2 && (
            <LanguageGrid
              title="Which language do you want to live in?"
              subtitle="All ten languages are fully free. You can add more later."
              languages={languages}
              selectedId={targetId}
              onSelect={setTargetId}
            />
          )}

          {step === 3 && (
            <div>
              <h2 className="font-display text-xl text-ink">Where are you now?</h2>
              <p className="mt-1 text-sm text-ink-muted">Take the placement test later if you are unsure — we will adapt the level.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {LEVELS.map((level) => (
                  <button
                    key={level.code}
                    type="button"
                    onClick={() => setProficiency(level.code)}
                    className={`rounded-xl border p-3 text-start transition ${proficiency === level.code ? "border-lavender bg-lavender-soft/50" : "border-ink/10 bg-white/60 hover:border-lavender/40"}`}
                  >
                    <p className="text-sm font-semibold text-ink">{level.label}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{level.note}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="font-display text-xl text-ink">What should MOVA optimise for?</h2>
              <p className="mt-1 text-sm text-ink-muted">Choose up to four. Your tutor and recommendations adapt.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {GOALS.map((goal) => (
                  <button
                    key={goal.code}
                    type="button"
                    onClick={() => toggleGoal(goal.code)}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-sm transition ${goals.includes(goal.code) ? "border-teal bg-teal-soft/50 text-ink" : "border-ink/10 bg-white/60 text-ink-soft hover:border-teal/40"}`}
                  >
                    {goal.label}
                    {goals.includes(goal.code) && <Icon name="check" className="h-4 w-4 text-teal" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl text-ink">How much time do you really have?</h2>
                <p className="mt-1 text-sm text-ink-muted">Consistency beats intensity. Maya plans around this.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[10, 15, 20, 30, 45].map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => setDailyMinutes(minutes)}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${dailyMinutes === minutes ? "border-navy bg-navy text-ivory" : "border-ink/12 bg-white/70 text-ink-soft"}`}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mova-label">Days per week</span>
                <div className="flex flex-wrap gap-1.5">
                  {[3, 4, 5, 6, 7].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setWeeklyGoalDays(days)}
                      className={`grid h-9 w-9 place-items-center rounded-full border text-sm font-semibold ${weeklyGoalDays === days ? "border-teal bg-teal text-white" : "border-ink/12 bg-white/70 text-ink-soft"}`}
                    >
                      {days}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block max-w-xs">
                <span className="mova-label">Interface language</span>
                <select className="mova-input" value={uiLocale} onChange={(event) => setUiLocale(event.target.value)}>
                  <option value="en">English</option>
                  <option value="ar">العربية (RTL)</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                </select>
              </label>
              <div className="rounded-xl border border-lavender/20 bg-lavender-soft/25 p-3 text-xs text-ink-soft">
                <strong className="text-ink">Ready:</strong> {languages.find((language) => language.id === targetId)?.name ?? "Choose a language"} · {proficiency} ·{" "}
                {dailyMinutes} min/day · {goals.length} goal{goals.length === 1 ? "" : "s"}
              </div>
            </div>
          )}

          {error && <p className="mt-3 rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-sm text-ink">{error}</p>}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setStep(Math.max(0, step - 1))} className="mova-btn mova-btn-ghost !py-2 !text-[0.85rem]" disabled={step === 0}>
              Back
            </button>
            <div className="flex flex-wrap gap-2">
              {step === 5 && (
                <button type="button" onClick={() => void finish(true)} className="mova-btn mova-btn-ghost !py-2 !text-[0.85rem]" disabled={busy}>
                  Skip placement
                </button>
              )}
              {step < 5 ? (
                <button type="button" onClick={() => setStep(step + 1)} className="mova-btn mova-btn-primary !py-2 !text-[0.85rem]">
                  Continue <Icon name="arrow" className="h-4 w-4" />
                </button>
              ) : (
                <button type="button" onClick={() => void finish(false)} className="mova-btn mova-btn-coral !py-2 !text-[0.85rem]" disabled={busy}>
                  {busy ? "Building your path…" : "Take placement test"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LanguageGrid({
  title,
  subtitle,
  languages,
  selectedId,
  onSelect,
}: {
  title: string;
  subtitle: string;
  languages: LanguageOption[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <div>
      <h2 className="font-display text-xl text-ink">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {languages.map((language) => (
          <button
            key={language.id}
            type="button"
            onClick={() => onSelect(language.id)}
            dir={language.dir}
            className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-start transition ${selectedId === language.id ? "border-lavender bg-lavender-soft/50" : "border-ink/10 bg-white/60 hover:border-lavender/40"}`}
          >
            <span>
              <span className="block text-sm font-semibold text-ink">{language.nativeName}</span>
              <span className="text-xs text-ink-muted">{language.name}</span>
            </span>
            {selectedId === language.id && <Icon name="check" className="h-4 w-4 shrink-0 text-lavender-deep" />}
          </button>
        ))}
      </div>
    </div>
  );
}

type PlacementItem = {
  id: number;
  prompt: string;
  instructions: string | null;
  payload: { options?: { id: string; text: string }[]; answer?: string };
  level: string;
};

export function PlacementTest({ items, languageName }: { items: PlacementItem[]; languageName: string }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ exerciseId: number; response: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{ level: string; correct: number; total: number } | null>(null);

  if (!items.length) {
    return (
      <div className="mova-card p-6 text-center">
        <p className="text-sm text-ink-soft">Placement questions for {languageName} are not available yet.</p>
        <Link href="/home" className="mova-btn mova-btn-primary mt-3">
          Go to my dashboard
        </Link>
      </div>
    );
  }

  if (outcome) {
    return (
      <div className="mova-card overflow-hidden">
        <div className="mova-hero px-6 py-8 text-center">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-lavender-deep">Placement complete</p>
          <p className="mt-2 font-display text-4xl text-ink">{outcome.level}</p>
          <p className="mt-1 text-sm text-ink-soft">
            {outcome.correct} of {outcome.total} correct at first attempt
          </p>
        </div>
        <div className="space-y-3 p-6">
          <p className="text-sm text-ink-soft">
            Your level has been saved. MOVA recommends {outcome.level} content and the AI tutor will adapt explanations to it. You can change your level any time in Settings.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/programs" className="mova-btn mova-btn-primary">
              See recommended programmes
            </Link>
            <Link href="/home" className="mova-btn mova-btn-ghost">
              Go to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const item = items[index];

  async function submitAll(finalAnswers = answers) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "placement", answers: finalAnswers }),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; level?: string; correct?: number; total?: number };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Could not save your placement.");
      setOutcome({ level: data.level ?? "A1", correct: data.correct ?? 0, total: data.total ?? items.length });
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save your placement.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CharacterBubble code="nora" size={34} />
          <div>
            <p className="text-sm font-semibold text-ink">{languageName} placement</p>
            <p className="text-[0.7rem] text-ink-muted">No timer. Guessing is fine — the result only tunes your path.</p>
          </div>
        </div>
        <Pill tone="lavender">
          {index + 1} / {items.length}
        </Pill>
      </div>
      <Progress value={(index / items.length) * 100} tone="teal" />
      <div className="mova-card p-5">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-lavender-deep">Question {index + 1} · {item.level}</p>
        <h2 className="mt-1.5 font-display text-xl leading-snug text-ink">{item.prompt}</h2>
        {item.instructions && <p className="mt-1 text-sm text-ink-muted">{item.instructions}</p>}
        <div className="mt-4 grid gap-2">
          {(item.payload.options ?? []).map((option) => {
            const selected = answers.find((answer) => answer.exerciseId === item.id)?.response === option.text;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setAnswers((prev) => [...prev.filter((answer) => answer.exerciseId !== item.id), { exerciseId: item.id, response: option.text }]);
                }}
                className={`rounded-xl border px-3 py-2.5 text-start text-sm transition ${selected ? "border-lavender bg-lavender-soft/50 text-ink" : "border-ink/10 bg-white/70 text-ink hover:border-lavender/40"}`}
              >
                {option.text}
              </button>
            );
          })}
        </div>
        {error && <p className="mt-3 rounded-lg border border-coral/30 bg-coral-soft/40 px-3 py-2 text-sm text-ink">{error}</p>}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} className="mova-btn mova-btn-ghost !py-2 !text-[0.82rem]" disabled={index === 0}>
            Back
          </button>
          {index === items.length - 1 ? (
            <button type="button" onClick={() => void submitAll()} className="mova-btn mova-btn-coral !py-2 !text-[0.82rem]" disabled={busy}>
              {busy ? "Scoring…" : "Finish placement"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIndex(index + 1)}
              className="mova-btn mova-btn-primary !py-2 !text-[0.82rem]"
              disabled={!answers.find((answer) => answer.exerciseId === item.id)}
            >
              Next <Icon name="arrow" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function MarkAllReadButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="mova-btn mova-btn-ghost !py-2 !text-[0.8rem]"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "read-all" }) });
        setBusy(false);
        router.refresh();
      }}
    >
      Mark all as read
    </button>
  );
}
