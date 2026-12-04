import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { achievements, aiUsage, grammarTopics, languages, programs, users } from "@/db/schema";
import { getAiStatus } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { getAdminPrograms, getAdminUsers } from "@/lib/queries";
import { Card, Icon, Pill, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const SECTIONS = ["programs", "content", "users", "ai"] as const;

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  await requireAdmin();
  const { section } = await params;
  if (!SECTIONS.includes(section as (typeof SECTIONS)[number])) notFound();
  const current = section as (typeof SECTIONS)[number];

  if (current === "programs") return <ProgramsAdmin />;
  if (current === "content") return <ContentAdmin />;
  if (current === "users") return <UsersAdmin />;
  return <AiAdmin />;
}

async function ProgramsAdmin() {
  const rows = await getAdminPrograms();
  const languageRows = await db.select().from(languages).orderBy(asc(languages.sortOrder));

  async function createProgram(formData: FormData) {
    "use server";
    await requireAdmin();
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const languageId = Number(formData.get("languageId"));
    const level = String(formData.get("level") ?? "A1");
    const category = String(formData.get("category") ?? "general");
    if (title.length < 3 || description.length < 10 || !Number.isFinite(languageId)) return;
    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60);
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
    await db.insert(programs).values({
      slug,
      title,
      subtitle: "New MOVA programme",
      description,
      category,
      level: ["A1", "A2", "B1", "B2", "C1", "C2"].includes(level) ? level : "A1",
      languageId,
      objectives: [],
      isPublished: false,
      sortOrder: 100,
    });
    revalidatePath("/admin/programs");
    revalidatePath("/programs");
  }

  async function togglePublish(formData: FormData) {
    "use server";
    await requireAdmin();
    const id = Number(formData.get("id"));
    const published = formData.get("published") === "1";
    if (!Number.isFinite(id)) return;
    await db.update(programs).set({ isPublished: !published }).where(eq(programs.id, id));
    revalidatePath("/admin/programs");
    revalidatePath("/programs");
  }

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Admin · programmes" title="Courses and curriculum" description="Create programmes, review structure and publish when content is ready." />
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-ink/8 bg-ivory/50 px-4 py-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">All programmes ({rows.length})</div>
          <ul className="divide-y divide-ink/8">
            {rows.map(({ program, language, unitCount, lessonCount, exerciseCount }) => (
              <li key={program.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{program.title}</p>
                  <p className="text-[0.68rem] text-ink-muted">
                    {language.name} · {program.level} · {unitCount} units · {lessonCount} lessons · {exerciseCount} exercises
                  </p>
                </div>
                <Pill tone={program.isPublished ? "teal" : "powder"}>{program.isPublished ? "Published" : "Draft"}</Pill>
                <Link href={`/admin/program/${program.id}`} className="mova-btn mova-btn-ghost !px-2.5 !py-1.5 !text-[0.7rem]">
                  Manage
                </Link>
                <form action={togglePublish}>
                  <input type="hidden" name="id" value={program.id} />
                  <input type="hidden" name="published" value={program.isPublished ? "1" : "0"} />
                  <button type="submit" className="mova-btn mova-btn-soft !px-2.5 !py-1.5 !text-[0.7rem]">
                    {program.isPublished ? "Unpublish" : "Publish"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Create programme</p>
          <form action={createProgram} className="mt-2 space-y-2">
            <label className="block">
              <span className="mova-label">Title</span>
              <input className="mova-input" name="title" required minLength={3} placeholder="Italian for Opera Lovers" />
            </label>
            <label className="block">
              <span className="mova-label">Description</span>
              <textarea className="mova-input min-h-20" name="description" required minLength={10} placeholder="What the learner will achieve…" />
            </label>
            <label className="block">
              <span className="mova-label">Language</span>
              <select className="mova-input" name="languageId" required>
                {languageRows.map((language) => (
                  <option key={language.id} value={language.id}>{language.name}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mova-label">Level</span>
                <select className="mova-input" name="level" defaultValue="A1">
                  {["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mova-label">Category</span>
                <select className="mova-input" name="category" defaultValue="general">
                  {["general", "grammar", "vocabulary", "speaking", "english", "exam"].map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" className="mova-btn mova-btn-primary w-full !py-2 !text-[0.82rem]">
              <Icon name="plus" className="h-4 w-4" /> Create draft
            </button>
          </form>
          <p className="mt-2 text-[0.68rem] leading-relaxed text-ink-muted">Drafts are created unpublished. Add units, lessons and exercises, then publish.</p>
        </Card>
      </div>
    </div>
  );
}

async function ContentAdmin() {
  const grammar = await db.select({ topic: grammarTopics, language: languages }).from(grammarTopics).innerJoin(languages, eq(languages.id, grammarTopics.languageId)).orderBy(asc(grammarTopics.id)).limit(40);
  const achievementRows = await db.select().from(achievements).orderBy(asc(achievements.sortOrder));

  async function createAchievement(formData: FormData) {
    "use server";
    await requireAdmin();
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const metric = String(formData.get("metric") ?? "lessons");
    const threshold = Math.max(1, Number(formData.get("threshold")) || 1);
    const xpReward = Math.max(5, Number(formData.get("xpReward")) || 25);
    if (!title || !description) return;
    const code = title.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40) + `_${Date.now().toString(36).slice(-3)}`;
    await db.insert(achievements).values({ code, title, description, metric, threshold, xpReward, category: metric });
    revalidatePath("/admin/content");
    revalidatePath("/progress/achievements");
  }

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Admin · content" title="Grammar and achievements" description="Curriculum exercise content lives with its lesson editor. This panel manages the grammar library and reward definitions." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-ink/8 bg-ivory/50 px-4 py-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Grammar library ({grammar.length})</div>
          <ul className="max-h-96 divide-y divide-ink/8 overflow-y-auto">
            {grammar.map(({ topic, language }) => (
              <li key={topic.id} className="px-4 py-2.5">
                <p className="text-sm font-medium text-ink">{topic.title}</p>
                <p className="text-[0.68rem] text-ink-muted">{language.name} · {topic.level} · {topic.examples.length} examples · {topic.mistakes.length} common mistakes</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Achievements ({achievementRows.length})</p>
          <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto">
            {achievementRows.map((achievement) => (
              <li key={achievement.id} className="flex items-center justify-between gap-2 rounded-lg border border-ink/8 bg-ivory/60 px-2.5 py-1.5 text-xs">
                <span className="min-w-0 truncate text-ink">{achievement.title}</span>
                <span className="shrink-0 text-ink-muted">{achievement.metric} ≥ {achievement.threshold}</span>
              </li>
            ))}
          </ul>
          <form action={createAchievement} className="mt-3 space-y-2 border-t border-ink/8 pt-3">
            <label className="block">
              <span className="mova-label">New achievement title</span>
              <input className="mova-input" name="title" required placeholder="Weekend Warrior" />
            </label>
            <label className="block">
              <span className="mova-label">Description</span>
              <input className="mova-input" name="description" required placeholder="Complete two lessons on a weekend" />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="mova-label">Metric</span>
                <select className="mova-input" name="metric" defaultValue="lessons">
                  {["lessons", "words", "streak", "xp", "challenges", "conversations", "perfect"].map((metric) => (
                    <option key={metric} value={metric}>{metric}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mova-label">Threshold</span>
                <input className="mova-input" type="number" name="threshold" min={1} defaultValue={1} />
              </label>
              <label className="block">
                <span className="mova-label">XP</span>
                <input className="mova-input" type="number" name="xpReward" min={5} defaultValue={30} />
              </label>
            </div>
            <button type="submit" className="mova-btn mova-btn-primary w-full !py-2 !text-[0.8rem]">Add achievement</button>
          </form>
        </Card>
      </div>
    </div>
  );
}

async function UsersAdmin() {
  const rows = await getAdminUsers();

  async function setRole(formData: FormData) {
    "use server";
    await requireAdmin();
    const id = Number(formData.get("id"));
    const role = String(formData.get("role") ?? "learner");
    if (!Number.isFinite(id) || !["learner", "admin"].includes(role)) return;
    await db.update(users).set({ role }).where(eq(users.id, id));
    revalidatePath("/admin/users");
  }

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Admin · users" title="Accounts and permissions" description="Roles are enforced server-side on every administrative route and action." />
      <Card className="overflow-hidden">
        <div className="border-b border-ink/8 bg-ivory/50 px-4 py-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">{rows.length} accounts</div>
        <ul className="divide-y divide-ink/8">
          {rows.map(({ user, targetLanguage, attempts }) => (
            <li key={user.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-[0.68rem] font-bold ${user.role === "admin" ? "bg-navy text-ivory" : "bg-ivory-deep text-ink-soft"}`}>
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{user.name}</p>
                <p className="text-[0.68rem] text-ink-muted">{user.email} · {targetLanguage ?? "no target"} · {user.proficiency}</p>
              </div>
              <Pill tone={user.role === "admin" ? "navy" : "powder"}>{user.role}</Pill>
              <span className="text-[0.68rem] text-ink-muted">{attempts} attempts · {user.xp} XP · {user.streak}d streak</span>
              <form action={setRole} className="flex items-center gap-1">
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="role" value={user.role === "admin" ? "learner" : "admin"} />
                <button type="submit" className="mova-btn mova-btn-ghost !px-2.5 !py-1.5 !text-[0.7rem]">
                  {user.role === "admin" ? "Make learner" : "Make admin"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

async function AiAdmin() {
  const status = getAiStatus();
  const usage = await db.select().from(aiUsage).orderBy(asc(aiUsage.id)).limit(30);

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Admin · AI" title="Usage and provider configuration" description="MOVA records provider, model, latency and tokens for every AI call. Secrets are read server-side only." action={<Pill tone={status.configured ? "teal" : "powder"}>{status.configured ? `${status.provider} · ${status.model}` : "Local engine"}</Pill>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Current configuration</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{status.note}</p>
          <div className="mt-3 space-y-1.5 text-xs">
            <p className="flex justify-between gap-2"><span className="text-ink-muted">AI_PROVIDER</span><span className="font-mono text-ink">{process.env.AI_PROVIDER ?? "auto"}</span></p>
            <p className="flex justify-between gap-2"><span className="text-ink-muted">OPENAI_MODEL</span><span className="font-mono text-ink">{process.env.OPENAI_MODEL ?? "gpt-4o-mini (default)"}</span></p>
            <p className="flex justify-between gap-2"><span className="text-ink-muted">VOICE_PROVIDER</span><span className="font-mono text-ink">{status.voice.provider}</span></p>
          </div>
          <details className="mt-3 rounded-lg border border-ink/8 bg-ivory/60 p-2.5 text-xs text-ink-soft">
            <summary className="cursor-pointer font-semibold text-ink">How to enable a hosted model</summary>
            <p className="mt-1.5 leading-relaxed">
              Set <code className="rounded bg-white/70 px-1">OPENAI_API_KEY</code> (optionally <code className="rounded bg-white/70 px-1">OPENAI_MODEL</code>) or{" "}
              <code className="rounded bg-white/70 px-1">ANTHROPIC_API_KEY</code> in the server environment, then restart. The same tutor, scenario and feedback flows
              upgrade automatically; no client code changes and no keys in the browser.
            </p>
          </details>
        </Card>
        <Card className="overflow-hidden">
          <div className="border-b border-ink/8 bg-ivory/50 px-4 py-3 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Recent AI calls</div>
          {usage.length === 0 ? (
            <p className="p-4 text-xs text-ink-muted">No calls recorded yet.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-ink/8 overflow-y-auto">
              {usage.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 px-4 py-2 text-xs">
                  <span className="text-ink">{row.route} · {row.provider}</span>
                  <span className="text-ink-muted">{row.latencyMs}ms · {row.tokens} tokens</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
