import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, lessons, users } from "@/db/schema";
import { characterByCode } from "@/content/characters";
import { requireUser } from "@/lib/auth";
import { getProgramDetail } from "@/lib/queries";
import { addXp } from "@/lib/gamification";
import { Button, Card, CharacterBubble, Icon, Pill, Progress, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ProgramDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  const { slug } = await params;
  const detail = await getProgramDetail(user, slug);
  if (!detail) notFound();
  const guide = characterByCode(detail.program.characterCode);

  async function enrollAndStart() {
    "use server";
    const current = await requireUser();
    const existing = await db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(and(eq(enrollments.userId, current.id), eq(enrollments.programId, detail!.program.id)))
      .limit(1);
    if (!existing.length) {
      const [firstLesson] = await db
        .select({ id: lessons.id })
        .from(lessons)
        .where(eq(lessons.unitId, detail!.units[0]?.id ?? 0))
        .limit(1);
      await db.insert(enrollments).values({ userId: current.id, programId: detail!.program.id, lastLessonId: firstLesson?.id ?? null });
      await db.update(users).set({ targetLanguageId: detail!.program.languageId }).where(eq(users.id, current.id));
      await addXp(current.id, 10, `Enrolled in ${detail!.program.title}`, "programme");
    }
    const next = detail!.nextLesson;
    redirect(next ? `/lessons/${next.id}` : `/programs/${slug}`);
  }

  const completed = detail.units.flatMap((unit) => unit.lessons).filter((lesson) => lesson.completed).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Link href="/programs" className="font-semibold hover:text-ink">
          Programmes
        </Link>
        <span>/</span>
        <span className="text-ink">{detail.program.title}</span>
      </div>

      <Card className="overflow-hidden">
        <div className="mova-hero p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone="lavender">{detail.program.level}</Pill>
              <Pill tone="powder">{detail.language.name} · {detail.language.nativeName}</Pill>
              <Pill tone="teal">Free</Pill>
              {detail.program.isFeatured && <Pill tone="coral">Featured</Pill>}
            </div>
            <CharacterBubble code={guide.code} size={48} />
          </div>
          <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink sm:text-[2.6rem]">{detail.program.title}</h1>
          <p className="mt-1 text-sm font-medium text-ink-muted">{detail.program.subtitle}</p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-soft">{detail.program.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={enrollAndStart}>
              <button type="submit" className="mova-btn mova-btn-coral">
                {detail.enrollment ? "Continue programme" : "Enrol & start"} <Icon name="arrow" className="h-4 w-4" />
              </button>
            </form>
            <Button href={`/tutor?q=${encodeURIComponent(`Give me an overview of ${detail.program.title}`)}`} variant="ghost">
              Ask the tutor about this
            </Button>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-4">
            {[
              { label: "Units", value: detail.units.length },
              { label: "Lessons", value: detail.totalLessons },
              { label: "Duration", value: `${detail.program.durationWeeks} weeks` },
              { label: "Completed", value: `${completed}/${detail.totalLessons}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-ink/8 bg-white/60 px-3 py-2">
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-ink-muted">{stat.label}</p>
                <p className="font-display text-lg text-ink">{stat.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <Progress value={detail.progressPercent} tone="teal" />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          <SectionHeader title="Your learning path" description="Every unit ends with retrieval practice. The final lesson includes an assessment and unlocks a completion certificate." />
          {detail.units.map((unit, unitIndex) => {
            const unitLessons = unit.lessons;
            const unitComplete = unitLessons.length > 0 && unitLessons.every((lesson) => lesson.completed);
            return (
              <Card key={unit.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 bg-ivory/50 px-4 py-3">
                  <div>
                    <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-lavender-deep">Unit {unitIndex + 1} · {unit.level}</p>
                    <h3 className="font-display text-lg text-ink">{unit.title}</h3>
                    <p className="text-xs text-ink-muted">{unit.description}</p>
                  </div>
                  {unitComplete ? <Pill tone="teal">Complete</Pill> : <Pill tone="powder">{unitLessons.filter((lesson) => lesson.completed).length}/{unitLessons.length}</Pill>}
                </div>
                <ul className="divide-y divide-ink/8">
                  {unitLessons.map((lesson) => (
                    <li key={lesson.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold ${lesson.completed ? "bg-teal text-white" : "bg-ivory-deep text-ink-muted"}`}>
                        {lesson.completed ? "✓" : <Icon name={lesson.kind === "assessment" ? "trophy" : lesson.kind === "speaking" ? "mic" : "book"} className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{lesson.title}</p>
                        <p className="text-[0.7rem] text-ink-muted">
                          {lesson.durationMinutes} min · {lesson.exerciseCount} exercises · +{lesson.xpReward} XP
                          {lesson.bestScore !== null ? ` · best ${lesson.bestScore}%` : ""}
                        </p>
                      </div>
                      <Link href={`/lessons/${lesson.id}`} className="mova-btn mova-btn-soft !px-3 !py-1.5 !text-[0.72rem]">
                        {lesson.completed ? "Replay" : "Start"}
                      </Link>
                    </li>
                  ))}
                  {unitLessons.length === 0 && <li className="px-4 py-4 text-xs text-ink-muted">Lessons for this unit are being authored.</li>}
                </ul>
              </Card>
            );
          })}
        </div>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Programme objectives</p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              {detail.program.objectives.map((objective) => (
                <li key={objective} className="flex gap-2">
                  <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                  {objective}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Who it is for</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{detail.program.audience}</p>
            <div className="mova-rule my-3" />
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Your guide</p>
            <div className="mt-2 flex items-start gap-2.5">
              <CharacterBubble code={guide.code} size={40} />
              <div>
                <p className="text-sm font-semibold text-ink">{guide.name} · {guide.role}</p>
                <p className="text-xs leading-relaxed text-ink-muted">{guide.teachingStyle}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4" tone="lavender">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-lavender-deep">Certificate</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
              Complete all {detail.totalLessons} lessons to unlock a MOVA completion certificate with your CEFR level, hours studied and assessment scores.
            </p>
            <div className="mt-2 flex items-center gap-2 text-[0.7rem] font-semibold text-lavender-deep">
              <Icon name="shield" className="h-4 w-4" />
              {detail.progressPercent >= 100 ? "Certificate unlocked" : `${100 - detail.progressPercent}% to go`}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
