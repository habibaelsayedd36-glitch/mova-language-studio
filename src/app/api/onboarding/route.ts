import { NextResponse, type NextRequest } from "next/server";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { challenges, enrollments, exercises, languages, lessons, notifications, placementResults, programs, units, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { gradeExercise } from "@/lib/grading";
import { addXp, evaluateAchievements } from "@/lib/gamification";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to continue." }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  try {
    if (body.action === "placement") {
      const answers = Array.isArray(body.answers) ? (body.answers as { exerciseId: number; response: unknown }[]) : [];
      if (!answers.length) return NextResponse.json({ ok: false, error: "No answers submitted." }, { status: 400 });
      const ids = answers.map((answer) => Number(answer.exerciseId)).filter((id) => Number.isFinite(id));
      const rows = ids.length ? await db.select().from(exercises).where(inArray(exercises.id, ids)) : [];
      const graded = rows.map((exercise) => {
        const answer = answers.find((entry) => Number(entry.exerciseId) === exercise.id);
        return gradeExercise(exercise, answer?.response);
      });
      const correct = graded.filter((entry) => entry.isCorrect).length;
      const total = graded.length || 1;
      const ratio = correct / total;
      const level = ratio >= 0.9 ? "B2" : ratio >= 0.72 ? "B1" : ratio >= 0.5 ? "A2" : "A1";
      if (user.targetLanguageId) {
        await db.insert(placementResults).values({
          userId: user.id,
          languageId: user.targetLanguageId,
          level,
          correctCount: correct,
          totalCount: total,
        });
      }
      await db.update(users).set({ proficiency: level, placementLevel: level, onboardingComplete: true }).where(eq(users.id, user.id));
      await db.insert(notifications).values({
        userId: user.id,
        title: `Placement complete: ${level}`,
        body: `You answered ${correct} of ${total} correctly. MOVA recommends ${level} content and will adapt from here.`,
        kind: "system",
        href: "/programs",
      });
      await addXp(user.id, 25, "Placement test completed", "placement");
      return NextResponse.json({ ok: true, level, correct, total, results: graded });
    }

    const targetLanguageId = Number(body.targetLanguageId);
    const nativeLanguageId = Number(body.nativeLanguageId) || user.nativeLanguageId || targetLanguageId;
    const proficiency = typeof body.proficiency === "string" && LEVELS.includes(body.proficiency) ? body.proficiency : "A1";
    const goals = Array.isArray(body.goals) ? (body.goals as string[]).filter((g) => typeof g === "string").slice(0, 6) : [];
    const dailyMinutes = Math.min(60, Math.max(5, Number(body.dailyMinutes) || 15));
    const weeklyGoalDays = Math.min(7, Math.max(1, Number(body.weeklyGoalDays) || 5));
    const uiLocale = typeof body.uiLocale === "string" ? body.uiLocale.slice(0, 5) : user.uiLocale;
    const name = typeof body.name === "string" && body.name.trim().length >= 2 ? body.name.trim() : user.name;

    if (!Number.isFinite(targetLanguageId)) {
      return NextResponse.json({ ok: false, error: "Choose a target language." }, { status: 400 });
    }
    const target = await db.select().from(languages).where(eq(languages.id, targetLanguageId)).limit(1);
    if (!target.length) return NextResponse.json({ ok: false, error: "That language is not available." }, { status: 400 });

    await db
      .update(users)
      .set({ targetLanguageId, nativeLanguageId, proficiency, goals, dailyMinutes, weeklyGoalDays, uiLocale, name, onboardingComplete: true })
      .where(eq(users.id, user.id));

    const [recommended] = await db
      .select()
      .from(programs)
      .where(and(eq(programs.languageId, targetLanguageId), eq(programs.category, "general"), eq(programs.isPublished, true)))
      .orderBy(asc(programs.sortOrder))
      .limit(1);

    if (recommended) {
      await db.insert(enrollments).values({ userId: user.id, programId: recommended.id }).onConflictDoNothing();
    }

    await db.insert(notifications).values({
      userId: user.id,
      title: `Your ${target[0].name} journey is ready`,
      body: recommended
        ? `Maya enrolled you in ${recommended.title}. Your first lesson takes about 7 minutes.`
        : "Browse the programme catalogue and choose your first course.",
      kind: "system",
      href: recommended ? `/programs/${recommended.slug}` : "/programs",
    });

    await db.select({ id: challenges.id }).from(challenges).limit(1);
    await addXp(user.id, 15, "Learning profile completed", "onboarding");
    await evaluateAchievements(user.id);

    return NextResponse.json({ ok: true, redirect: "/placement", programSlug: recommended?.slug ?? null });
  } catch (error) {
    console.error("onboarding error", error);
    return NextResponse.json({ ok: false, error: "Could not save your profile. Please try again." }, { status: 500 });
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !user.targetLanguageId) return NextResponse.json({ ok: true, items: [] });
  const rows = await db
    .select({ id: exercises.id, type: exercises.type, payload: exercises.payload, points: exercises.points, level: units.level })
    .from(exercises)
    .innerJoin(lessons, eq(lessons.id, exercises.lessonId))
    .innerJoin(units, eq(units.id, lessons.unitId))
    .innerJoin(programs, eq(programs.id, units.programId))
    .where(and(eq(programs.languageId, user.targetLanguageId), eq(exercises.type, "multiple_choice"), eq(programs.isPublished, true)))
    .orderBy(asc(programs.level), asc(exercises.id))
    .limit(8);
  return NextResponse.json({ ok: true, items: rows });
}
