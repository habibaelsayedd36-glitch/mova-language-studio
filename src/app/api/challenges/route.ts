import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { challengeSubmissions, challenges } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { addXp, evaluateAchievements, recordActivity } from "@/lib/gamification";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to join the challenge." }, { status: 401 });
  let body: { challengeId?: number; answers?: number[] } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid submission." }, { status: 400 });
  }
  const challengeId = Number(body.challengeId);
  const answers = Array.isArray(body.answers) ? body.answers.map((value) => Number(value)) : [];
  if (!Number.isFinite(challengeId)) return NextResponse.json({ ok: false, error: "Unknown challenge." }, { status: 400 });

  const [challenge] = await db.select().from(challenges).where(eq(challenges.id, challengeId)).limit(1);
  if (!challenge) return NextResponse.json({ ok: false, error: "Challenge not found." }, { status: 404 });

  const graded = challenge.questions.map((question, index) => ({
    index,
    correct: answers[index] === question.answerIndex,
    answerIndex: question.answerIndex,
    explanation: question.explanation,
  }));
  const correctCount = graded.filter((entry) => entry.correct).length;
  const totalCount = challenge.questions.length || 1;
  const score = Math.round((correctCount / totalCount) * 100);
  const xpEarned = Math.max(5, Math.round(challenge.xpReward * (correctCount / totalCount)));

  await db.insert(challengeSubmissions).values({
    userId: user.id,
    challengeId,
    score,
    correctCount,
    totalCount,
    xpEarned,
  });
  await addXp(user.id, xpEarned, `Challenge: ${challenge.title}`, "challenge");
  await recordActivity(user.id);
  const unlocked = await evaluateAchievements(user.id);

  return NextResponse.json({ ok: true, score, correctCount, totalCount, xpEarned, graded, unlocked });
}
