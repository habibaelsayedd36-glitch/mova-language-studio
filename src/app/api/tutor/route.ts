import { NextResponse, type NextRequest } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiConversations, aiMessages, aiUsage, languages, notifications, scenarios } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { generateReply, getAiStatus, type TutorFeedback } from "@/lib/ai";
import { addXp, recordActivity } from "@/lib/gamification";
import { characterByCode } from "@/content/characters";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to use the AI Tutor." }, { status: 401 });

  let body: { message?: unknown; conversationId?: unknown; scenarioId?: unknown; mode?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
  if (!message) return NextResponse.json({ ok: false, error: "Write a message first." }, { status: 400 });
  const mode = body.mode === "scenario" ? "scenario" : "tutor";

  try {
    let conversationId = Number(body.conversationId) || 0;
    let scenarioId = Number(body.scenarioId) || 0;

    if (conversationId) {
      const [existing] = await db
        .select()
        .from(aiConversations)
        .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, user.id)))
        .limit(1);
      if (!existing) return NextResponse.json({ ok: false, error: "Conversation not found." }, { status: 404 });
      scenarioId = existing.scenarioId ?? scenarioId;
    } else {
      const title = mode === "scenario" ? "Conversation practice" : message.slice(0, 60);
      const [created] = await db
        .insert(aiConversations)
        .values({
          userId: user.id,
          kind: mode,
          title,
          level: user.proficiency,
          scenarioId: scenarioId || null,
        })
        .returning({ id: aiConversations.id });
      conversationId = created.id;
    }

    const historyRows = await db
      .select({ role: aiMessages.role, content: aiMessages.content })
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, conversationId))
      .orderBy(asc(aiMessages.id));

    await db.insert(aiMessages).values({ conversationId, role: "user", content: message, provider: "user" });

    let scenarioContext: Parameters<typeof generateReply>[0]["scenario"] | undefined;
    let persona = "adam";
    if (mode === "scenario" && scenarioId) {
      const [scenario] = await db.select().from(scenarios).where(eq(scenarios.id, scenarioId)).limit(1);
      if (scenario) {
        persona = scenario.personaCode;
        scenarioContext = {
          title: scenario.title,
          setting: scenario.setting,
          goal: scenario.goal,
          turns: scenario.turns,
          persona: characterByCode(scenario.personaCode).name,
          turnIndex: Math.max(0, Math.floor(historyRows.filter((row) => row.role === "user").length)),
        };
      }
    }

    const languageRows = user.targetLanguageId
      ? await db.select({ code: languages.code }).from(languages).where(eq(languages.id, user.targetLanguageId)).limit(1)
      : [];

    const reply = await generateReply({
      message,
      level: user.proficiency,
      targetLanguage: languageRows[0]?.code ?? null,
      userName: user.name.split(" ")[0],
      history: historyRows,
      mode,
      scenario: scenarioContext,
    });

    const [assistantMessage] = await db
      .insert(aiMessages)
      .values({
        conversationId,
        role: "assistant",
        content: reply.content,
        provider: reply.provider,
        feedback: reply.feedback,
      })
      .returning({ id: aiMessages.id });

    await db.update(aiConversations).set({ updatedAt: new Date() }).where(eq(aiConversations.id, conversationId));
    await db.insert(aiUsage).values({
      userId: user.id,
      route: mode,
      provider: reply.provider,
      model: reply.model,
      tokens: reply.tokens,
      latencyMs: reply.latencyMs,
      ok: true,
    });

    await addXp(user.id, mode === "scenario" ? 4 : 2, mode === "scenario" ? "Conversation practice" : "AI Tutor practice", "ai");
    await recordActivity(user.id);

    if (mode === "scenario" && historyRows.filter((row) => row.role === "user").length === 0) {
      await db.insert(notifications).values({
        userId: user.id,
        title: "Conversation practice started",
        body: "Adam noted your first turn. Complete four turns for richer feedback.",
        kind: "conversation",
        href: scenarioId ? `/conversation` : "/conversation",
      });
    }

    return NextResponse.json({
      ok: true,
      conversationId,
      message: {
        id: assistantMessage.id,
        role: "assistant",
        content: reply.content,
        provider: reply.provider,
        feedback: reply.feedback as TutorFeedback,
      },
      persona,
      status: getAiStatus(),
    });
  } catch (error) {
    console.error("tutor error", error);
    return NextResponse.json({ ok: false, error: "The tutor is unavailable right now. Please retry." }, { status: 500 });
  }
}
