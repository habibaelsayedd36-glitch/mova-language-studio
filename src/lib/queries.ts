import { and, asc, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  achievements,
  challenges,
  aiConversations,
  aiMessages,
  challengeSubmissions,
  enrollments,
  exercises,
  grammarTopics,
  languages,
  lessonAttempts,
  lessons,
  notifications,
  plans,
  pronunciationDrills,
  programs,
  scenarios,
  units,
  userAchievements,
  users,
  vocabulary,
  xpEvents,
  type Achievement,
  type User,
} from "@/db/schema";
import { daysAgo, levelFromXp } from "./gamification";

export async function listLanguages() {
  return db.select().from(languages).where(eq(languages.isActive, true)).orderBy(asc(languages.sortOrder));
}

export async function getLanguage(code: string) {
  const rows = await db.select().from(languages).where(eq(languages.code, code)).limit(1);
  return rows[0] ?? null;
}

export type ProgramCard = {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  category: string;
  level: string;
  accent: string;
  characterCode: string;
  durationWeeks: number;
  isFree: boolean;
  languageName: string;
  languageCode: string;
  languageNative: string;
  unitCount: number;
  lessonCount: number;
  progressPercent: number | null;
  enrolled: boolean;
};

export async function getProgramCards(user: User, options: { category?: string; languageId?: number; search?: string } = {}): Promise<ProgramCard[]> {
  const conditions = [eq(programs.isPublished, true)];
  if (options.category && options.category !== "all") conditions.push(eq(programs.category, options.category));
  if (options.languageId) conditions.push(eq(programs.languageId, options.languageId));
  if (options.search) conditions.push(sql`(${programs.title} ilike ${`%${options.search}%`} or ${programs.description} ilike ${`%${options.search}%`})`);

  const rows = await db
    .select({
      program: programs,
      language: languages,
      unitCount: sql<number>`(select count(*) from units u where u.program_id = ${programs.id})::int`,
      lessonCount: sql<number>`(select count(*) from lessons l join units u on u.id = l.unit_id where u.program_id = ${programs.id})::int`,
    })
    .from(programs)
    .innerJoin(languages, eq(languages.id, programs.languageId))
    .where(and(...conditions))
    .orderBy(asc(programs.sortOrder), asc(programs.id));

  const enrolled = await db
    .select({ programId: enrollments.programId, progressPercent: enrollments.progressPercent })
    .from(enrollments)
    .where(eq(enrollments.userId, user.id));
  const enrolledMap = new Map(enrolled.map((row) => [row.programId, row.progressPercent]));

  return rows.map(({ program, language, unitCount, lessonCount }) => ({
    id: program.id,
    slug: program.slug,
    title: program.title,
    subtitle: program.subtitle,
    description: program.description,
    category: program.category,
    level: program.level,
    accent: program.accent,
    characterCode: program.characterCode,
    durationWeeks: program.durationWeeks,
    isFree: program.isFree,
    languageName: language.name,
    languageCode: language.code,
    languageNative: language.nativeName,
    unitCount,
    lessonCount,
    progressPercent: enrolledMap.get(program.id) ?? null,
    enrolled: enrolledMap.has(program.id),
  }));
}

export async function getProgramDetail(user: User, slug: string) {
  const [row] = await db
    .select({ program: programs, language: languages })
    .from(programs)
    .innerJoin(languages, eq(languages.id, programs.languageId))
    .where(eq(programs.slug, slug))
    .limit(1);
  if (!row) return null;

  const unitRows = await db.select().from(units).where(eq(units.programId, row.program.id)).orderBy(asc(units.sortOrder), asc(units.id));
  const lessonRows = unitRows.length
    ? await db
        .select({
          lesson: lessons,
          exerciseCount: sql<number>`(select count(*) from exercises e where e.lesson_id = ${lessons.id})::int`,
        })
        .from(lessons)
        .where(inArray(lessons.unitId, unitRows.map((unit) => unit.id)))
        .orderBy(asc(lessons.sortOrder), asc(lessons.id))
    : [];

  const attempts = await db
    .select({ lessonId: lessonAttempts.lessonId, score: lessonAttempts.score })
    .from(lessonAttempts)
    .where(and(eq(lessonAttempts.userId, user.id), eq(lessonAttempts.completed, true)));
  const attempted = new Map(attempts.map((attempt) => [attempt.lessonId, attempt.score]));

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, user.id), eq(enrollments.programId, row.program.id)))
    .limit(1);

  const unitsWithLessons = unitRows.map((unit) => ({
    ...unit,
    lessons: lessonRows
      .filter((entry) => entry.lesson.unitId === unit.id)
      .map((entry) => ({
        ...entry.lesson,
        exerciseCount: entry.exerciseCount,
        completed: attempted.has(entry.lesson.id),
        bestScore: attempted.get(entry.lesson.id) ?? null,
      })),
  }));

  const allLessons = unitsWithLessons.flatMap((unit) => unit.lessons);
  const completedCount = allLessons.filter((lesson) => lesson.completed).length;
  const progressPercent = allLessons.length ? Math.round((completedCount / allLessons.length) * 100) : 0;

  return {
    program: row.program,
    language: row.language,
    units: unitsWithLessons,
    enrollment: enrollment ?? null,
    progressPercent,
    completedCount,
    totalLessons: allLessons.length,
    nextLesson: allLessons.find((lesson) => !lesson.completed) ?? allLessons[0] ?? null,
  };
}

export async function getNextLessonForUser(user: User) {
  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(eq(enrollments.userId, user.id))
    .orderBy(desc(enrollments.startedAt))
    .limit(1);

  if (!enrollment) return null;
  const detail = await db
    .select({ slug: programs.slug })
    .from(programs)
    .where(eq(programs.id, enrollment.programId))
    .limit(1);
  if (!detail.length) return null;
  const detailData = await getProgramDetail(user, detail[0].slug);
  if (!detailData) return null;
  return {
    program: detailData.program,
    language: detailData.language,
    lesson: detailData.nextLesson,
    progressPercent: detailData.progressPercent,
    totalLessons: detailData.totalLessons,
    completedCount: detailData.completedCount,
  };
}

export async function getUserStats(user: User) {
  const level = levelFromXp(user.xp);
  const weekly = await db
    .select({ amount: xpEvents.amount, createdAt: xpEvents.createdAt })
    .from(xpEvents)
    .where(and(eq(xpEvents.userId, user.id), gte(xpEvents.createdAt, daysAgo(6))))
    .orderBy(asc(xpEvents.createdAt));

  const days: { label: string; date: string; xp: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = daysAgo(i);
    const iso = date.toISOString().slice(0, 10);
    const xp = weekly
      .filter((event) => new Date(event.createdAt).toISOString().slice(0, 10) === iso)
      .reduce((total, event) => total + event.amount, 0);
    days.push({ label: new Intl.DateTimeFormat("en", { weekday: "short" }).format(date), date: iso, xp });
  }

  const [totals] = await db
    .select({
      completed: sql<number>`count(*)::int`,
      avgScore: sql<number>`coalesce(round(avg(${lessonAttempts.score})), 0)::int`,
      perfect: sql<number>`count(*) filter (where ${lessonAttempts.correctCount} = ${lessonAttempts.totalCount} and ${lessonAttempts.totalCount} > 0)::int`,
      seconds: sql<number>`coalesce(sum(${lessonAttempts.durationSeconds}), 0)::int`,
    })
    .from(lessonAttempts)
    .where(and(eq(lessonAttempts.userId, user.id), eq(lessonAttempts.completed, true)));

  const [wordCount] = await db.select({ count: sql<number>`count(*)::int` }).from(vocabulary).where(eq(vocabulary.userId, user.id));
  const [challengeCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(challengeSubmissions)
    .where(eq(challengeSubmissions.userId, user.id));

  const skillResult = await db.execute(sql`
    select e.type, count(*)::int as total, count(*) filter (where a.is_correct)::int as correct
    from answers a
    join exercises e on e.id = a.exercise_id
    join lesson_attempts la on la.id = a.attempt_id
    where la.user_id = ${user.id}
    group by e.type
  `);
  const skillRows = (skillResult.rows ?? []) as { type: string; total: number; correct: number }[];
  const groups: Record<string, { total: number; correct: number }> = {
    Recognition: { total: 0, correct: 0 },
    Production: { total: 0, correct: 0 },
    Speaking: { total: 0, correct: 0 },
    Vocabulary: { total: 0, correct: 0 },
    Grammar: { total: 0, correct: 0 },
  };
  const mapping: Record<string, string> = {
    multiple_choice: "Recognition",
    listening: "Recognition",
    audio_recognition: "Recognition",
    timed_challenge: "Recognition",
    translation: "Production",
    fill_blank: "Production",
    dictation: "Production",
    sentence_building: "Production",
    word_matching: "Vocabulary",
    vocabulary_flashcard: "Vocabulary",
    speaking: "Speaking",
    pronunciation: "Speaking",
    conversation_simulation: "Speaking",
    grammar: "Grammar",
    reading_comprehension: "Grammar",
  };
  skillRows.forEach((row) => {
    const group = mapping[row.type] ?? "Recognition";
    groups[group].total += row.total;
    groups[group].correct += row.correct;
  });

  const recent = await db
    .select({ attempt: lessonAttempts, lessonTitle: lessons.title })
    .from(lessonAttempts)
    .innerJoin(lessons, eq(lessons.id, lessonAttempts.lessonId))
    .where(and(eq(lessonAttempts.userId, user.id), eq(lessonAttempts.completed, true)))
    .orderBy(desc(lessonAttempts.createdAt))
    .limit(6);

  const todayXp = days[days.length - 1]?.xp ?? 0;
  const activeDays = days.filter((day) => day.xp > 0).length;

  return {
    level,
    weeklyXp: days.reduce((total, day) => total + day.xp, 0),
    days,
    completedLessons: totals?.completed ?? 0,
    averageScore: totals?.avgScore ?? 0,
    perfectLessons: totals?.perfect ?? 0,
    minutes: Math.round((totals?.seconds ?? 0) / 60),
    words: wordCount?.count ?? 0,
    challengesDone: challengeCount?.count ?? 0,
    skills: Object.entries(groups).map(([label, value]) => ({
      label,
      percent: value.total ? Math.round((value.correct / value.total) * 100) : 0,
      total: value.total,
    })),
    recent,
    todayXp,
    activeDays,
  };
}

export async function getRecommendedLessons(user: User, limit = 3) {
  const targetLanguageId = user.targetLanguageId;
  const conditions = [eq(programs.isPublished, true)];
  if (targetLanguageId) conditions.push(eq(programs.languageId, targetLanguageId));
  const rows = await db
    .select({ lesson: lessons, unit: units, program: programs, language: languages })
    .from(lessons)
    .innerJoin(units, eq(units.id, lessons.unitId))
    .innerJoin(programs, eq(programs.id, units.programId))
    .innerJoin(languages, eq(languages.id, programs.languageId))
    .where(and(...conditions, eq(lessons.isPublished, true)))
    .orderBy(asc(programs.sortOrder), asc(units.sortOrder), asc(lessons.sortOrder))
    .limit(12);
  const completed = await db
    .select({ lessonId: lessonAttempts.lessonId })
    .from(lessonAttempts)
    .where(eq(lessonAttempts.userId, user.id));
  const done = new Set(completed.map((row) => row.lessonId));
  return rows.filter((row) => !done.has(row.lesson.id)).slice(0, limit);
}

export async function getNotifications(userId: number) {
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(40);
}

export async function getUnreadCount(userId: number) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row?.count ?? 0;
}

export async function getLeaderboard() {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      xp: users.xp,
      streak: users.streak,
      targetLanguageId: users.targetLanguageId,
      weeklyXp: sql<number>`coalesce(sum(case when ${xpEvents.createdAt} >= ${daysAgo(7)} then ${xpEvents.amount} else 0 end), 0)::int`,
    })
    .from(users)
    .leftJoin(xpEvents, eq(xpEvents.userId, users.id))
    .groupBy(users.id)
    .orderBy(desc(sql`coalesce(sum(case when ${xpEvents.createdAt} >= ${daysAgo(7)} then ${xpEvents.amount} else 0 end), 0)`))
    .limit(12);
  const languageRows = await db.select({ id: languages.id, name: languages.name }).from(languages);
  const languageMap = new Map(languageRows.map((row) => [row.id, row.name]));
  return rows.map((row, index) => ({
    ...row,
    rank: index + 1,
    language: row.targetLanguageId ? languageMap.get(row.targetLanguageId) ?? "—" : "—",
  }));
}

export async function getAchievementBoard(userId: number) {
  const all = await db.select().from(achievements).orderBy(asc(achievements.sortOrder));
  const owned = await db.select().from(userAchievements).where(eq(userAchievements.userId, userId));
  const ownedIds = new Set(owned.map((row) => row.achievementId));

  const [lessonsDone] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(lessonAttempts)
    .where(and(eq(lessonAttempts.userId, userId), eq(lessonAttempts.completed, true)));
  const [words] = await db.select({ count: sql<number>`count(*)::int` }).from(vocabulary).where(eq(vocabulary.userId, userId));
  const [currentUser] = await db.select({ xp: users.xp, streak: users.streak }).from(users).where(eq(users.id, userId)).limit(1);
  const [perfect] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(lessonAttempts)
    .where(and(eq(lessonAttempts.userId, userId), eq(lessonAttempts.completed, true), sql`${lessonAttempts.correctCount} = ${lessonAttempts.totalCount} and ${lessonAttempts.totalCount} > 0`));
  const [challenges] = await db.select({ count: sql<number>`count(*)::int` }).from(challengeSubmissions).where(eq(challengeSubmissions.userId, userId));
  const [conversations] = await db.select({ count: sql<number>`count(*)::int` }).from(aiConversations).where(eq(aiConversations.userId, userId));

  const metricValue = (metric: string): number => {
    switch (metric) {
      case "lessons":
        return lessonsDone?.count ?? 0;
      case "words":
        return words?.count ?? 0;
      case "perfect":
        return perfect?.count ?? 0;
      case "challenges":
        return challenges?.count ?? 0;
      case "conversations":
        return conversations?.count ?? 0;
      case "xp":
        return currentUser?.xp ?? 0;
      case "streak":
        return currentUser?.streak ?? 0;
      default:
        return 0;
    }
  };

  return all.map((achievement: Achievement) => {
    const value = metricValue(achievement.metric);
    return {
      ...achievement,
      unlocked: ownedIds.has(achievement.id),
      progressPercent: ownedIds.has(achievement.id) ? 100 : Math.min(100, Math.round((value / Math.max(1, achievement.threshold)) * 100)),
    };
  });
}

export async function getScenarioList(user: User) {
  const rows = await db.select().from(scenarios).orderBy(asc(scenarios.sortOrder));
  const completed = await db
    .select({ scenarioId: aiConversations.scenarioId, count: sql<number>`count(*)::int` })
    .from(aiConversations)
    .where(and(eq(aiConversations.userId, user.id), eq(aiConversations.kind, "scenario")))
    .groupBy(aiConversations.scenarioId);
  const map = new Map(completed.map((row) => [row.scenarioId, row.count]));
  return rows.map((scenario) => ({ ...scenario, sessions: map.get(scenario.id) ?? 0 }));
}

export async function getConversation(userId: number, conversationId: number) {
  const [conversation] = await db
    .select()
    .from(aiConversations)
    .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, userId)))
    .limit(1);
  if (!conversation) return null;
  const messages = await db.select().from(aiMessages).where(eq(aiMessages.conversationId, conversationId)).orderBy(asc(aiMessages.id));
  return { conversation, messages };
}

export async function getRecentConversations(userId: number, kind: "tutor" | "scenario") {
  return db
    .select()
    .from(aiConversations)
    .where(and(eq(aiConversations.userId, userId), eq(aiConversations.kind, kind)))
    .orderBy(desc(aiConversations.updatedAt))
    .limit(12);
}

export async function getVocabulary(userId: number) {
  return db.select().from(vocabulary).where(eq(vocabulary.userId, userId)).orderBy(desc(vocabulary.createdAt));
}

export async function getGrammarTopics(languageId?: number | null) {
  const rows = languageId
    ? await db
        .select({ topic: grammarTopics, language: languages })
        .from(grammarTopics)
        .innerJoin(languages, eq(languages.id, grammarTopics.languageId))
        .where(eq(grammarTopics.languageId, languageId))
        .orderBy(asc(grammarTopics.sortOrder))
    : await db
        .select({ topic: grammarTopics, language: languages })
        .from(grammarTopics)
        .innerJoin(languages, eq(languages.id, grammarTopics.languageId))
        .orderBy(asc(grammarTopics.sortOrder));
  return rows;
}

export async function getDrills(languageId?: number | null) {
  const rows = languageId
    ? await db
        .select({ drill: pronunciationDrills, language: languages })
        .from(pronunciationDrills)
        .innerJoin(languages, eq(languages.id, pronunciationDrills.languageId))
        .where(eq(pronunciationDrills.languageId, languageId))
        .orderBy(asc(pronunciationDrills.id))
    : await db
        .select({ drill: pronunciationDrills, language: languages })
        .from(pronunciationDrills)
        .innerJoin(languages, eq(languages.id, pronunciationDrills.languageId))
        .orderBy(asc(pronunciationDrills.id));
  return rows;
}

export async function getListeningExercises(languageId?: number | null, limit = 8) {
  const conditions = [eq(exercises.type, "listening")];
  if (languageId) conditions.push(eq(programs.languageId, languageId));
  return db
    .select({ exercise: exercises, lesson: lessons, program: programs, language: languages })
    .from(exercises)
    .innerJoin(lessons, eq(lessons.id, exercises.lessonId))
    .innerJoin(units, eq(units.id, lessons.unitId))
    .innerJoin(programs, eq(programs.id, units.programId))
    .innerJoin(languages, eq(languages.id, programs.languageId))
    .where(and(...conditions, eq(programs.isPublished, true)))
    .limit(limit);
}

export async function getDailyChallenges(user: User) {
  const rows = await db.select().from(challenges).orderBy(asc(challenges.id)).limit(60);
  const language = await db.select({ name: languages.name }).from(languages).where(eq(languages.id, user.targetLanguageId ?? 0)).limit(1);
  const name = language[0]?.name ?? "Language";
  const scoped = rows.filter((row) => row.title.startsWith(name));
  const submissions = await db
    .select({ challengeId: challengeSubmissions.challengeId, score: challengeSubmissions.score, createdAt: challengeSubmissions.createdAt })
    .from(challengeSubmissions)
    .where(eq(challengeSubmissions.userId, user.id));
  return (scoped.length ? scoped : rows.slice(0, 3)).map((challenge, index) => {
    const attempts = submissions.filter((sub) => sub.challengeId === challenge.id);
    return {
      ...challenge,
      bestScore: attempts.length ? Math.max(...attempts.map((sub) => sub.score)) : null,
      attempts: attempts.length,
      featured: index === 0,
    };
  });
}

export async function getPlans() {
  return db.select().from(plans).orderBy(asc(plans.sortOrder));
}

export async function getPlacementItems(languageId: number) {
  const rows = await db
    .select({ exercise: exercises, level: units.level })
    .from(exercises)
    .innerJoin(lessons, eq(lessons.id, exercises.lessonId))
    .innerJoin(units, eq(units.id, lessons.unitId))
    .innerJoin(programs, eq(programs.id, units.programId))
    .where(and(eq(programs.languageId, languageId), eq(exercises.type, "multiple_choice"), eq(programs.isPublished, true)))
    .orderBy(asc(programs.sortOrder), asc(exercises.id))
    .limit(8);
  return rows.map((row) => ({
    id: row.exercise.id,
    prompt: row.exercise.prompt,
    instructions: row.exercise.instructions,
    payload: row.exercise.payload,
    level: row.level,
  }));
}

export async function getAdminOverview() {
  const [userCount] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
  const [programCount] = await db.select({ count: sql<number>`count(*)::int` }).from(programs);
  const [lessonCount] = await db.select({ count: sql<number>`count(*)::int` }).from(lessons);
  const [exerciseCount] = await db.select({ count: sql<number>`count(*)::int` }).from(exercises);
  const [attemptCount] = await db.select({ count: sql<number>`count(*)::int` }).from(lessonAttempts);
  const [vocabCount] = await db.select({ count: sql<number>`count(*)::int` }).from(vocabulary);
  const [conversationCount] = await db.select({ count: sql<number>`count(*)::int` }).from(aiConversations);
  const recentUsers = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, xp: users.xp, createdAt: users.createdAt, onboardingComplete: users.onboardingComplete })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(8);
  const aiUsageRows = await db.execute(sql`
    select route, provider, count(*)::int as calls, coalesce(sum(tokens),0)::int as tokens, coalesce(round(avg(latency_ms)),0)::int as latency
    from ai_usage group by route, provider order by calls desc limit 8
  `);
  return {
    users: userCount?.count ?? 0,
    programs: programCount?.count ?? 0,
    lessons: lessonCount?.count ?? 0,
    exercises: exerciseCount?.count ?? 0,
    attempts: attemptCount?.count ?? 0,
    words: vocabCount?.count ?? 0,
    conversations: conversationCount?.count ?? 0,
    recentUsers,
    aiUsage: (aiUsageRows.rows ?? []) as { route: string; provider: string; calls: number; tokens: number; latency: number }[],
  };
}

export async function getAdminPrograms() {
  return db
    .select({
      program: programs,
      language: languages,
      unitCount: sql<number>`(select count(*) from units u where u.program_id = ${programs.id})::int`,
      lessonCount: sql<number>`(select count(*) from lessons l join units u on u.id = l.unit_id where u.program_id = ${programs.id})::int`,
      exerciseCount: sql<number>`(select count(*) from exercises e join lessons l on l.id = e.lesson_id join units u on u.id = l.unit_id where u.program_id = ${programs.id})::int`,
    })
    .from(programs)
    .innerJoin(languages, eq(languages.id, programs.languageId))
    .orderBy(asc(programs.sortOrder));
}

export async function getAdminUsers() {
  return db
    .select({
      user: users,
      targetLanguage: languages.name,
      attempts: sql<number>`(select count(*) from lesson_attempts la where la.user_id = ${users.id})::int`,
    })
    .from(users)
    .leftJoin(languages, eq(languages.id, users.targetLanguageId))
    .orderBy(desc(users.createdAt))
    .limit(50);
}

export async function getAdminProgramDetail(id: number) {
  const [program] = await db.select().from(programs).where(eq(programs.id, id)).limit(1);
  if (!program) return null;
  const unitRows = await db.select().from(units).where(eq(units.programId, id)).orderBy(asc(units.sortOrder));
  const lessonRows = unitRows.length
    ? await db
        .select({ lesson: lessons, exerciseCount: sql<number>`(select count(*) from exercises e where e.lesson_id = ${lessons.id})::int` })
        .from(lessons)
        .where(inArray(lessons.unitId, unitRows.map((unit) => unit.id)))
        .orderBy(asc(lessons.sortOrder))
    : [];
  return {
    program,
    units: unitRows.map((unit) => ({
      ...unit,
      lessons: lessonRows.filter((row) => row.lesson.unitId === unit.id).map((row) => ({ ...row.lesson, exerciseCount: row.exerciseCount })),
    })),
  };
}
