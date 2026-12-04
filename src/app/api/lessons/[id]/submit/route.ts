import { NextResponse, type NextRequest } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { answers as answerTable, enrollments, exercises, lessonAttempts, lessons, units, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { gradeExercise, type GradedAnswer } from "@/lib/grading";
import { addXp, ensureDailyNotifications, evaluateAchievements, recordActivity } from "@/lib/gamification";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to save your progress." }, { status: 401 });
  const { id } = await params;
  const lessonId = Number(id);
  if (!Number.isFinite(lessonId)) return NextResponse.json({ ok: false, error: "Unknown lesson." }, { status: 404 });

  let body: { answers?: { exerciseId: number; response: unknown }[]; durationSeconds?: number } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid submission." }, { status: 400 });
  }

  try {
    const [lessonRow] = await db
      .select({ lesson: lessons, unit: units })
      .from(lessons)
      .innerJoin(units, eq(units.id, lessons.unitId))
      .where(eq(lessons.id, lessonId))
      .limit(1);
    if (!lessonRow) return NextResponse.json({ ok: false, error: "Lesson not found." }, { status: 404 });

    const lessonExercises = await db
      .select()
      .from(exercises)
      .where(eq(exercises.lessonId, lessonId))
      .orderBy(asc(exercises.sortOrder), asc(exercises.id));
    if (!lessonExercises.length) return NextResponse.json({ ok: false, error: "This lesson has no exercises yet." }, { status: 400 });

    const submitted = Array.isArray(body.answers) ? body.answers : [];
    const graded: GradedAnswer[] = lessonExercises.map((exercise) => {
      const record = submitted.find((entry) => Number(entry.exerciseId) === exercise.id);
      return gradeExercise(exercise, record?.response);
    });

    const correctCount = graded.filter((entry) => entry.isCorrect).length;
    const totalCount = graded.length;
    const score = Math.round((correctCount / totalCount) * 100);
    const perfect = correctCount === totalCount;
    const xpEarned = Math.round(lessonRow.lesson.xpReward * (0.5 + 0.5 * (correctCount / totalCount))) + (perfect ? 10 : 0);

    const [attempt] = await db
      .insert(lessonAttempts)
      .values({
        userId: user.id,
        lessonId,
        score,
        correctCount,
        totalCount,
        xpEarned,
        durationSeconds: Math.min(7200, Math.max(0, Number(body.durationSeconds) || 0)),
        completed: true,
      })
      .returning({ id: lessonAttempts.id });

    const answerRows = graded.map((entry) => {
      const record = submitted.find((sub) => Number(sub.exerciseId) === entry.exerciseId);
      return {
        attemptId: attempt.id,
        exerciseId: entry.exerciseId,
        response: record?.response ?? null,
        isCorrect: entry.isCorrect,
      };
    });
    if (answerRows.length) await db.insert(answerTable).values(answerRows);

    await addXp(user.id, xpEarned, lessonRow.lesson.title, "lesson");
    const streak = await recordActivity(user.id);

    const [enrollment] = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.userId, user.id), eq(enrollments.programId, lessonRow.unit.programId)))
      .limit(1);

    if (enrollment) {
      const [totals] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(lessons)
        .innerJoin(units, eq(units.id, lessons.unitId))
        .where(eq(units.programId, lessonRow.unit.programId));
      const [completed] = await db
        .select({ count: sql<number>`count(distinct ${lessonAttempts.lessonId})::int` })
        .from(lessonAttempts)
        .innerJoin(lessons, eq(lessons.id, lessonAttempts.lessonId))
        .innerJoin(units, eq(units.id, lessons.unitId))
        .where(and(eq(lessonAttempts.userId, user.id), eq(units.programId, lessonRow.unit.programId)));
      const percent = totals.total ? Math.min(100, Math.round(((completed.count ?? 0) / totals.total) * 100)) : 0;
      await db
        .update(enrollments)
        .set({ progressPercent: percent, lastLessonId: lessonId, completedAt: percent >= 100 ? new Date() : null })
        .where(eq(enrollments.id, enrollment.id));
    }

    const unlocked = await evaluateAchievements(user.id);
    await ensureDailyNotifications(user);
    const [fresh] = await db.select({ xp: users.xp }).from(users).where(eq(users.id, user.id)).limit(1);

    return NextResponse.json({
      ok: true,
      attemptId: attempt.id,
      score,
      correctCount,
      totalCount,
      xpEarned,
      perfect,
      streak: streak.streak,
      xp: fresh?.xp ?? user.xp + xpEarned,
      graded,
      unlocked,
    });
  } catch (error) {
    console.error("lesson submit error", error);
    return NextResponse.json({ ok: false, error: "Could not save this lesson. Please try again." }, { status: 500 });
  }
}
