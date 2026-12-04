# MOVA — Learn Languages. Live More.

MOVA is a complete, database-backed multilingual language-learning platform: a cinematic brand system, ten
languages, a CEFR-aligned curriculum, an interactive lesson engine, an AI tutor, conversation practice,
pronunciation/listening studios, gamification, analytics and a role-guarded administration panel.

Everything is free. There is no payment flow, no fake subscription screen and no locked lesson.

## Stack

- **Next.js 16 (App Router) + React 19 + TypeScript** — server components for data, client components only where
  interaction requires it.
- **PostgreSQL + Drizzle ORM** — 26 tables covering users, sessions, languages, programmes, units, lessons,
  exercises, answers, attempts, enrolments, vocabulary, grammar, pronunciation drills, scenarios, AI conversations,
  AI usage, achievements, XP events, challenges, notifications, plans, subscriptions and placement results.
- **Tailwind CSS v4** with a MOVA design-token layer in `src/app/globals.css`.
- **Custom auth** — scrypt password hashing, httpOnly session cookies, hashed session tokens, single-use password
  reset tokens, server-side role checks.
- **AI provider abstraction** (`src/lib/ai.ts`) — OpenAI or Anthropic when configured; a deterministic local coaching
  engine with honest labelling when not.
- **Browser voice** — Web Speech API for speech synthesis and optional speech recognition, with explicit fallbacks.

## Local setup

```bash
npm install
cp .env.example .env          # or create .env with DATABASE_URL
npx drizzle-kit push          # create/update tables
npx tsx src/db/seed.ts        # seed 10 languages + 38 programmes + demo learners
npm run dev
```

`npx tsx src/db/seed.ts --force` truncates MOVA tables and rebuilds all content and demo data.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Learner | `demo@mova.app` | `MovaDemo123!` |
| Administrator | `admin@mova.app` | `MovaAdmin123!` |

The landing page also has an “Explore the demo account” button that opens a session for the demo learner.

## Environment variables

```env
DATABASE_URL=postgresql://user:password@host:5432/database   # required

# Optional: enables hosted AI tutoring and free scenario roleplay
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
# or
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-3-5-sonnet-latest
AI_PROVIDER=openai            # optional explicit override

# Optional: future external voice provider (browser voice is used by default)
VOICE_PROVIDER=browser
VOICE_API_KEY=
```

Secrets are read only in server code (`src/lib/ai.ts`, API routes). Nothing is exposed to the browser bundle and
no key is hardcoded.

## What is genuinely live

- **Authentication**: registration, login, logout, password recovery via single-use tokens, session persistence.
  All learning data is scoped to the authenticated user.
- **Curriculum**: 38 published programmes, 206 lessons, 1,162 exercises generated from curated multilingual content
  and stored in PostgreSQL. Searchable/filterable catalogue, per-lesson progress, enrolment, XP and completion.
- **Lesson engine**: multiple choice, word matching, sentence building, fill-in-the-blank, listening, audio
  recognition, translation, reading comprehension, grammar, flashcards, pronunciation, speaking, dictation,
  conversation simulation and timed challenges. Instant feedback, explanations, then authoritative server grading,
  attempt/answer persistence, enrolment progress, XP, streak and achievement checks.
- **AI Tutor**: conversation history persisted per user, level-aware system context, grammar explanations,
  corrections, translations from the seeded lexicon, and study plans. Provider status is surfaced in the UI.
- **Conversation practice**: eight scenarios, turn-by-turn exchanges, phrase support from the learner's target
  language, browser voice input, and a written session summary.
- **Studios**: vocabulary library with spaced-review scheduling, grammar library, pronunciation studio,
  listening studio, timed daily challenges.
- **Gamification**: XP, levels, streaks, weekly goals, twelve achievements with automatic unlocking, and a weekly
  leaderboard.
- **Admin**: role-guarded overview, programme create/publish, unit/lesson/exercise authoring, grammar and
  achievement content, user role management, AI usage monitoring.
- **Arabic RTL**: Arabic content and the Arabic UI locale render right-to-left using logical CSS utilities.

## Honest limitations

- **No hosted AI key is configured by default.** The tutor and scenarios run on MOVA's deterministic local engine
  and say so in the interface. Adding `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` upgrades the same flows with no client
  changes.
- **No external voice provider** is configured. Voice capture uses the browser's own recognition API where available;
  otherwise MOVA states the limitation and offers typing or self-assessment. Audio is not uploaded to MOVA.
- **Transactional email is not configured.** Password recovery generates a real, single-use, one-hour token and shows
  the secure link directly instead of pretending to send an email.
- **Premium plans are schema placeholders**, marked unavailable. Nothing is for sale and no payment data is
  collected.

## Deployment

1. Provision PostgreSQL (Neon, Supabase, RDS or self-hosted) and set `DATABASE_URL`.
2. `npx drizzle-kit push` to create the schema.
3. `npx tsx src/db/seed.ts` once to load curriculum and demo data (idempotent; refuses to duplicate unless
   `--force`).
4. `npm run build` then `npm start`, or deploy to Vercel with the same environment variables.
5. Health check: `GET /api/health` returns `{ ok: true }` after a live database query.
6. Optionally add AI/voice provider keys and redeploy.

## Project layout

```
src/app/(auth)/[mode]        login / register / forgot / reset
src/app/onboarding           six-step setup wizard
src/app/placement            placement test
src/app/(app)/               authenticated shell + all learning screens
src/app/api/                 auth, onboarding, lessons, tutor, vocabulary, challenges, notifications, health
src/components/              design system, lesson player, tutor, conversation room, practice suite
src/content/                 languages, lexicon, curriculum builders, characters, platform seeds
src/db/                      Drizzle schema, client, seed script
src/lib/                     auth, password, AI, grading, gamification, i18n, queries
public/                      character artwork, hero art, PWA icons, service worker, offline page
```

## Quality checks

```bash
npx next typegen
npm exec tsc -- --noEmit
npm run build
npx eslint .
```
