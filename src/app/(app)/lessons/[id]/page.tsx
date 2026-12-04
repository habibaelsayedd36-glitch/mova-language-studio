import { notFound } from "next/navigation";
import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { exercises, languages, lessons, programs, units } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getProgramDetail } from "@/lib/queries";
import { LessonPlayer } from "@/components/lesson-player";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const lessonId = Number(id);
  if (!Number.isFinite(lessonId)) notFound();

  const [row] = await db
    .select({ lesson: lessons, unit: units, program: programs, language: languages })
    .from(lessons)
    .innerJoin(units, eq(units.id, lessons.unitId))
    .innerJoin(programs, eq(programs.id, units.programId))
    .innerJoin(languages, eq(languages.id, programs.languageId))
    .where(eq(lessons.id, lessonId))
    .limit(1);
  if (!row) notFound();

  const items = await db
    .select()
    .from(exercises)
    .where(eq(exercises.lessonId, lessonId))
    .orderBy(asc(exercises.sortOrder), asc(exercises.id));

  const siblings = await db
    .select({ id: lessons.id, sortOrder: lessons.sortOrder })
    .from(lessons)
    .where(eq(lessons.unitId, row.unit.id))
    .orderBy(asc(lessons.sortOrder));
  const currentIndex = siblings.findIndex((sibling) => sibling.id === lessonId);
  const nextInUnit = siblings[currentIndex + 1] ?? null;

  let nextLessonId = nextInUnit?.id ?? null;
  if (!nextLessonId) {
    const [nextUnit] = await db
      .select({ id: units.id })
      .from(units)
      .where(and(eq(units.programId, row.program.id), gt(units.sortOrder, row.unit.sortOrder)))
      .orderBy(asc(units.sortOrder))
      .limit(1);
    if (nextUnit) {
      const [firstLesson] = await db
        .select({ id: lessons.id })
        .from(lessons)
        .where(eq(lessons.unitId, nextUnit.id))
        .orderBy(asc(lessons.sortOrder))
        .limit(1);
      nextLessonId = firstLesson?.id ?? null;
    }
  }

  const detail = await getProgramDetail(user, row.program.slug);
  const nextLesson = nextLessonId ? await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.id, nextLessonId)).limit(1) : [];

  return (
    <div className="mx-auto max-w-3xl">
      <LessonPlayer
        lesson={{
          id: row.lesson.id,
          title: row.lesson.title,
          description: row.lesson.description,
          xpReward: row.lesson.xpReward,
          characterCode: row.lesson.characterCode,
        }}
        exercises={items.map((exercise) => ({
          id: exercise.id,
          type: exercise.type,
          prompt: exercise.prompt,
          instructions: exercise.instructions,
          payload: exercise.payload,
          points: exercise.points,
          explanation: exercise.explanation,
        }))}
        nextLessonId={nextLesson[0]?.id ?? null}
        backHref={`/programs/${row.program.slug}`}
        backLabel={row.program.title}
        languageCode={row.language.code}
        languageName={row.language.name}
      />
      {detail && (
        <p className="mt-3 text-center text-[0.7rem] text-ink-muted">
          {row.unit.title} · {row.program.title}
        </p>
      )}
    </div>
  );
}
