import { NextResponse, type NextRequest } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to manage notifications." }, { status: 401 });
  let body: { action?: string; id?: number } = {};
  try {
    body = await request.json();
  } catch {
    body = { action: "read-all" };
  }
  if (body.action === "read-one" && body.id) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.id, Number(body.id)), eq(notifications.userId, user.id)));
    return NextResponse.json({ ok: true });
  }
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  return NextResponse.json({ ok: true });
}
