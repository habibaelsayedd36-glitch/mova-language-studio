import Image from "next/image";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { exercises, lessons, programs } from "@/db/schema";
import { characters } from "@/content/characters";
import { languageMeta } from "@/content/lexicon";
import { getAiStatus } from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import { Button, Icon, Logo, Pill } from "@/components/ui";

export const dynamic = "force-dynamic";

async function getCounts() {
  try {
    const [programRow] = await db.select({ count: sql<number>`count(*)::int` }).from(programs).where(sql`is_published = true`);
    const [lessonRow] = await db.select({ count: sql<number>`count(*)::int` }).from(lessons);
    const [exerciseRow] = await db.select({ count: sql<number>`count(*)::int` }).from(exercises);
    return { programs: programRow?.count ?? 0, lessons: lessonRow?.count ?? 0, exercises: exerciseRow?.count ?? 0 };
  } catch {
    return { programs: 0, lessons: 0, exercises: 0 };
  }
}

export default async function LandingPage() {
  const [user, counts] = await Promise.all([getCurrentUser(), getCounts()]);
  const status = getAiStatus();
  const heroCharacters = characters.slice(0, 4);

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-40 border-b border-ink/8 bg-ivory/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="MOVA home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 text-[0.82rem] font-medium text-ink-soft md:flex" aria-label="Marketing">
            <a href="#characters" className="transition hover:text-ink">Characters</a>
            <a href="#programs" className="transition hover:text-ink">Programmes</a>
            <a href="#method" className="transition hover:text-ink">Method</a>
            <a href="#languages" className="transition hover:text-ink">Languages</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Button href="/home" size="sm">Open dashboard</Button>
            ) : (
              <>
                <Link href="/login" className="hidden rounded-full px-3 py-2 text-[0.82rem] font-semibold text-ink transition hover:bg-ink/5 sm:inline-flex">
                  Sign in
                </Link>
                <Button href="/register" size="sm" variant="coral">Start free</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mova-hero relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-20">
          <div className="fade-up">
            <Pill tone="lavender">Learn Languages. Live More.</Pill>
            <h1 className="mt-4 font-display text-[2.7rem] leading-[1.02] text-ink sm:text-[3.6rem]">
              The language you
              <span className="relative mx-2 inline-block">
                <span className="relative z-10">actually</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 rounded-full bg-coral-soft" aria-hidden="true" />
              </span>
              speak.
            </h1>
            <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-ink-soft">
              MOVA pairs a complete CEFR curriculum with five cinematic guides, an AI tutor and real conversation
              practice. Ten languages. Every level. Completely free.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Button href="/register" variant="coral" size="lg">
                Create your free account <Icon name="arrow" className="h-4 w-4" />
              </Button>
              <form action="/api/auth/demo" method="post">
                <button type="submit" className="mova-btn mova-btn-ghost !py-3.5">Explore the demo account</button>
              </form>
            </div>
            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3">
              {[
                { label: "Programmes", value: counts.programs || 38 },
                { label: "Lessons", value: counts.lessons || 206 },
                { label: "Exercises", value: counts.exercises || 1100 },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-ink/8 bg-white/60 px-3 py-2">
                  <dt className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-ink-muted">{stat.label}</dt>
                  <dd className="font-display text-xl text-ink">{stat.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[0.72rem] font-medium text-ink-muted">10 languages · A1–C2 · no card, no trial, no paywall</p>
          </div>

          <div className="fade-up relative">
            <div className="relative overflow-hidden rounded-[1.8rem] border border-ink/10 shadow-[0_30px_80px_-50px_rgba(20,28,53,0.65)]">
              <Image src="/illustrations/mova-hero.svg" alt="The MOVA learning salon at golden hour" width={900} height={700} className="h-full w-full object-cover" priority />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/50 bg-ivory/90 p-3 backdrop-blur">
                <div className="flex items-center gap-2.5">
                  <div className="flex -space-x-2 rtl:space-x-reverse">
                    {heroCharacters.map((character) => (
                      <span key={character.code} className="relative h-8 w-8 overflow-hidden rounded-full ring-2 ring-ivory">
                        <Image src={character.image} alt={character.name} width={64} height={64} className="h-full w-full object-cover object-top" />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[0.78rem] font-semibold text-ink">Maya has your next lesson ready</p>
                    <p className="text-[0.68rem] text-ink-muted">Spanish Complete · Unit 2 · 8 minutes</p>
                  </div>
                  <span className="ms-auto hidden rounded-full bg-teal-soft px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-teal sm:block">+30 XP</span>
                </div>
              </div>
            </div>
            <div className="float-slow absolute -start-4 top-8 hidden rounded-2xl border border-ink/8 bg-white/90 px-3 py-2 shadow-lg backdrop-blur sm:block">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-ink-muted">Streak</p>
              <p className="flex items-center gap-1 font-display text-lg text-ink">
                <Icon name="flame" className="h-4 w-4 text-coral" /> 6 days
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="characters" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-lavender-deep">The MOVA ensemble</p>
            <h2 className="mt-2 font-display text-[2rem] leading-tight text-ink sm:text-[2.4rem]">Five guides. One learning story.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Original characters created for MOVA with cinematic 3D art direction: distinct silhouettes, materials and
              a teaching specialism each. They appear consistently across lessons, challenges and feedback.
            </p>
          </div>
          <Link href={user ? "/characters" : "/register"} className="mova-btn mova-btn-ghost !py-2 !text-[0.82rem]">
            Enter Character Studio <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {characters.map((character) => (
            <article key={character.code} className="mova-card group overflow-hidden">
              <div className="relative h-56 overflow-hidden bg-ivory-deep">
                <Image
                  src={character.image}
                  alt={`${character.name}, MOVA ${character.role}`}
                  width={420}
                  height={520}
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                  sizes="(max-width: 768px) 50vw, 20vw"
                />
                <span className="absolute bottom-2 start-2 rounded-full bg-ivory/90 px-2 py-1 text-[0.58rem] font-bold uppercase tracking-[0.12em] text-ink backdrop-blur">
                  {character.role}
                </span>
              </div>
              <div className="p-3.5">
                <h3 className="font-display text-lg text-ink">{character.name}</h3>
                <p className="mt-1 text-[0.76rem] leading-relaxed text-ink-muted">{character.oneLiner}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {character.traits.slice(0, 2).map((trait) => (
                    <span key={trait} className="rounded-full bg-ivory-deep/70 px-2 py-0.5 text-[0.6rem] font-semibold text-ink-soft">{trait}</span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="method" className="border-y border-ink/8 bg-white/45">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-teal">The method</p>
          <h2 className="mt-2 max-w-2xl font-display text-[2rem] leading-tight text-ink sm:text-[2.4rem]">
            Designed for the moment you have to speak, not the test.
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              { icon: "cap", title: "A complete CEFR path", body: "Programmes from A1 to C2 with units, revision, assessments and a completion certificate. Search, filter and track progress across 38 programmes." },
              { icon: "grid", title: "16 exercise types", body: "Matching, dictation, listening, sentence building, timed challenges and pronunciation. Every answer is saved and explained." },
              { icon: "spark", title: "Tutor that remembers", body: "Conversation history, level-adapted grammar coaching, correction feedback and study plans — plus eight roleplay scenarios." },
              { icon: "headphones", title: "Speaking from day one", body: "Model audio through your browser, pronunciation transcript comparison and honest capability messaging when a provider is missing." },
              { icon: "trophy", title: "Momentum without noise", body: "XP, streaks, weekly goals, badges and leaderboards designed for adults: motivating, never childish." },
              { icon: "globe", title: "Right-to-left by design", body: "Arabic RTL, language-specific typography, localised numerals and dates, and a UI that respects text direction everywhere." },
            ].map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-ink/8 bg-ivory/70 p-4">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-lavender-soft text-lavender-deep">
                  <Icon name={feature.icon} className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3 font-display text-lg text-ink">{feature.title}</h3>
                <p className="mt-1 text-[0.82rem] leading-relaxed text-ink-muted">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="programs" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          <div>
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-coral">Programmes</p>
            <h2 className="mt-2 font-display text-[2rem] leading-tight text-ink sm:text-[2.4rem]">General fluency, plus English for real life.</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Every language includes a complete foundations course, grammar mastery, vocabulary and speaking
              programmes. English adds dedicated tracks for travel, business, interviews, academic study and exams.
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {[
                "Spanish Complete: Foundations",
                "English for Travel",
                "Business English",
                "German Grammar Mastery",
                "Japanese Speaking Skills",
                "Arabic Vocabulary Builder",
              ].map((title) => (
                <div key={title} className="flex items-center gap-2 rounded-xl border border-ink/8 bg-white/70 px-3 py-2 text-sm text-ink">
                  <Icon name="book" className="h-4 w-4 text-lavender-deep" /> {title}
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button href="/register">Browse all programmes</Button>
              <Link href="/login" className="mova-btn mova-btn-ghost !py-3.5">I already have an account</Link>
            </div>
          </div>
          <div className="mova-card p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-muted">Live platform status</p>
              <Pill tone={status.configured ? "teal" : "powder"}>{status.configured ? "AI connected" : "AI awaiting key"}</Pill>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{status.note}</p>
            <div className="mova-rule my-3" />
            <div className="space-y-2">
              {[
                { title: "AI Tutor", body: status.configured ? "Hosted model with learner context." : "Built-in coaching engine, honest labelling, full history saved." },
                { title: "Voice capture", body: "Browser speech recognition where supported, with explicit fallbacks." },
                { title: "Progress storage", body: "PostgreSQL-backed lessons, answers, XP, streaks and vocabulary." },
              ].map((row) => (
                <div key={row.title} className="rounded-xl border border-ink/8 bg-ivory/60 px-3 py-2">
                  <p className="text-sm font-semibold text-ink">{row.title}</p>
                  <p className="text-xs text-ink-muted">{row.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="languages" className="border-y border-ink/8 bg-white/45">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-lavender-deep">Ten languages</p>
          <h2 className="mt-2 font-display text-[2rem] leading-tight text-ink sm:text-[2.4rem]">Native scripts, correct direction.</h2>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {languageMeta.map((language) => (
              <div key={language.code} className="rounded-xl border border-ink/8 bg-ivory/70 p-3" dir={language.dir}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-lg text-ink">{language.nativeName}</p>
                  <span className="rounded-full bg-ivory-deep px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-ink-muted">{language.code}</span>
                </div>
                <p className="text-[0.72rem] text-ink-muted">{language.name} · {language.speakers}</p>
                <p className="mt-1 text-[0.72rem] leading-relaxed text-ink-soft">{language.intro}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mova-card overflow-hidden bg-navy text-ivory">
          <div className="grid gap-6 p-6 sm:p-9 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <Pill tone="navy" className="!border-ivory/25 !bg-ivory/10 !text-ivory">Free by design</Pill>
              <h2 className="mt-3 font-display text-[2rem] leading-tight sm:text-[2.4rem]">Everything is free. That is the business model.</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ivory/75">
                No locked lessons, no XP paywalls, no fake subscription screens. MOVA is free while we grow. The
                architecture reserves entitlement tables for future premium services — but core learning will always
                be open.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button href="/register" variant="coral">Start learning free</Button>
                <Link href="/login" className="mova-btn mova-btn-ghost !border-ivory/25 !py-3.5 !text-ivory hover:!bg-ivory/10">Sign in</Link>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {["All 38 programmes", "AI Tutor & 8 scenarios", "Certificates", "10 languages", "No card required", "Progress saved forever"].map((item) => (
                <div key={item} className="flex items-center gap-2 rounded-xl border border-ivory/15 bg-ivory/5 px-3 py-2 text-[0.8rem] text-ivory/85">
                  <Icon name="check" className="h-4 w-4 text-teal-soft" /> {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/8 bg-ivory">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-xs text-ink-muted">Learn Languages. Live More.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
            <Link href="/login" className="hover:text-ink">Sign in</Link>
            <Link href="/register" className="hover:text-ink">Create account</Link>
            <a href="#method" className="hover:text-ink">Method</a>
            <a href="#characters" className="hover:text-ink">Characters</a>
            <span>© {new Date().getFullYear()} MOVA</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
