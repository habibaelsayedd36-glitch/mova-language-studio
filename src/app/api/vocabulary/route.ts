import { NextResponse, type NextRequest } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { vocabulary } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { addXp, evaluateAchievements } from "@/lib/gamification";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to save vocabulary." }, { status: 401 });
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const term = typeof body.term === "string" ? body.term.trim().slice(0, 200) : "";
  const translation = typeof body.translation === "string" ? body.translation.trim().slice(0, 240) : "";
  if (!term || !translation) return NextResponse.json({ ok: false, error: "Add both the word and its meaning." }, { status: 400 });
  if (!user.targetLanguageId) return NextResponse.json({ ok: false, error: "Choose a target language first." }, { status: 400 });

  const [existing] = await db
    .select({ id: vocabulary.id })
    .from(vocabulary)
    .where(and(eq(vocabulary.userId, user.id), eq(vocabulary.term, term)))
    .limit(1);
  if (existing) return NextResponse.json({ ok: false, error: "That word is already in your library." }, { status: 409 });

  const [created] = await db
    .insert(vocabulary)
    .values({
      userId: user.id,
      languageId: user.targetLanguageId,
      term,
      translation,
      note: typeof body.note === "string" ? body.note.slice(0, 400) : null,
      example: typeof body.example === "string" ? body.example.slice(0, 300) : null,
      nextReviewAt: new Date(Date.now() + 86400000),
    })
    .returning();
  await addXp(user.id, 3, `Saved vocabulary: ${term}`, "vocabulary");
  const unlocked = await evaluateAchievements(user.id);
  return NextResponse.json({ ok: true, item: created, unlocked });
}

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to update vocabulary." }, { status: 401 });
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const id = Number(body.id);
  if (!Number.isFinite(id)) return NextResponse.json({ ok: false, error: "Unknown word." }, { status: 400 });
  const knew = body.knew === true;
  const mastery = Math.max(0, Math.min(5, Number(body.mastery) || 0));
  const [updated] = await db
    .update(vocabulary)
    .set({
      mastery: knew ? Math.min(5, mastery + 1) : 0,
      reviewCount: sql`${vocabulary.reviewCount} + 1`,
      nextReviewAt: new Date(Date.now() + (knew ? Math.max(1, mastery) : 0.25) * 86400000),
    })
    .where(and(eq(vocabulary.id, id), eq(vocabulary.userId, user.id)))
    .returning();
  if (!updated) return NextResponse.json({ ok: false, error: "Word not found." }, { status: 404 });
  await addXp(user.id, 1, "Vocabulary review", "vocabulary");
  return NextResponse.json({ ok: true, item: updated });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to update vocabulary." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isFinite(id)) return NextResponse.json({ ok: false, error: "Unknown word." }, { status: 400 });
  await db.delete(vocabulary).where(and(eq(vocabulary.id, id), eq(vocabulary.userId, user.id)));
  return NextResponse.json({ ok: true });
}
