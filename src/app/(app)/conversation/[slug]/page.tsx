import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiConversations, aiMessages, languages, scenarios } from "@/db/schema";
import { characterByCode } from "@/content/characters";
import { languagePacks } from "@/content/lexicon";
import { getAiStatus } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { ConversationRoom } from "@/components/conversation-room";
import { Icon } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  const { slug } = await params;
  const [scenario] = await db.select().from(scenarios).where(eq(scenarios.slug, slug)).limit(1);
  if (!scenario) notFound();

  const languageRows = user.targetLanguageId
    ? await db.select({ code: languages.code, name: languages.name }).from(languages).where(eq(languages.id, user.targetLanguageId)).limit(1)
    : [];
  const language = languageRows[0];
  const pack = language ? languagePacks[language.code] : undefined;
  const phrases = pack
    ? pack[0].words
        .filter((word) =>
          scenario.vocabFocus.some((focus) => word.meaning.toLowerCase().includes(focus.toLowerCase()) || focus.toLowerCase().includes(word.meaning.toLowerCase())),
        )
        .slice(0, 4)
        .map((word) => ({ target: word.term, meaning: word.meaning }))
    : scenario.phrases;
  const fallbackPhrases = phrases.length ? phrases : pack ? pack[0].words.slice(0, 4).map((word) => ({ target: word.term, meaning: word.meaning })) : scenario.phrases;

  const [conversation] = await db
    .select()
    .from(aiConversations)
    .where(and(eq(aiConversations.userId, user.id), eq(aiConversations.kind, "scenario"), eq(aiConversations.scenarioId, scenario.id)))
    .orderBy(desc(aiConversations.updatedAt))
    .limit(1);

  const messages = conversation
    ? await db.select().from(aiMessages).where(eq(aiMessages.conversationId, conversation.id)).orderBy(asc(aiMessages.id))
    : [];

  const persona = characterByCode(scenario.personaCode);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <Link href="/conversation" className="font-semibold hover:text-ink">
            Conversation practice
          </Link>
          <span>/</span>
          <span className="text-ink">{scenario.title}</span>
        </div>
        <Link href="/conversation" className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink">
          <Icon name="grid" className="h-4 w-4" /> All scenarios
        </Link>
      </div>

      <div className="mova-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-lavender-deep">Scenario · {scenario.level}</p>
            <h1 className="mt-1 font-display text-2xl text-ink">{scenario.title}</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-soft">{scenario.description}</p>
          </div>
          <div className="rounded-xl border border-ink/8 bg-ivory/60 px-3 py-2 text-xs text-ink-soft">
            <p className="font-semibold text-ink">Partner: {persona.name}</p>
            <p>{persona.role}</p>
          </div>
        </div>
      </div>

      <ConversationRoom
        scenario={{
          id: scenario.id,
          title: scenario.title,
          description: scenario.description,
          setting: scenario.setting,
          goal: scenario.goal,
          openingLine: scenario.openingLine,
          personaCode: scenario.personaCode,
          personaName: persona.name,
          personaRole: persona.role,
          level: scenario.level,
          vocabFocus: scenario.vocabFocus,
          phrases: scenario.phrases,
        }}
        initialConversationId={conversation?.id ?? null}
        initialMessages={messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          provider: message.provider,
          feedback: message.feedback,
        }))}
        status={getAiStatus()}
        languageName={language?.name ?? "your target language"}
        phrases={fallbackPhrases}
      />
    </div>
  );
}
