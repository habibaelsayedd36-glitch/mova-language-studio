import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/* ------------------------------- content ------------------------------- */

export type ExercisePayload = {
  options?: { id: string; text: string }[];
  answer?: string;
  accepted?: string[];
  pairs?: { left: string; right: string }[];
  tokens?: string[];
  audioText?: string;
  translation?: string;
  passage?: string;
  flashcard?: { front: string; back: string; example?: string };
  wordBank?: string[];
  hint?: string;
  minWords?: number;
  selfAssess?: boolean;
};

export type ChallengeQuestion = {
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export const languages = pgTable("languages", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 8 }).notNull().unique(),
  name: text("name").notNull(),
  nativeName: text("native_name").notNull(),
  dir: varchar("dir", { length: 3 }).notNull().default("ltr"),
  locale: varchar("locale", { length: 16 }).notNull(),
  fontFamily: text("font_family"),
  intro: text("intro"),
  speakers: text("speakers"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const programs = pgTable(
  "programs",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    description: text("description").notNull(),
    category: varchar("category", { length: 40 }).notNull(),
    level: varchar("level", { length: 4 }).notNull().default("A1"),
    languageId: integer("language_id")
      .notNull()
      .references(() => languages.id),
    audience: text("audience"),
    objectives: jsonb("objectives").$type<string[]>().notNull().default([]),
    durationWeeks: integer("duration_weeks").notNull().default(8),
    accent: varchar("accent", { length: 24 }).notNull().default("lavender"),
    characterCode: varchar("character_code", { length: 16 }).notNull().default("maya"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isFree: boolean("is_free").notNull().default(true),
    isPublished: boolean("is_published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("programs_slug_idx").on(t.slug),
    index("programs_language_idx").on(t.languageId),
  ],
);

export const units = pgTable(
  "units",
  {
    id: serial("id").primaryKey(),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    objective: text("objective"),
    level: varchar("level", { length: 4 }).notNull().default("A1"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("units_program_idx").on(t.programId)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: serial("id").primaryKey(),
    unitId: integer("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    kind: varchar("kind", { length: 32 }).notNull().default("core"),
    characterCode: varchar("character_code", { length: 16 }).notNull().default("maya"),
    durationMinutes: integer("duration_minutes").notNull().default(8),
    xpReward: integer("xp_reward").notNull().default(20),
    isPublished: boolean("is_published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("lessons_unit_idx").on(t.unitId)],
);

export const exercises = pgTable(
  "exercises",
  {
    id: serial("id").primaryKey(),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 32 }).notNull(),
    prompt: text("prompt").notNull(),
    instructions: text("instructions"),
    payload: jsonb("payload").$type<ExercisePayload>().notNull().default({}),
    explanation: text("explanation"),
    points: integer("points").notNull().default(10),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("exercises_lesson_idx").on(t.lessonId), index("exercises_type_idx").on(t.type)],
);

/* ------------------------------- people ------------------------------- */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 16 }).notNull().default("learner"),
  nativeLanguageId: integer("native_language_id").references(() => languages.id),
  targetLanguageId: integer("target_language_id").references(() => languages.id),
  proficiency: varchar("proficiency", { length: 4 }).notNull().default("A1"),
  placementLevel: varchar("placement_level", { length: 4 }),
  goals: jsonb("goals").$type<string[]>().notNull().default([]),
  dailyMinutes: integer("daily_minutes").notNull().default(15),
  uiLocale: varchar("ui_locale", { length: 8 }).notNull().default("en"),
  theme: varchar("theme", { length: 16 }).notNull().default("ivory"),
  xp: integer("xp").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastActiveDate: date("last_active_date"),
  weeklyGoalDays: integer("weekly_goal_days").notNull().default(5),
  onboardingComplete: boolean("onboarding_complete").notNull().default(false),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("sessions_token_idx").on(t.tokenHash)],
);

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------ progress ------------------------------ */

export const enrollments = pgTable(
  "enrollments",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 16 }).notNull().default("active"),
    progressPercent: integer("progress_percent").notNull().default(0),
    lastLessonId: integer("last_lesson_id").references(() => lessons.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("enrollment_unique_idx").on(t.userId, t.programId)],
);

export const lessonAttempts = pgTable(
  "lesson_attempts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    score: integer("score").notNull().default(0),
    correctCount: integer("correct_count").notNull().default(0),
    totalCount: integer("total_count").notNull().default(0),
    xpEarned: integer("xp_earned").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("attempts_user_idx").on(t.userId)],
);

export const answers = pgTable("answers", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id")
    .notNull()
    .references(() => lessonAttempts.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id")
    .notNull()
    .references(() => exercises.id, { onDelete: "cascade" }),
  response: jsonb("response").$type<unknown>(),
  isCorrect: boolean("is_correct").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const xpEvents = pgTable(
  "xp_events",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    source: varchar("source", { length: 32 }).notNull().default("lesson"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("xp_events_user_idx").on(t.userId, t.createdAt)],
);

export const vocabulary = pgTable(
  "vocabulary",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    languageId: integer("language_id")
      .notNull()
      .references(() => languages.id),
    term: text("term").notNull(),
    translation: text("translation").notNull(),
    note: text("note"),
    example: text("example"),
    mastery: integer("mastery").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("vocab_user_idx").on(t.userId)],
);

export const grammarTopics = pgTable("grammar_topics", {
  id: serial("id").primaryKey(),
  languageId: integer("language_id")
    .notNull()
    .references(() => languages.id),
  title: text("title").notNull(),
  level: varchar("level", { length: 4 }).notNull().default("A1"),
  summary: text("summary").notNull(),
  explanation: text("explanation").notNull(),
  examples: jsonb("examples").$type<{ target: string; meaning: string }[]>().notNull().default([]),
  mistakes: jsonb("mistakes").$type<{ wrong: string; right: string; note: string }[]>().notNull().default([]),
  characterCode: varchar("character_code", { length: 16 }).notNull().default("nora"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const pronunciationDrills = pgTable("pronunciation_drills", {
  id: serial("id").primaryKey(),
  languageId: integer("language_id")
    .notNull()
    .references(() => languages.id),
  phrase: text("phrase").notNull(),
  meaning: text("meaning").notNull(),
  phonetic: text("phonetic"),
  tip: text("tip").notNull(),
  level: varchar("level", { length: 4 }).notNull().default("A1"),
  focus: varchar("focus", { length: 40 }).notNull().default("stress"),
});

/* --------------------------------- AI --------------------------------- */

export const scenarios = pgTable("scenarios", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  languageId: integer("language_id")
    .notNull()
    .references(() => languages.id),
  level: varchar("level", { length: 4 }).notNull().default("A2"),
  personaCode: varchar("persona_code", { length: 16 }).notNull().default("adam"),
  setting: text("setting").notNull(),
  goal: text("goal").notNull(),
  openingLine: text("opening_line").notNull(),
  turns: jsonb("turns").$type<string[]>().notNull().default([]),
  vocabFocus: jsonb("vocab_focus").$type<string[]>().notNull().default([]),
  phrases: jsonb("phrases").$type<{ target: string; meaning: string }[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const aiConversations = pgTable("ai_conversations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: varchar("kind", { length: 16 }).notNull().default("tutor"),
  scenarioId: integer("scenario_id").references(() => scenarios.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  level: varchar("level", { length: 4 }).notNull().default("A1"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiMessages = pgTable(
  "ai_messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => aiConversations.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 12 }).notNull(),
    content: text("content").notNull(),
    provider: varchar("provider", { length: 24 }).notNull().default("local"),
    feedback: jsonb("feedback").$type<{
      corrections?: string[];
      suggestions?: string[];
      vocabulary?: { target: string; meaning: string }[];
      pronunciation?: string;
    }>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_messages_conversation_idx").on(t.conversationId)],
);

export const aiUsage = pgTable("ai_usage", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  route: varchar("route", { length: 48 }).notNull(),
  provider: varchar("provider", { length: 24 }).notNull(),
  model: varchar("model", { length: 64 }),
  tokens: integer("tokens").notNull().default(0),
  latencyMs: integer("latency_ms").notNull().default(0),
  ok: boolean("ok").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ----------------------------- gamification ---------------------------- */

export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 48 }).notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 24 }).notNull().default("progress"),
  characterCode: varchar("character_code", { length: 16 }).notNull().default("leo"),
  xpReward: integer("xp_reward").notNull().default(25),
  threshold: integer("threshold").notNull().default(1),
  metric: varchar("metric", { length: 32 }).notNull().default("lessons"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const userAchievements = pgTable(
  "user_achievements",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    achievementId: integer("achievement_id")
      .notNull()
      .references(() => achievements.id, { onDelete: "cascade" }),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("user_achievement_idx").on(t.userId, t.achievementId)],
);

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  kind: varchar("kind", { length: 24 }).notNull().default("speed"),
  durationSeconds: integer("duration_seconds").notNull().default(120),
  xpReward: integer("xp_reward").notNull().default(40),
  questions: jsonb("questions").$type<ChallengeQuestion[]>().notNull().default([]),
  level: varchar("level", { length: 4 }).notNull().default("A1"),
  isActive: boolean("is_active").notNull().default(true),
});

export const challengeSubmissions = pgTable("challenge_submissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  challengeId: integer("challenge_id")
    .notNull()
    .references(() => challenges.id, { onDelete: "cascade" }),
  score: integer("score").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  totalCount: integer("total_count").notNull().default(0),
  xpEarned: integer("xp_earned").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* --------------------------- platform / comms -------------------------- */

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    kind: varchar("kind", { length: 24 }).notNull().default("system"),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

export const plans = pgTable("plans", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceCents: integer("price_cents").notNull().default(0),
  isFree: boolean("is_free").notNull().default(true),
  isAvailable: boolean("is_available").notNull().default(true),
  features: jsonb("features").$type<string[]>().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  planId: integer("plan_id")
    .notNull()
    .references(() => plans.id),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
});

export const placementResults = pgTable("placement_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  languageId: integer("language_id")
    .notNull()
    .references(() => languages.id),
  level: varchar("level", { length: 4 }).notNull(),
  correctCount: integer("correct_count").notNull(),
  totalCount: integer("total_count").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const programsRelations = relations(programs, ({ many, one }) => ({
  units: many(units),
  language: one(languages, { fields: [programs.languageId], references: [languages.id] }),
}));

export const unitsRelations = relations(units, ({ many, one }) => ({
  lessons: many(lessons),
  program: one(programs, { fields: [units.programId], references: [programs.id] }),
}));

export const lessonsRelations = relations(lessons, ({ many, one }) => ({
  exercises: many(exercises),
  unit: one(units, { fields: [lessons.unitId], references: [units.id] }),
}));

export type User = typeof users.$inferSelect;
export type LanguageRow = typeof languages.$inferSelect;
export type Program = typeof programs.$inferSelect;
export type Unit = typeof units.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type VocabRow = typeof vocabulary.$inferSelect;
export type GrammarRow = typeof grammarTopics.$inferSelect;
export type Scenario = typeof scenarios.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type Challenge = typeof challenges.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
export type Drill = typeof pronunciationDrills.$inferSelect;
