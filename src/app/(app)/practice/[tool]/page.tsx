import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { languages } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getDrills, getGrammarTopics, getListeningExercises, getVocabulary } from "@/lib/queries";
import { GrammarExplorer, ListeningStudio, PronunciationStudio, VocabularyLibrary } from "@/components/practice-suite";
import { CharacterBubble, EmptyState, Pill, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const TOOLS = ["vocabulary", "grammar", "pronunciation", "listening"] as const;

const COPY = {
  vocabulary: {
    eyebrow: "Vocabulary library",
    title: "Your words, remembered",
    description: "Words you save are scheduled for spaced review. Mastery grows each time you recall a word without help.",
    character: "nora",
  },
  grammar: {
    eyebrow: "Grammar library",
    title: "Structures that finally make sense",
    description: "Nora's explanations are short, contrastive and paired with the mistakes learners actually make.",
    character: "nora",
  },
  pronunciation: {
    eyebrow: "Pronunciation studio",
    title: "Train the sounds that carry",
    description: "Hear the model, record or type your attempt, and compare. Sofia gives one focus at a time.",
    character: "sofia",
  },
  listening: {
    eyebrow: "Listening practice",
    title: "Ear before eye",
    description: "Short audio from your curriculum with comprehension checks. Replay as often as you need; the transcript is available.",
    character: "sofia",
  },
} as const;

export default async function PracticePage({ params }: { params: Promise<{ tool: string }> }) {
  const user = await requireUser();
  const { tool } = await params;
  if (!TOOLS.includes(tool as (typeof TOOLS)[number])) notFound();
  const current = tool as (typeof TOOLS)[number];
  const copy = COPY[current];

  const language = user.targetLanguageId
    ? await db.select({ name: languages.name, code: languages.code }).from(languages).where(eq(languages.id, user.targetLanguageId)).limit(1)
    : [];
  const languageName = language[0]?.name ?? "your target language";

  const vocabularyItems = current === "vocabulary" ? await getVocabulary(user.id) : [];
  const grammarItems = current === "grammar" || current === "pronunciation" ? [] : [];
  void grammarItems;
  const grammarRows = current === "grammar" ? await getGrammarTopics(user.targetLanguageId ?? null) : [];
  const drillRows = current === "pronunciation" ? await getDrills(user.targetLanguageId ?? null) : [];
  const listeningRows = current === "listening" ? await getListeningExercises(user.targetLanguageId, 8) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeader eyebrow={copy.eyebrow} title={copy.title} description={copy.description} />
        <div className="flex items-center gap-2">
          <Pill tone="powder">{languageName}</Pill>
          <CharacterBubble code={copy.character} size={44} />
        </div>
      </div>

      {current === "vocabulary" && (
        <VocabularyLibrary
          languageName={languageName}
          initialItems={vocabularyItems.map((item) => ({
            id: item.id,
            term: item.term,
            translation: item.translation,
            note: item.note,
            example: item.example,
            mastery: item.mastery,
            reviewCount: item.reviewCount,
          }))}
        />
      )}

      {current === "grammar" && (
        <GrammarExplorer
          topics={grammarRows.map(({ topic, language: topicLanguage }) => ({
            id: topic.id,
            title: topic.title,
            level: topic.level,
            summary: topic.summary,
            explanation: topic.explanation,
            examples: topic.examples,
            mistakes: topic.mistakes,
            languageName: topicLanguage.name,
          }))}
        />
      )}

      {current === "pronunciation" && (
        <PronunciationStudio
          drills={drillRows.map(({ drill, language: drillLanguage }) => ({
            id: drill.id,
            phrase: drill.phrase,
            meaning: drill.meaning,
            phonetic: drill.phonetic,
            tip: drill.tip,
            level: drill.level,
            focus: drill.focus,
            languageCode: drillLanguage.code,
            languageName: drillLanguage.name,
          }))}
        />
      )}

      {current === "listening" &&
        (listeningRows.length === 0 ? (
          <EmptyState
            title="No listening sets for this language yet"
            body="Listening practice is generated from your programme's listening exercises. Choose a general programme in this language to unlock a set."
            icon="headphones"
          />
        ) : (
          <ListeningStudio
            items={listeningRows.map(({ exercise, lesson, language: itemLanguage }) => ({
              id: exercise.id,
              audioText: exercise.payload.audioText ?? exercise.payload.answer ?? "",
              options: exercise.payload.options ?? [],
              answer: exercise.payload.answer ?? "",
              explanation: exercise.explanation,
              lessonTitle: lesson.title,
              languageCode: itemLanguage.code,
              languageName: itemLanguage.name,
              level: "A1",
            }))}
          />
        ))}
    </div>
  );
}
