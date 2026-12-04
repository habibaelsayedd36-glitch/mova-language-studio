import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { exercises, lessons, units } from "@/db/schema";
import type { ExercisePayload } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getAdminProgramDetail } from "@/lib/queries";
import { Card, Icon, Pill, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const EXERCISE_TYPES = [
  "multiple_choice",
  "fill_blank",
  "translation",
  "sentence_building",
  "listening",
  "audio_recognition",
  "dictation",
  "grammar",
  "reading_comprehension",
  "vocabulary_flashcard",
  "speaking",
  "pronunciation",
  "timed_challenge",
];

const CHOICE_TYPES = ["multiple_choice", "listening", "audio_recognition", "timed_challenge", "reading_comprehension", "grammar"];

export default async function AdminProgramDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const programId = Number(id);
  if (!Number.isFinite(programId)) notFound();
  const detail = await getAdminProgramDetail(programId);
  if (!detail) notFound();

  async function addUnit(formData: FormData) {
    "use server";
    await requireAdmin();
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const level = String(formData.get("level") ?? "A1");
    if (!title || !description) return;
    const existing = await db.select({ id: units.id }).from(units).where(eq(units.programId, programId));
    await db.insert(units).values({ programId, title, description, objective: description, level, sortOrder: existing.length });
    revalidatePath(`/admin/program/${programId}`);
    revalidatePath("/programs");
  }

  async function addLesson(formData: FormData) {
    "use server";
    await requireAdmin();
    const unitId = Number(formData.get("unitId"));
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const kind = String(formData.get("kind") ?? "core");
    if (!Number.isFinite(unitId) || !title || !description) return;
    const existing = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.unitId, unitId));
    await db.insert(lessons).values({ unitId, title, description, kind, sortOrder: existing.length, xpReward: kind === "assessment" ? 40 : 25 });
    revalidatePath(`/admin/program/${programId}`);
  }

  async function addExercise(formData: FormData) {
    "use server";
    await requireAdmin();
    const lessonId = Number(formData.get("lessonId"));
    const type = String(formData.get("type") ?? "multiple_choice");
    const prompt = String(formData.get("prompt") ?? "").trim();
    const instructions = String(formData.get("instructions") ?? "").trim();
    const answer = String(formData.get("answer") ?? "").trim();
    const explanation = String(formData.get("explanation") ?? "").trim();
    const optionsRaw = String(formData.get("options") ?? "").trim();
    const acceptedRaw = String(formData.get("accepted") ?? "").trim();
    if (!Number.isFinite(lessonId) || !prompt || !EXERCISE_TYPES.includes(type)) return;

    const payload: ExercisePayload = {};
    if (CHOICE_TYPES.includes(type)) {
      const optionTexts = optionsRaw.split("|").map((option) => option.trim()).filter(Boolean);
      payload.options = (optionTexts.length ? optionTexts : [answer, "Option B", "Option C"]).map((text, index) => ({ id: `opt-${index + 1}`, text }));
      payload.answer = answer || optionTexts[0] || "";
    } else if (type === "sentence_building") {
      payload.answer = answer;
      payload.tokens = answer.split(/\s+/).reverse();
    } else if (type === "speaking" || type === "conversation_simulation") {
      payload.minWords = Math.max(3, Number(formData.get("minWords")) || 6);
      payload.hint = instructions || undefined;
    } else if (type === "vocabulary_flashcard") {
      payload.flashcard = { front: answer, back: String(formData.get("meaning") ?? explanation) };
      payload.selfAssess = true;
    } else if (type === "pronunciation") {
      payload.audioText = answer;
      payload.answer = answer;
    } else {
      payload.answer = answer;
      payload.accepted = acceptedRaw ? acceptedRaw.split("|").map((item) => item.trim()).filter(Boolean) : [answer];
    }

    const existing = await db.select({ id: exercises.id }).from(exercises).where(eq(exercises.lessonId, lessonId));
    await db.insert(exercises).values({
      lessonId,
      type,
      prompt,
      instructions: instructions || null,
      payload,
      explanation: explanation || null,
      points: 10,
      sortOrder: existing.length,
    });
    revalidatePath(`/admin/program/${programId}`);
  }

  async function deleteLesson(formData: FormData) {
    "use server";
    await requireAdmin();
    const lessonId = Number(formData.get("lessonId"));
    if (!Number.isFinite(lessonId)) return;
    await db.delete(lessons).where(eq(lessons.id, lessonId));
    revalidatePath(`/admin/program/${programId}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Link href="/admin/programs" className="font-semibold hover:text-ink">Programmes</Link>
        <span>/</span>
        <span className="text-ink">{detail.program.title}</span>
      </div>
      <SectionHeader
        eyebrow="Admin · curriculum editor"
        title={detail.program.title}
        description={`${detail.program.level} · ${detail.units.length} units. Exercises are saved as typed payloads and graded server-side.`}
        action={<Pill tone={detail.program.isPublished ? "teal" : "powder"}>{detail.program.isPublished ? "Published" : "Draft"}</Pill>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {detail.units.map((unit) => (
            <Card key={unit.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 bg-ivory/50 px-4 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink">{unit.title}</p>
                  <p className="text-[0.68rem] text-ink-muted">{unit.level} · {unit.description}</p>
                </div>
                <Pill tone="powder">{unit.lessons.length} lessons</Pill>
              </div>
              <ul className="divide-y divide-ink/8">
                {unit.lessons.map((lesson) => (
                  <li key={lesson.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{lesson.title}</p>
                      <p className="text-[0.68rem] text-ink-muted">{lesson.kind} · {lesson.exerciseCount} exercises · {lesson.xpReward} XP</p>
                    </div>
                    <Link href={`/lessons/${lesson.id}`} className="mova-btn mova-btn-ghost !px-2.5 !py-1 !text-[0.68rem]">Preview</Link>
                    <form action={deleteLesson}>
                      <input type="hidden" name="lessonId" value={lesson.id} />
                      <button type="submit" className="mova-btn mova-btn-ghost !px-2.5 !py-1 !text-[0.68rem] !text-coral">Delete</button>
                    </form>
                    <form action={addExercise} className="mt-1 w-full space-y-1.5 rounded-lg border border-dashed border-ink/15 bg-ivory/40 p-2">
                      <input type="hidden" name="lessonId" value={lesson.id} />
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        <input className="mova-input !py-1.5 !text-xs" name="prompt" placeholder="Exercise prompt" required />
                        <select className="mova-input !py-1.5 !text-xs" name="type" defaultValue="multiple_choice">
                          {EXERCISE_TYPES.map((type) => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                        <input className="mova-input !py-1.5 !text-xs" name="answer" placeholder="Correct answer (or flashcard front)" required />
                        <input className="mova-input !py-1.5 !text-xs" name="options" placeholder="Choice options separated by |" />
                        <input className="mova-input !py-1.5 !text-xs" name="accepted" placeholder="Accepted alternatives separated by |" />
                        <input className="mova-input !py-1.5 !text-xs" name="instructions" placeholder="Instructions" />
                        <input className="mova-input !py-1.5 !text-xs sm:col-span-2" name="explanation" placeholder="Explanation shown after checking" />
                      </div>
                      <button type="submit" className="mova-btn mova-btn-soft !px-2.5 !py-1 !text-[0.68rem]">
                        <Icon name="plus" className="h-3 w-3" /> Add exercise
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
              <form action={addLesson} className="flex flex-wrap items-end gap-1.5 border-t border-ink/8 bg-ivory/40 px-4 py-2.5">
                <input type="hidden" name="unitId" value={unit.id} />
                <input className="mova-input !py-1.5 !text-xs" name="title" placeholder="New lesson title" required />
                <input className="mova-input !py-1.5 !text-xs" name="description" placeholder="Short description" required />
                <select className="mova-input !w-auto !py-1.5 !text-xs" name="kind" defaultValue="core">
                  {["core", "practice", "grammar", "speaking", "assessment", "revision"].map((kind) => (
                    <option key={kind} value={kind}>{kind}</option>
                  ))}
                </select>
                <button type="submit" className="mova-btn mova-btn-primary !px-2.5 !py-1.5 !text-[0.7rem]">Add lesson</button>
              </form>
            </Card>
          ))}
          {detail.units.length === 0 && <Card className="p-4 text-sm text-ink-muted">No units yet. Create the first unit to start building the path.</Card>}
        </div>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Add unit</p>
            <form action={addUnit} className="mt-2 space-y-2">
              <label className="block">
                <span className="mova-label">Unit title</span>
                <input className="mova-input" name="title" required placeholder="Unit 4 · At the market" />
              </label>
              <label className="block">
                <span className="mova-label">Description</span>
                <textarea className="mova-input min-h-16" name="description" required placeholder="What this unit covers…" />
              </label>
              <label className="block">
                <span className="mova-label">Level</span>
                <select className="mova-input" name="level" defaultValue={detail.program.level}>
                  {["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="mova-btn mova-btn-primary w-full !py-2 !text-[0.8rem]">Add unit</button>
            </form>
          </Card>
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Editor notes</p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              <li>• Choice exercise answers must exactly match one option.</li>
              <li>• Typed answers accept alternatives separated by “|”.</li>
              <li>• Sentence building reverses the answer tokens automatically.</li>
              <li>• New exercises append to the end of the lesson.</li>
              <li>• All content is stored in PostgreSQL — nothing is hardcoded in the client.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
