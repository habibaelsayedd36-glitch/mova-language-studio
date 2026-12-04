import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { languages, plans, users } from "@/db/schema";
import { getAiStatus } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { getNotifications, getUserStats, listLanguages } from "@/lib/queries";
import { levelFromXp } from "@/lib/gamification";
import { formatDate, formatNumber, normalizeLocale, translator, uiLocales } from "@/lib/i18n";
import { MarkAllReadButton } from "@/components/auth-flow";
import { Button, Card, CharacterBubble, CharacterPanel, EmptyState, Icon, Pill, Progress, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const VIEWS = ["profile", "settings", "plan", "notifications", "help"] as const;

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ view: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await requireUser();
  const { view } = await params;
  const query = await searchParams;
  if (!VIEWS.includes(view as (typeof VIEWS)[number])) notFound();
  const current = view as (typeof VIEWS)[number];

  if (current === "profile") return <ProfileView user={user} />;
  if (current === "settings") return <SettingsView user={user} saved={query.saved === "1"} />;
  if (current === "plan") return <PlanView userId={user.id} />;
  if (current === "notifications") return <NotificationsView userId={user.id} />;
  return <HelpView />;
}

type UserShape = Awaited<ReturnType<typeof requireUser>>;

async function ProfileView({ user }: { user: UserShape }) {
  const t = translator(user.uiLocale);
  const stats = await getUserStats(user);
  const languages = await listLanguages();
  const locale = normalizeLocale(user.uiLocale) === "ar" ? "ar-EG" : "en-US";
  const native = languages.find((language) => language.id === user.nativeLanguageId);
  const target = languages.find((language) => language.id === user.targetLanguageId);

  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="Profile" title="Your MOVA identity" description="Preferences, languages and learning history at a glance." action={<Button href="/account/settings" variant="ghost" size="sm">Edit settings</Button>} />
      <Card className="overflow-hidden">
        <div className="mova-hero flex flex-wrap items-center gap-4 p-5">
          <CharacterBubble code="maya" size={64} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl text-ink">{user.name}</h2>
            <p className="text-sm text-ink-muted">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Pill tone="lavender">{user.role === "admin" ? "Administrator" : "Learner"}</Pill>
              <Pill tone="powder">{target?.name ?? "No target language"}</Pill>
              <Pill tone="teal">{user.proficiency}</Pill>
              <Pill>{user.dailyMinutes} min/day</Pill>
            </div>
          </div>
          <div className="text-end">
            <p className="font-display text-2xl text-ink">{formatNumber(user.xp, locale)} XP</p>
            <p className="text-xs text-ink-muted">{stats.level.title} · level {stats.level.level}</p>
          </div>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Lessons", value: stats.completedLessons },
            { label: "Streak", value: `${user.streak} days` },
            { label: "Words saved", value: stats.words },
            { label: t("home.weekly"), value: `${stats.weeklyXp} XP` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-ink/8 bg-ivory/60 p-3">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-ink-muted">{item.label}</p>
              <p className="mt-0.5 font-display text-lg text-ink">{item.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Language profile</p>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Native language</dt>
              <dd className="font-medium text-ink">{native ? `${native.name} · ${native.nativeName}` : "Not set"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Learning</dt>
              <dd className="font-medium text-ink">{target ? `${target.name} · ${target.nativeName}` : "Not set"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Current level</dt>
              <dd className="font-medium text-ink">{user.proficiency}{user.placementLevel ? ` (placed ${user.placementLevel})` : ""}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Weekly goal</dt>
              <dd className="font-medium text-ink">{user.weeklyGoalDays} active days</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Member since</dt>
              <dd className="font-medium text-ink">{formatDate(user.createdAt, locale)}</dd>
            </div>
          </dl>
          <div className="mova-rule my-3" />
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Goals</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {user.goals.length === 0 && <span className="text-xs text-ink-muted">No goals selected yet.</span>}
            {user.goals.map((goal) => (
              <Pill key={goal} tone="teal">{goal}</Pill>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Next level</p>
          <p className="mt-1 font-display text-xl text-ink">{stats.level.title}</p>
          <div className="mt-2">
            <Progress value={stats.level.progressPercent} tone="lavender" />
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">{stats.level.nextAt ? `${formatNumber(stats.level.nextAt - user.xp, locale)} XP to level ${stats.level.level + 1}` : "Highest level reached"}</p>
          <div className="mova-rule my-3" />
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Recent lessons</p>
          {stats.recent.slice(0, 3).map((entry) => (
            <div key={entry.attempt.id} className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0 truncate text-ink-soft">{entry.lessonTitle}</span>
              <span className="font-semibold text-ink">{entry.attempt.score}%</span>
            </div>
          ))}
          {stats.recent.length === 0 && <p className="mt-1 text-xs text-ink-muted">No lessons completed yet.</p>}
          <form action="/api/auth/logout" method="post" className="mt-4">
            <button type="submit" className="mova-btn mova-btn-ghost !py-2 !text-[0.8rem]">
              <Icon name="logout" className="h-4 w-4" /> {t("common.logout")}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}

async function SettingsView({ user, saved }: { user: UserShape; saved: boolean }) {
  const languages = await listLanguages();

  async function updateSettings(formData: FormData) {
    "use server";
    const current = await requireUser();
    const name = String(formData.get("name") ?? "").trim();
    const nativeLanguageId = Number(formData.get("nativeLanguageId"));
    const targetLanguageId = Number(formData.get("targetLanguageId"));
    const proficiency = String(formData.get("proficiency") ?? "A1");
    const dailyMinutes = Math.min(120, Math.max(5, Number(formData.get("dailyMinutes")) || 15));
    const weeklyGoalDays = Math.min(7, Math.max(1, Number(formData.get("weeklyGoalDays")) || 5));
    const uiLocale = String(formData.get("uiLocale") ?? "en");
    const theme = String(formData.get("theme") ?? "ivory");
    const goals = formData.getAll("goals").map(String).slice(0, 6);
    const emailNotifications = formData.get("emailNotifications") === "on";
    const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
    await db
      .update(users)
      .set({
        name: name.length >= 2 ? name : current.name,
        nativeLanguageId: Number.isFinite(nativeLanguageId) && nativeLanguageId > 0 ? nativeLanguageId : current.nativeLanguageId,
        targetLanguageId: Number.isFinite(targetLanguageId) && targetLanguageId > 0 ? targetLanguageId : current.targetLanguageId,
        proficiency: levels.includes(proficiency) ? proficiency : current.proficiency,
        dailyMinutes,
        weeklyGoalDays,
        uiLocale: uiLocales.some((locale) => locale.code === uiLocale) ? uiLocale : current.uiLocale,
        theme: ["ivory", "light"].includes(theme) ? theme : "ivory",
        goals,
        emailNotifications,
      })
      .where(eq(users.id, current.id));
    redirect("/account/settings?saved=1");
  }

  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="Settings" title="Tune MOVA to you" description="Interface language, target language, daily rhythm and accessibility preferences." />
      {saved && <p className="rounded-xl border border-teal/30 bg-teal-soft/40 px-3 py-2 text-sm text-ink">Settings saved. Your next pages will use the new preferences.</p>}
      <form action={updateSettings} className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Account</p>
          <label className="block">
            <span className="mova-label">Name</span>
            <input className="mova-input" name="name" defaultValue={user.name} required minLength={2} />
          </label>
          <label className="block">
            <span className="mova-label">Email (read only)</span>
            <input className="mova-input bg-ivory-deep/40" value={user.email} readOnly />
          </label>
          <label className="block">
            <span className="mova-label">Interface language</span>
            <select className="mova-input" name="uiLocale" defaultValue={user.uiLocale}>
              {uiLocales.map((locale) => (
                <option key={locale.code} value={locale.code}>
                  {locale.label} {locale.dir === "rtl" ? "· RTL" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mova-label">Appearance</span>
            <select className="mova-input" name="theme" defaultValue={user.theme}>
              <option value="ivory">Warm ivory (default)</option>
              <option value="light">Bright paper</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" name="emailNotifications" defaultChecked={user.emailNotifications} className="h-4 w-4 rounded border-ink/20" />
            In-app learning reminders
          </label>
        </Card>

        <Card className="space-y-3 p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Languages & rhythm</p>
          <label className="block">
            <span className="mova-label">Native language</span>
            <select className="mova-input" name="nativeLanguageId" defaultValue={user.nativeLanguageId ?? ""}>
              {languages.map((language) => (
                <option key={language.id} value={language.id}>
                  {language.name} · {language.nativeName}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mova-label">Target language</span>
            <select className="mova-input" name="targetLanguageId" defaultValue={user.targetLanguageId ?? ""}>
              {languages.map((language) => (
                <option key={language.id} value={language.id}>
                  {language.name} · {language.nativeName}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mova-label">Current level</span>
            <select className="mova-input" name="proficiency" defaultValue={user.proficiency}>
              {["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mova-label">Minutes/day</span>
              <input className="mova-input" type="number" name="dailyMinutes" min={5} max={120} defaultValue={user.dailyMinutes} />
            </label>
            <label className="block">
              <span className="mova-label">Days/week</span>
              <input className="mova-input" type="number" name="weeklyGoalDays" min={1} max={7} defaultValue={user.weeklyGoalDays} />
            </label>
          </div>
          <fieldset>
            <legend className="mova-label">Goals</legend>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {["travel", "conversation", "career", "study", "culture", "confidence"].map((goal) => (
                <label key={goal} className="flex items-center gap-2 rounded-lg border border-ink/10 bg-white/60 px-2.5 py-1.5 text-xs text-ink-soft">
                  <input type="checkbox" name="goals" value={goal} defaultChecked={user.goals.includes(goal)} className="h-3.5 w-3.5 rounded border-ink/20" />
                  {goal}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>

        <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
          <button type="submit" className="mova-btn mova-btn-primary">
            Save settings
          </button>
          <Button href="/placement" variant="ghost">Retake placement test</Button>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="mova-btn mova-btn-ghost">Sign out</button>
          </form>
        </div>
      </form>
      <Card className="p-4">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Security</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          Passwords are hashed with scrypt and sessions use httpOnly cookies. Password recovery creates a single-use, one-hour link. Transactional email is not configured in this deployment, so the link is shown directly after a reset request.
        </p>
        <Link href="/forgot-password" className="mova-link mt-1.5 inline-block text-xs">
          Change password with a reset link
        </Link>
      </Card>
    </div>
  );
}

async function PlanView({ userId }: { userId: number }) {
  const availablePlans = await db.select().from(plans).orderBy(plans.sortOrder);
  void userId;
  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="Plan & access" title="Everything is free" description="MOVA has no paywall, no trial timer and no payment screen. Optional premium services are architecturally reserved but not for sale." />
      <div className="grid gap-3 md:grid-cols-2">
        {availablePlans.map((plan) => (
          <Card key={plan.id} className={`p-5 ${plan.isFree ? "border-teal/30" : ""}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl text-ink">{plan.name}</h2>
              <Pill tone={plan.isFree ? "teal" : "powder"}>{plan.isFree ? "Active" : "Not available"}</Pill>
            </div>
            <p className="mt-1 text-sm text-ink-soft">{plan.description}</p>
            <p className="mt-2 font-display text-2xl text-ink">{plan.priceCents === 0 ? "Free" : `$${(plan.priceCents / 100).toFixed(2)}`}</p>
            <ul className="mt-3 space-y-1.5 text-xs text-ink-soft">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <Icon name={plan.isFree ? "check" : "shield"} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                  {feature}
                </li>
              ))}
            </ul>
            {!plan.isAvailable && <p className="mt-3 rounded-lg border border-ink/10 bg-ivory/60 p-2 text-[0.7rem] text-ink-muted">No purchase is possible. This plan exists only as a schema placeholder for future decisions.</p>}
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">What stays free forever</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {["All language programmes", "Every lesson exercise", "AI Tutor & conversation history", "Pronunciation & listening studios", "Vocabulary and grammar libraries", "Progress, XP and certificates"].map((item) => (
            <div key={item} className="flex items-center gap-2 rounded-xl border border-ink/8 bg-ivory/60 px-3 py-2 text-xs text-ink">
              <Icon name="check" className="h-3.5 w-3.5 text-teal" /> {item}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

async function NotificationsView({ userId }: { userId: number }) {
  const items = await getNotifications(userId);
  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="Notifications" title="What MOVA wants you to know" description="Achievements, daily prompts and conversation updates. No marketing noise." action={<MarkAllReadButton />} />
      {items.length === 0 ? (
        <EmptyState title="Nothing new" body="Milestones and daily learning prompts will appear here as you use MOVA." icon="bell" />
      ) : (
        <Card className="divide-y divide-ink/8">
          {items.map((item) => (
            <div key={item.id} className={`flex flex-wrap items-start gap-3 p-4 ${item.readAt ? "" : "bg-lavender-soft/20"}`}>
              <span className={`mt-0.5 grid h-8 w-8 place-items-center rounded-full ${item.kind === "achievement" ? "bg-coral-soft text-coral" : item.kind === "conversation" ? "bg-teal-soft text-teal" : "bg-powder text-ink-soft"}`}>
                <Icon name={item.kind === "achievement" ? "trophy" : item.kind === "conversation" ? "chat" : "bell"} className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{item.body}</p>
                <p className="mt-1 text-[0.65rem] text-ink-muted">{formatDate(item.createdAt, "en-US")}</p>
              </div>
              {item.href && (
                <Link href={item.href} className="mova-btn mova-btn-ghost !px-3 !py-1.5 !text-[0.72rem]">
                  Open
                </Link>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function HelpView() {
  const status = getAiStatus();
  const faqs = [
    { q: "Is MOVA really free?", a: "Yes. Every programme, lesson, AI tutor feature and practice studio is free. There is no payment flow in the product at all." },
    { q: "How is my progress stored?", a: "In PostgreSQL via Drizzle ORM: lesson attempts, individual answers, enrolments, XP events, streaks, vocabulary and AI conversation history. Logging out and back in restores everything." },
    { q: "Does voice recognition work?", a: status.voice.provider === "browser" ? "Voice input uses the Web Speech API in supported browsers (Chrome, Edge, Safari). No external voice provider is configured, so audio never reaches MOVA's servers. When unsupported, MOVA says so and offers typing or self-assessment." : `Voice is configured with provider “${status.voice.provider}”. ${status.voice.note}` },
    { q: "Is the AI tutor connected to a model?", a: status.note },
    { q: "Can I change my level?", a: "Yes — in Settings, or retake the placement test from Settings. The tutor and recommendations adapt immediately." },
    { q: "How does Arabic work?", a: "Arabic content is rendered right-to-left using language-aware typography. Selecting Arabic as the interface language flips the entire layout direction using logical CSS properties." },
    { q: "Are there certificates?", a: "Each programme tracks completion. Finishing all lessons unlocks a certificate summary with your CEFR level, hours and assessment accuracy. PDF export is on the roadmap; the achievement record is stored in the database." },
    { q: "What data does the admin see?", a: "Administrators can review aggregate usage, manage content and roles, and inspect AI usage logs (provider, latency, tokens). Administrative routes are role-guarded server-side." },
  ];
  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="Help center" title="Answers, without the runaround" description="Platform behaviour, capability notes and deployment guidance." />
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="divide-y divide-ink/8">
          {faqs.map((faq) => (
            <details key={faq.q} className="group p-4">
              <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-semibold text-ink">
                {faq.q}
                <Icon name="plus" className="h-4 w-4 shrink-0 text-ink-muted transition group-open:rotate-45" />
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">{faq.a}</p>
            </details>
          ))}
        </Card>
        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">System status</p>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">Database</span>
                <Pill tone="teal">PostgreSQL connected</Pill>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">AI provider</span>
                <Pill tone={status.configured ? "teal" : "powder"}>{status.configured ? status.provider : "not configured"}</Pill>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">Voice</span>
                <Pill tone="powder">{status.voice.provider}</Pill>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span className="text-ink-soft">Email delivery</span>
                <Pill tone="powder">not configured</Pill>
              </li>
            </ul>
          </Card>
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Getting started</p>
            <ol className="mt-2 space-y-1.5 text-xs text-ink-soft">
              <li>1. Complete onboarding and the placement test.</li>
              <li>2. Enrol in a programme and finish one lesson.</li>
              <li>3. Save three words to your vocabulary library.</li>
              <li>4. Hold a four-turn conversation with Adam.</li>
              <li>5. Ask the tutor to correct a sentence you wrote.</li>
            </ol>
            <CharacterPanel code="maya" message="If something feels too hard, it is usually a level mismatch rather than a talent problem. Adjust your level in Settings and keep going." className="mt-3" />
          </Card>
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Accounts</p>
            <p className="mt-1 text-xs text-ink-soft">Demo learner: demo@mova.app / MovaDemo123!</p>
            <p className="text-xs text-ink-soft">Administrator: admin@mova.app / MovaAdmin123!</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
