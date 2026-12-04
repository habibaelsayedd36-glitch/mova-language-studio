import { eq } from "drizzle-orm";
import { db } from "@/db";
import { languages } from "@/db/schema";
import { getAiStatus } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { getConversation, getRecentConversations } from "@/lib/queries";
import { TutorChat } from "@/components/tutor-chat";
import { SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TutorPage({ searchParams }: { searchParams: Promise<{ c?: string; new?: string; q?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const status = getAiStatus();
  const recent = await getRecentConversations(user.id, "tutor");
  const requestedId = Number(params.c);
  const conversationId = params.new ? null : Number.isFinite(requestedId) && requestedId > 0 ? requestedId : recent[0]?.id ?? null;
  const data = conversationId ? await getConversation(user.id, conversationId) : null;
  const language = user.targetLanguageId
    ? await db.select({ name: languages.name }).from(languages).where(eq(languages.id, user.targetLanguageId)).limit(1)
    : [];

  return (
    <div className="space-y-4">
      <SectionHeader
        eyebrow="AI Tutor"
        title="MOVA Coach"
        description="Grammar explanations, sentence corrections, translations from your curriculum and a study plan that fits your level. Every message is saved to your conversation history."
      />
      <TutorChat
        initialConversationId={data?.conversation.id ?? null}
        conversations={recent.map((conversation) => ({
          id: conversation.id,
          title: conversation.title,
          updatedAt: conversation.updatedAt.toISOString(),
        }))}
        initialMessages={(data?.messages ?? []).map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          provider: message.provider,
          feedback: message.feedback,
        }))}
        status={status}
        level={user.proficiency}
        languageName={language[0]?.name ?? "your target language"}
        learnerName={user.name.split(" ")[0]}
        initialInput={params.q ?? ""}
      />
    </div>
  );
}
