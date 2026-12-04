import Link from "next/link";
import { notFound } from "next/navigation";
import { characterByCode } from "@/content/characters";
import { formatDate, formatNumber } from "@/lib/i18n";
import { requireUser } from "@/lib/auth";
import { getAchievementBoard, getLeaderboard, getUserStats } from "@/lib/queries";
import { Card, CharacterBubble, EmptyState, Icon, Pill, Progress, SectionHeader, StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";

const VIEWS = ["achievements", "leaderboard", "statistics"] as const;

export default async function ProgressPage({ params }: { params: Promise<{ view: string }> }) {
  const user = await requireUser();
  const { view } = await params;
  if (!VIEWS.includes(view as (typeof VIEWS)[number])) notFound();
  const current = view as (typeof VIEWS)[number];
  const locale = user.uiLocale === "ar" ? "ar-EG" : user.uiLocale === "fr" ? "fr-FR" : user.uiLocale === "es" ? "es-ES" : "en-US";

  const tabs = [
    { href: "/progress/achievements", label: "Achievements" },
    { href: "/progress/leaderboard", label: "Leaderboard" },
    { href: "/progress/statistics", label: "Statistics" },
  ];

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="Progress"
        title={current === "achievements" ? "Milestones worth keeping" : current === "leaderboard" ? "This week at MOVA" : "Your learning, measured"}
        description={
          current === "achievements"
            ? "Badges unlock from real activity — lessons, streaks, accuracy, vocabulary and conversations. No participation trophies."
            : current === "leaderboard"
              ? "Weekly XP across the MOVA community. Reset every Monday so a heavy week never decides the long game."
              : "Accuracy, consistency and skill balance. Use this to decide what to practise next, not to judge yourself."
        }
      />

      <div className="mova-scroll flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              current === tab.href.split("/").pop() ? "border-navy bg-navy text-ivory" : "border-ink/12 bg-white/70 text-ink-soft hover:border-lavender/40"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {current === "achievements" && <AchievementsView userId={user.id} />}
      {current === "leaderboard" && <LeaderboardView userId={user.id} locale={locale} />}
      {current === "statistics" && <StatisticsView userId={user.id} locale={locale} />}
    </div>
  );
}

async function AchievementsView({ userId }: { userId: number }) {
  const board = await getAchievementBoard(userId);
  const unlocked = board.filter((item) => item.unlocked);
  const locked = board.filter((item) => !item.unlocked);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Unlocked" value={`${unlocked.length} / ${board.length}`} icon="trophy" tone="coral" />
        <StatCard label="Achievement XP" value={formatNumber(unlocked.reduce((total, item) => total + item.xpReward, 0), "en")} icon="bolt" tone="lavender" />
        <StatCard label="Next milestone" value={locked[0]?.title ?? "All unlocked"} hint={locked[0]?.description} icon="star" tone="teal" />
      </div>
      {unlocked.length === 0 && (
        <EmptyState title="Your first badge is one lesson away" body="Complete any lesson to unlock First Light. Achievements are checked automatically after lessons, challenges and vocabulary reviews." icon="trophy" />
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[...unlocked, ...locked].map((achievement) => {
          const character = characterByCode(achievement.characterCode);
          return (
            <Card key={achievement.id} className={`p-4 ${achievement.unlocked ? "" : "opacity-80"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CharacterBubble code={character.code} size={38} ring={achievement.unlocked} />
                  <div>
                    <p className="text-sm font-semibold text-ink">{achievement.title}</p>
                    <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-ink-muted">{achievement.category}</p>
                  </div>
                </div>
                <Pill tone={achievement.unlocked ? "teal" : "powder"}>{achievement.unlocked ? "Unlocked" : `+${achievement.xpReward} XP`}</Pill>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">{achievement.description}</p>
              <div className="mt-2">
                <Progress value={achievement.progressPercent} tone={achievement.unlocked ? "teal" : "lavender"} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

async function LeaderboardView({ userId, locale }: { userId: number; locale: string }) {
  const rows = await getLeaderboard();
  const me = rows.find((row) => row.id === userId);
  return (
    <div className="space-y-4">
      <div className="mova-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 bg-ivory/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <CharacterBubble code="leo" size={34} />
            <div>
              <p className="text-sm font-semibold text-ink">Leo&apos;s weekly board</p>
              <p className="text-[0.68rem] text-ink-muted">XP earned in the last seven days · resets Monday</p>
            </div>
          </div>
          {me && <Pill tone="lavender">You are #{me.rank} · {formatNumber(me.weeklyXp, locale)} XP</Pill>}
        </div>
        <ul className="divide-y divide-ink/8">
          {rows.map((row) => (
            <li key={row.id} className={`flex items-center gap-3 px-4 py-3 ${row.id === userId ? "bg-lavender-soft/30" : ""}`}>
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${row.rank <= 3 ? "bg-navy text-ivory" : "bg-ivory-deep text-ink-muted"}`}>{row.rank}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {row.name} {row.id === userId && <span className="text-[0.65rem] font-bold uppercase tracking-[0.1em] text-lavender-deep">you</span>}
                </p>
                <p className="text-[0.68rem] text-ink-muted">
                  {row.language} · {row.streak} day streak · {formatNumber(row.xp, locale)} lifetime XP
                </p>
              </div>
              <span className="text-sm font-semibold text-ink">{formatNumber(row.weeklyXp, locale)} XP</span>
            </li>
          ))}
        </ul>
      </div>
      <Card className="p-4">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">How ranking works</p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
          Only XP earned in the last seven days counts, so new learners can compete immediately. Lessons, challenges,
          tutor practice and vocabulary reviews all contribute. Achievements are excluded to prevent early spikes.
        </p>
      </Card>
    </div>
  );
}

async function StatisticsView({ userId, locale }: { userId: number; locale: string }) {
  const user = await requireUser();
  void userId;
  const stats = await getUserStats(user);
  const maxDay = Math.max(1, ...stats.days.map((day) => day.xp));
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="XP today" value={formatNumber(stats.todayXp, locale)} hint={`${stats.weeklyXp} XP this week`} icon="bolt" tone="coral" />
        <StatCard label="Lessons completed" value={formatNumber(stats.completedLessons, locale)} hint={`${stats.perfectLessons} perfect`} icon="check" tone="teal" />
        <StatCard label="Average accuracy" value={`${stats.averageScore}%`} hint={`${stats.minutes} minutes practised`} icon="chart" tone="lavender" />
        <StatCard label="Level" value={`${stats.level.level} · ${stats.level.title}`} hint={`${formatNumber(stats.level.xp, locale)} XP lifetime`} icon="cap" tone="powder" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">XP last seven days</p>
          <div className="mt-4 flex items-end gap-2 sm:gap-3">
            {stats.days.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="relative flex h-32 w-full items-end rounded-lg bg-ivory-deep/50">
                  <div className={`w-full rounded-lg ${day.xp > 0 ? "bg-lavender" : "bg-ink/10"}`} style={{ height: `${Math.max(6, (day.xp / maxDay) * 100)}%` }} />
                </div>
                <span className="text-[0.62rem] font-semibold uppercase tracking-[0.06em] text-ink-muted">{day.label}</span>
                <span className="text-[0.62rem] text-ink">{day.xp}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Active days", value: stock(stats.activeDays, 7) },
              { label: "Weekly goal", value: `${stock(stats.activeDays, 7)}/${user.weeklyGoalDays}` },
              { label: "Words saved", value: String(stats.words) },
              { label: "Challenges", value: String(stats.challengesDone) },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5">
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-ink-muted">{item.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-ink">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Skill balance</p>
          <div className="mt-3 space-y-3">
            {stats.skills.map((skill) => (
              <div key={skill.label}>
                <div className="flex items-center justify-between text-xs font-semibold text-ink-soft">
                  <span>{skill.label}</span>
                  <span>{skill.total ? `${skill.percent}%` : "No data"}</span>
                </div>
                <div className="mt-1">
                  <Progress value={skill.percent} tone={skill.percent >= 75 ? "teal" : skill.percent >= 50 ? "lavender" : "coral"} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[0.7rem] leading-relaxed text-ink-muted">
            Based on graded answers. Speaking and pronunciation use browser transcripts or self-assessment, so treat them as practice signals rather than acoustic analysis.
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Recent activity</p>
        {stats.recent.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No completed lessons yet. Your first session will appear here with accuracy and XP.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/8">
            {stats.recent.map((entry) => (
              <li key={entry.attempt.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-[0.65rem] font-bold text-white ${entry.attempt.score >= 80 ? "bg-teal" : "bg-coral"}`}>{entry.attempt.score}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{entry.lessonTitle}</p>
                  <p className="text-[0.68rem] text-ink-muted">
                    {formatDate(entry.attempt.createdAt, locale)} · {entry.attempt.correctCount}/{entry.attempt.totalCount} correct
                  </p>
                </div>
                <span className="text-xs font-semibold text-ink">+{entry.attempt.xpEarned} XP</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className="flex flex-wrap items-center gap-2">
        <CharacterBubble code="maya" size={34} />
        <p className="text-xs text-ink-muted">
          Maya&apos;s read: {stats.skills.find((skill) => skill.percent > 0 && skill.percent < 60)?.label ?? "Recognition"} needs the most attention this week. A 10-minute lesson in that skill moves your average fastest.
        </p>
      </div>
    </div>
  );
}

function stock(value: number, max: number) {
  return Math.min(value, max);
}
