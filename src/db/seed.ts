import "dotenv/config";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "./index";
import * as s from "./schema";
import { englishTopics, languageMeta, languagePacks, type Topic } from "../content/lexicon";
import {
  buildGeneralProgram,
  buildGrammarProgram,
  buildSpeakingProgram,
  buildSpecialtyProgram,
  buildVocabularyProgram,
  assessmentLesson,
  discoveryLesson,
  practiceLesson,
  type BuiltProgram,
} from "../content/curriculum";
import {
  achievementSeeds,
  drillSeeds,
  englishSpecialties,
  generalProgramLanguages,
  grammarProgramLanguages,
  grammarSeeds,
  planSeeds,
  scenarioSeeds,
  speakingProgramLanguages,
  vocabularyProgramLanguages,
} from "../content/platform";
import { hashPassword } from "../lib/password";
import { daysAgo, isoDate } from "../lib/gamification";

function packFor(code: string): Topic[] {
  if (code === "en") return englishTopics.slice(0, 3);
  return languagePacks[code] ?? [];
}

function shuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let state = seed || 1;
  const rand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function resetAll() {
  await db.execute(sql`
    truncate table
      ${s.aiMessages}, ${s.aiConversations}, ${s.aiUsage},
      ${s.answers}, ${s.lessonAttempts},
      ${s.userAchievements}, ${s.xpEvents}, ${s.vocabulary},
      ${s.challengeSubmissions}, ${s.notifications}, ${s.subscriptions},
      ${s.placementResults}, ${s.enrollments},
      ${s.sessions}, ${s.passwordResets}, ${s.users},
      ${s.exercises}, ${s.lessons}, ${s.units}, ${s.programs},
      ${s.grammarTopics}, ${s.pronunciationDrills}, ${s.scenarios},
      ${s.achievements}, ${s.challenges}, ${s.plans}, ${s.languages}
    restart identity cascade
  `);
}

async function seedContent() {
  const languageRows = await db
    .insert(s.languages)
    .values(
      languageMeta.map((meta, index) => ({
        code: meta.code,
        name: meta.name,
        nativeName: meta.nativeName,
        dir: meta.dir,
        locale: meta.locale,
        fontFamily: meta.fontFamily,
        intro: meta.intro,
        speakers: meta.speakers,
        sortOrder: index,
      })),
    )
    .returning({ id: s.languages.id, code: s.languages.code });
  const langId = new Map(languageRows.map((row) => [row.code, row.id]));

  const builtPrograms: BuiltProgram[] = [];
  generalProgramLanguages.forEach((code) => {
    const meta = languageMeta.find((m) => m.code === code);
    if (!meta) return;
    builtPrograms.push(buildGeneralProgram(meta, packFor(code)));
  });
  grammarProgramLanguages.forEach((code) => {
    const meta = languageMeta.find((m) => m.code === code);
    if (!meta) return;
    builtPrograms.push(buildGrammarProgram(meta, packFor(code)));
  });
  vocabularyProgramLanguages.forEach((code) => {
    const meta = languageMeta.find((m) => m.code === code);
    if (!meta) return;
    builtPrograms.push(buildVocabularyProgram(meta, packFor(code)));
  });
  speakingProgramLanguages.forEach((code) => {
    const meta = languageMeta.find((m) => m.code === code);
    if (!meta) return;
    builtPrograms.push(buildSpeakingProgram(meta, packFor(code)));
  });
  const englishMeta = languageMeta.find((m) => m.code === "en")!;
  englishSpecialties.forEach((config) => {
    const topic = englishTopics.find((t) => t.slug === config.topicSlug) ?? englishTopics[0];
    builtPrograms.push(buildSpecialtyProgram(englishMeta, topic, config));
  });

  const programRows = await db
    .insert(s.programs)
    .values(
      builtPrograms.map((program) => ({
        slug: program.slug,
        title: program.title,
        subtitle: program.subtitle,
        description: program.description,
        category: program.category,
        level: program.level,
        languageId: langId.get(program.languageCode)!,
        audience: program.audience,
        objectives: program.objectives,
        durationWeeks: program.durationWeeks,
        accent: program.accent,
        characterCode: program.characterCode,
        isFeatured: program.isFeatured,
        sortOrder: program.sortOrder,
        isPublished: true,
      })),
    )
    .returning({ id: s.programs.id, slug: s.programs.slug });
  const programId = new Map(programRows.map((row) => [row.slug, row.id]));

  type UnitSeedRow = { programSlug: string; unitIndex: number; title: string; description: string; objective: string; level: string };
  const unitSeed: UnitSeedRow[] = [];
  builtPrograms.forEach((program) => {
    program.units.forEach((unit, index) => {
      unitSeed.push({
        programSlug: program.slug,
        unitIndex: index,
        title: unit.title,
        description: unit.description,
        objective: unit.objective,
        level: unit.level,
      });
    });
  });

  const unitRows = await db
    .insert(s.units)
    .values(
      unitSeed.map((unit) => ({
        programId: programId.get(unit.programSlug)!,
        title: unit.title,
        description: unit.description,
        objective: unit.objective,
        level: unit.level,
        sortOrder: unit.unitIndex,
      })),
    )
    .returning({ id: s.units.id });

  const unitIdByKey = new Map<string, number>();
  unitSeed.forEach((unit, index) => {
    unitIdByKey.set(`${unit.programSlug}::${unit.unitIndex}`, unitRows[index].id);
  });

  type LessonSeedRow = {
    programSlug: string;
    unitIndex: number;
    lessonIndex: number;
    title: string;
    description: string;
    kind: string;
    characterCode: string;
    durationMinutes: number;
    xpReward: number;
  };
  const lessonSeed: LessonSeedRow[] = [];
  builtPrograms.forEach((program) => {
    program.units.forEach((unit, unitIndex) => {
      unit.lessons.forEach((lesson, lessonIndex) => {
        lessonSeed.push({
          programSlug: program.slug,
          unitIndex,
          lessonIndex,
          title: lesson.title,
          description: lesson.description,
          kind: lesson.kind,
          characterCode: lesson.characterCode,
          durationMinutes: lesson.durationMinutes,
          xpReward: lesson.xpReward,
        });
      });
    });
  });

  const lessonRows = await db
    .insert(s.lessons)
    .values(
      lessonSeed.map((lesson) => ({
        unitId: unitIdByKey.get(`${lesson.programSlug}::${lesson.unitIndex}`)!,
        title: lesson.title,
        description: lesson.description,
        kind: lesson.kind,
        characterCode: lesson.characterCode,
        durationMinutes: lesson.durationMinutes,
        xpReward: lesson.xpReward,
        sortOrder: lesson.lessonIndex,
      })),
    )
    .returning({ id: s.lessons.id });

  const lessonIdByKey = new Map<string, number>();
  lessonSeed.forEach((lesson, index) => {
    lessonIdByKey.set(`${lesson.programSlug}::${lesson.unitIndex}::${lesson.lessonIndex}`, lessonRows[index].id);
  });

  const exerciseValues: (typeof s.exercises.$inferInsert)[] = [];
  builtPrograms.forEach((program) => {
    program.units.forEach((unit, unitIndex) => {
      unit.lessons.forEach((lesson, lessonIndex) => {
        const lessonId = lessonIdByKey.get(`${program.slug}::${unitIndex}::${lessonIndex}`)!;
        lesson.exercises.forEach((exercise, exerciseIndex) => {
          exerciseValues.push({
            lessonId,
            type: exercise.type,
            prompt: exercise.prompt,
            instructions: exercise.instructions,
            payload: exercise.payload,
            explanation: exercise.explanation,
            points: exercise.points,
            sortOrder: exerciseIndex,
          });
        });
      });
    });
  });

  for (let i = 0; i < exerciseValues.length; i += 400) {
    await db.insert(s.exercises).values(exerciseValues.slice(i, i + 400));
  }

  await db.insert(s.grammarTopics).values(
    grammarSeeds.map((topic, index) => ({
      languageId: langId.get(topic.languageCode)!,
      title: topic.title,
      level: topic.level,
      summary: topic.summary,
      explanation: topic.explanation,
      examples: topic.examples,
      mistakes: topic.mistakes,
      characterCode: "nora",
      sortOrder: index,
    })),
  );

  await db.insert(s.pronunciationDrills).values(
    drillSeeds.map((drill) => ({
      languageId: langId.get(drill.languageCode)!,
      phrase: drill.phrase,
      meaning: drill.meaning,
      phonetic: drill.phonetic,
      tip: drill.tip,
      level: drill.level,
      focus: drill.focus,
    })),
  );

  await db.insert(s.plans).values(planSeeds);

  await db.insert(s.achievements).values(achievementSeeds);

  await db.insert(s.scenarios).values(
    scenarioSeeds.map((scenario, index) => ({
      slug: scenario.slug,
      title: scenario.title,
      description: scenario.description,
      languageId: langId.get("en")!,
      level: scenario.level,
      personaCode: scenario.personaCode,
      setting: scenario.setting,
      goal: scenario.goal,
      openingLine: scenario.openingLine,
      turns: scenario.turns,
      vocabFocus: scenario.vocabFocus,
      phrases: scenario.phrases,
      sortOrder: index,
    })),
  );

  const challengeValues: (typeof s.challenges.$inferInsert)[] = [];
  languageMeta.forEach((meta, metaIndex) => {
    const pack = packFor(meta.code);
    if (!pack.length) return;
    const words = pack.flatMap((topic) => topic.words);
    const meanings = words.map((word) => word.meaning);
    const buildQuestion = (index: number) => {
      const word = words[index % words.length];
      const distractors = shuffle(meanings.filter((m) => m !== word.meaning), metaIndex * 13 + index).slice(0, 3);
      const options = shuffle([word.meaning, ...distractors], metaIndex * 7 + index + 1);
      return {
        prompt: `What does “${word.term}” mean?`,
        options,
        answerIndex: options.findIndex((option) => option === word.meaning),
        explanation: `“${word.term}” means “${word.meaning}”.`,
      };
    };
    challengeValues.push(
      {
        title: `${meta.name} speed round`,
        description: "Five quick meaning checks. Fast recall builds fluency — accuracy first, then speed.",
        kind: "speed",
        durationSeconds: 120,
        xpReward: 40,
        questions: [0, 3, 6, 9, 12].map(buildQuestion),
        level: "A1",
      },
      {
        title: `${meta.name} vocabulary sprint`,
        description: "A short retrieval session across greetings, daily life and travel.",
        kind: "vocabulary",
        durationSeconds: 180,
        xpReward: 35,
        questions: [1, 4, 7, 10].map(buildQuestion),
        level: "A1",
      },
      {
        title: `${meta.name} phrase builder`,
        description: "Recognise the phrases you will hear most often in conversation.",
        kind: "phrases",
        durationSeconds: 150,
        xpReward: 45,
        questions: [2, 5, 8, 11, 14].map(buildQuestion),
        level: "A2",
      },
    );
  });
  await db.insert(s.challenges).values(challengeValues);

  return { langId, programId, lessonIdByKey, langCount: languageRows.length, programCount: programRows.length, lessonCount: lessonRows.length, exerciseCount: exerciseValues.length };
}

async function seedUsers(content: Awaited<ReturnType<typeof seedContent>>) {
  const { langId, programId, lessonIdByKey } = content;
  const demoPassword = hashPassword("MovaDemo123!");
  const adminPassword = hashPassword("MovaAdmin123!");

  const peerData = [
    { email: "leila@mova.app", name: "Leila Haddad", target: "ar", xp: 2320, streak: 12, native: "en" },
    { email: "noah@mova.app", name: "Noah Kim", target: "ko", xp: 1980, streak: 8, native: "en" },
    { email: "ines@mova.app", name: "Inés Marín", target: "es", xp: 1750, streak: 5, native: "fr" },
    { email: "tomas@mova.app", name: "Tomás Silva", target: "pt", xp: 1520, streak: 4, native: "es" },
    { email: "hana@mova.app", name: "Hana Sato", target: "ja", xp: 1410, streak: 9, native: "en" },
    { email: "julian@mova.app", name: "Julian Weiss", target: "de", xp: 1260, streak: 3, native: "en" },
    { email: "amira@mova.app", name: "Amira Nasser", target: "fr", xp: 980, streak: 6, native: "ar" },
    { email: "luca@mova.app", name: "Luca Rossi", target: "it", xp: 760, streak: 2, native: "en" },
  ];

  const insertedUsers = await db
    .insert(s.users)
    .values([
      {
        email: "admin@mova.app",
        name: "MOVA Admin",
        passwordHash: adminPassword,
        role: "admin",
        nativeLanguageId: langId.get("en")!,
        targetLanguageId: langId.get("es")!,
        proficiency: "B2",
        onboardingComplete: true,
        xp: 320,
        streak: 2,
        lastActiveDate: isoDate(daysAgo(1)),
        goals: ["manage content"],
      },
      {
        email: "demo@mova.app",
        name: "Alex Rivera",
        passwordHash: demoPassword,
        nativeLanguageId: langId.get("en")!,
        targetLanguageId: langId.get("es")!,
        proficiency: "A2",
        placementLevel: "A2",
        goals: ["travel", "career", "confidence"],
        dailyMinutes: 15,
        xp: 1450,
        streak: 6,
        longestStreak: 9,
        lastActiveDate: isoDate(),
        onboardingComplete: true,
      },
      ...peerData.map((peer, index) => ({
        email: peer.email,
        name: peer.name,
        passwordHash: demoPassword,
        nativeLanguageId: langId.get(peer.native)!,
        targetLanguageId: langId.get(peer.target)!,
        proficiency: ["A1", "A2", "B1", "B2"][index % 4],
        goals: ["conversation"],
        dailyMinutes: 20,
        xp: peer.xp,
        streak: peer.streak,
        longestStreak: peer.streak + 2,
        lastActiveDate: isoDate(),
        onboardingComplete: true,
      })),
    ])
    .returning({ id: s.users.id, email: s.users.email });

  const userId = new Map(insertedUsers.map((user) => [user.email, user.id]));
  const demoId = userId.get("demo@mova.app")!;

  await db.insert(s.subscriptions).values([{ userId: demoId, planId: (await db.select({ id: s.plans.id }).from(s.plans).where(eq(s.plans.code, "free")))[0].id }]);

  const spanishProgram = `${"es"}-complete-foundations`;
  const programKey = spanProgramKey(spanishProgram);
  const programDbId = programId.get(programKey)!;
  const generalLessons = await db
    .select({ id: s.lessons.id, xpReward: s.lessons.xpReward, title: s.lessons.title })
    .from(s.lessons)
    .innerJoin(s.units, eq(s.units.id, s.lessons.unitId))
    .where(eq(s.units.programId, programDbId))
    .orderBy(s.units.sortOrder, s.lessons.sortOrder);

  const lastLesson = generalLessons[4] ?? generalLessons[0];
  await db.insert(s.enrollments).values({
    userId: demoId,
    programId: programDbId,
    progressPercent: 38,
    lastLessonId: lastLesson?.id ?? null,
    status: "active",
  });

  const attemptPlan = [
    { lesson: generalLessons[0], daysAgo: 5, correct: 7, total: 7 },
    { lesson: generalLessons[1], daysAgo: 4, correct: 5, total: 7 },
    { lesson: generalLessons[2], daysAgo: 2, correct: 6, total: 7 },
    { lesson: generalLessons[3], daysAgo: 1, correct: 6, total: 7 },
    { lesson: generalLessons[4], daysAgo: 0, correct: 5, total: 7 },
  ].filter((entry) => entry.lesson);

  for (const entry of attemptPlan) {
    const when = daysAgo(entry.daysAgo);
    const [attempt] = await db
      .insert(s.lessonAttempts)
      .values({
        userId: demoId,
        lessonId: entry.lesson.id,
        score: Math.round((entry.correct / entry.total) * 100),
        correctCount: entry.correct,
        totalCount: entry.total,
        xpEarned: entry.lesson.xpReward,
        durationSeconds: 420,
        completed: true,
        createdAt: when,
      })
      .returning({ id: s.lessonAttempts.id });
    await db.insert(s.xpEvents).values({
      userId: demoId,
      amount: entry.lesson.xpReward,
      reason: entry.lesson.title,
      source: "lesson",
      createdAt: when,
    });
    const exercises = await db
      .select({ id: s.exercises.id })
      .from(s.exercises)
      .where(eq(s.exercises.lessonId, entry.lesson.id))
      .limit(4);
    if (exercises.length) {
      await db.insert(s.answers).values(
        exercises.map((exercise, index) => ({
          attemptId: attempt.id,
          exerciseId: exercise.id,
          response: { text: "demo response" },
          isCorrect: index < entry.correct,
          createdAt: when,
        })),
      );
    }
  }

  const peersXp = [
    { email: "leila@mova.app", days: [6, 5, 4, 3, 2, 1, 0] as number[], total: 520 },
    { email: "noah@mova.app", days: [5, 4, 3, 2, 1, 0], total: 470 },
    { email: "ines@mova.app", days: [4, 3, 2, 1, 0], total: 430 },
    { email: "tomas@mova.app", days: [3, 2, 1, 0], total: 390 },
    { email: "hana@mova.app", days: [2, 1, 0], total: 340 },
    { email: "julian@mova.app", days: [2, 0], total: 280 },
    { email: "amira@mova.app", days: [1, 0], total: 240 },
    { email: "luca@mova.app", days: [0], total: 180 },
  ];
  for (const peer of peersXp) {
    const id = userId.get(peer.email)!;
    await db.insert(s.xpEvents).values(
      peer.days.map((offset, index) => ({
        userId: id,
        amount: Math.round(peer.total / peer.days.length) + index,
        reason: "Daily practice",
        source: "lesson",
        createdAt: daysAgo(offset),
      })),
    );
  }
  await db.insert(s.xpEvents).values(
    [0, 1, 2, 3, 4, 5].map((offset, index) => ({
      userId: demoId,
      amount: 30 + index * 4,
      reason: "Practice session",
      source: "lesson",
      createdAt: daysAgo(offset),
    })),
  );

  const spanishWords = languagePacks.es.flatMap((topic) => topic.words);
  const saved = [0, 1, 4, 6, 13, 21, 26, 28].map((index, position) => {
    const word = spanishWords[index % spanishWords.length];
    return {
      userId: demoId,
      languageId: langId.get("es")!,
      term: word.term,
      translation: word.meaning,
      example: word.example,
      mastery: [1, 2, 2, 3, 1, 2, 4, 1][position] ?? 1,
      reviewCount: position + 1,
      nextReviewAt: daysAgo(-(position + 1)),
      createdAt: daysAgo(10 - position),
    };
  });
  await db.insert(s.vocabulary).values(saved);
  await db
    .insert(s.vocabulary)
    .values([
      { userId: demoId, languageId: langId.get("fr")!, term: "bonjour", translation: "hello", note: "From the French welcome video", mastery: 1 },
      { userId: demoId, languageId: langId.get("fr")!, term: "le train", translation: "the train", mastery: 0 },
    ]);

  const achievementRows = await db.select({ id: s.achievements.id, code: s.achievements.code }).from(s.achievements);
  const unlock = ["first_light", "momentum", "spark_three"];
  await db.insert(s.userAchievements).values(
    achievementRows
      .filter((row) => unlock.includes(row.code))
      .map((row, index) => ({ userId: demoId, achievementId: row.id, unlockedAt: daysAgo(4 - index) })),
  );

  await db.insert(s.challengeSubmissions).values({
    userId: demoId,
    challengeId: (await db.select({ id: s.challenges.id }).from(s.challenges).limit(1))[0].id,
    score: 80,
    correctCount: 4,
    totalCount: 5,
    xpEarned: 40,
    createdAt: daysAgo(1),
  });

  await db.insert(s.notifications).values([
    { userId: demoId, title: "Achievement unlocked: Three-Day Spark", body: "You practised three days in a row. +30 XP", kind: "achievement", href: "/achievements", createdAt: daysAgo(3) },
    { userId: demoId, title: "Maya saved your next lesson", body: "Continue unit 2 of Spanish Complete: Foundations — words in use.", kind: "daily", href: "/programs", createdAt: daysAgo(1) },
    { userId: demoId, title: "Conversation practice is ready", body: "Adam is at the café and waiting for your order.", kind: "conversation", href: "/conversation", createdAt: daysAgo(0) },
  ]);

  const [conversation] = await db
    .insert(s.aiConversations)
    .values({ userId: demoId, kind: "tutor", title: "Ser vs estar", level: "A2" })
    .returning({ id: s.aiConversations.id });
  await db.insert(s.aiMessages).values([
    { conversationId: conversation.id, role: "user", content: "When do I use ser and cuando estar?", provider: "local", createdAt: daysAgo(1) },
    {
      conversationId: conversation.id,
      role: "assistant",
      content:
        "MOVA Coach · built-in engine\n\n**Ser vs estar** (A2)\n\nUse ser for identity, origin and inherent traits; estar for location, temporary states and emotions. Today you are tired → estoy cansado. You are a designer → soy diseñador.",
      provider: "local",
      feedback: { suggestions: ["Write one sentence about your city using estar."] },
      createdAt: daysAgo(1),
    },
    { conversationId: conversation.id, role: "user", content: "Estoy cansado hoy", provider: "local", createdAt: daysAgo(0) },
    {
      conversationId: conversation.id,
      role: "assistant",
      content: "Exactly right. “Estoy cansado hoy” is natural. Add a reason: “Estoy cansado hoy porque trabajé mucho.”",
      provider: "local",
      feedback: { corrections: ["No mechanical issues spotted."], suggestions: ["Add a reason to lengthen the sentence."] },
      createdAt: daysAgo(0),
    },
  ]);

  const [scenario] = await db.select({ id: s.scenarios.id, title: s.scenarios.title }).from(s.scenarios).limit(1);
  const [scenarioConversation] = await db
    .insert(s.aiConversations)
    .values({ userId: demoId, kind: "scenario", scenarioId: scenario?.id ?? null, title: scenario?.title ?? "Ordering at a café", level: "A1" })
    .returning({ id: s.aiConversations.id });
  await db.insert(s.aiMessages).values([
    { conversationId: scenarioConversation.id, role: "assistant", content: "Welcome in! What can I get started for you today?", provider: "local", createdAt: daysAgo(2) },
    { conversationId: scenarioConversation.id, role: "user", content: "Un café con leche, por favor.", provider: "local", createdAt: daysAgo(2) },
    {
      conversationId: scenarioConversation.id,
      role: "assistant",
      content: "Lovely choice. Would you like that hot or iced?",
      provider: "local",
      feedback: { suggestions: ["Try answering in a full sentence in Spanish."] },
      createdAt: daysAgo(2),
    },
  ]);

  await db.insert(s.aiUsage).values([
    { userId: demoId, route: "tutor", provider: "local", model: null, tokens: 0, latencyMs: 4, ok: true, createdAt: daysAgo(1) },
    { userId: demoId, route: "scenario", provider: "local", model: null, tokens: 0, latencyMs: 3, ok: true, createdAt: daysAgo(2) },
  ]);

  return { demoId };
}

function spanProgramKey(slug: string) {
  return slug;
}

async function main() {
  const force = process.argv.includes("--force");
  const existing = await db.select({ id: s.languages.id }).from(s.languages).limit(1);
  if (existing.length > 0 && !force) {
    console.log("MOVA data already present. Use `npx tsx src/db/seed.ts --force` to rebuild demo content.");
    await pool.end();
    return;
  }
  if (force) {
    console.log("Force flag detected — truncating MOVA tables.");
    await resetAll();
  }
  console.log("Seeding languages and curriculum…");
  const content = await seedContent();
  console.log(`Seeded ${content.langCount} languages, ${content.programCount} programs, ${content.lessonCount} lessons, ${content.exerciseCount} exercises.`);
  console.log("Seeding demo learners and progress…");
  await seedUsers(content);
  console.log("Done. Demo login: demo@mova.app / MovaDemo123!  Admin: admin@mova.app / MovaAdmin123!");
  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
