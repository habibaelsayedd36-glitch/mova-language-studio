import Image from "next/image";
import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { languages, userAchievements } from "@/db/schema";
import { characterByCode, characters } from "@/content/characters";
import { greetingForHour, levelFromXp } from "@/lib/gamification";
import { translator, formatNumber } from "@/lib/i18n";
import { getDailyChallenges, getNextLessonForUser, getRecommendedLessons, getUserStats } from "@/lib/queries";
import { requireUser } from "@/lib/auth";
import { Button, Card, CharacterBubble, CharacterPanel, Icon, Pill, Progress, SectionHeader, StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  const t = translator(user.uiLocale);
  const locale = user.uiLocale === "ar" ? "ar-EG" : user.uiLocale === "fr" ? "fr-FR" : user.uiLocale === "es" ? "es-ES" : "en-US";

  const [next, stats, recommended, challengeList, targetLanguage, achievementCount] = await Promise.all([
    getNextLessonForUser(user),
    getUserStats(user),
    getRecommendedLessons(user, 3),
    getDailyChallenges(user),
    user.targetLanguageId
      ? db.select({ name: languages.name, nativeName: languages.nativeName, dir: languages.dir }).from(languages).where(eq(languages.id, user.targetLanguageId)).limit(1)
      : Promise.resolve([]),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(userAchievements)
      .where(eq(userAchievements.userId, user.id)),
  ]);

  const language = targetLanguage[0];
  const greeting = greetingForHour(new Date().getHours());
  const dailyGoalXp = Math.max(20, user.dailyMinutes * 4);
  const todayProgress = Math.min(100, Math.round((stats.todayXp / dailyGoalXp) * 100));
  const level = levelFromXp(user.xp);
  const guide = characterByCode("maya");
  const challenge = challengeList[0];
  const maxDay = Math.max(1, ...stats.days.map((day) => day.xp));

  return (
    <div className="space-y-6">
      <section className="mova-card overflow-hidden">
        <div className="grid gap-0 md:grid-cols-[1.35fr_1fr]">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="lavender">{t("home.greeting")}</Pill>
              {language && <Pill tone="powder">{language.nativeName} · {user.proficiency}</Pill>}
            </div>
            <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
              {greeting}, {user.name.split(" ")[0]}.
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-soft">
              {next
                ? `Your next step is ${next.lesson?.title ?? "a new lesson"} in ${next.program.title}. About ${next.lesson?.durationMinutes ?? 8} minutes, and it builds directly on what you already know.`
                : "Choose a programme and Maya will build a daily path around your goals. Everything on MOVA is free."}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {next?.lesson ? (
                <Button href={`/lessons/${next.lesson.id}`} variant="coral">
                  {t("home.continue")} <Icon name="arrow" className="h-4 w-4" />
                </Button>
              ) : (
                <Button href="/programs" variant="coral">
                  Browse programmes
                </Button>
              )}
              <Button href="/tutor" variant="ghost">
                Ask the AI Tutor
              </Button>
              <Button href="/conversation" variant="ghost">
                Practise speaking
              </Button>
            </div>

            {next && (
              <div className="mt-5 rounded-xl border border-ink/8 bg-ivory/70 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[0.72rem] font-semibold text-ink-muted">
                  <span className="truncate">{next.program.title}</span>
                  <span>
                    {next.completedCount}/{next.totalLessons} lessons · {next.progressPercent}%
                  </span>
                </div>
                <div className="mt-1.5">
                  <Progress value={next.progressPercent} tone="teal" />
                </div>
              </div>
            )}
          </div>
          <div className="relative min-h-52 bg-ivory-deep/60">
            <Image src={guide.image} alt={`${guide.name}, your MOVA learning guide`} width={420} height={520} className="h-full w-full object-cover object-top" sizes="(max-width: 768px) 100vw, 33vw" />
            <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/60 bg-ivory/90 p-2.5 backdrop-blur">
              <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-lavender-deep">{guide.name} · {guide.role}</p>
              <p className="mt-0.5 text-xs leading-snug text-ink-soft">“{guide.quote}”</p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="mova-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-muted">{t("home.goal")}</span>
              <Icon name="bolt" className="h-4 w-4 text-coral" />
            </div>
            <p className="mt-2 font-display text-2xl text-ink">
              {formatNumber(stats.todayXp, locale)} <span className="text-sm text-ink-muted">/ {formatNumber(dailyGoalXp, locale)} XP</span>
            </p>
            <div className="mt-2">
              <Progress value={todayProgress} tone={todayProgress >= 100 ? "teal" : "coral"} />
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">{todayProgress >= 100 ? "Daily goal complete — anything else is a bonus." : `${user.dailyMinutes} min target · ${100 - todayProgress}% to go`}</p>
          </div>
          <StatCard label={t("home.streak")} value={`${user.streak} days`} hint={`Longest: ${user.longestStreak} days`} icon="flame" tone="coral" />
          <StatCard label={t("home.weekly")} value={`${formatNumber(stats.weeklyXp, locale)} XP`} hint={`${stats.activeDays}/${user.weeklyGoalDays} active days`} icon="chart" tone="lavender" />
          <StatCard label={t("common.level")} value={`${level.level} · ${level.title}`} hint={level.nextAt ? `${formatNumber(level.nextAt - user.xp, locale)} XP to next level` : "Top level reached"} icon="cap" tone="teal" />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <SectionHeader eyebrow="Momentum" title="This week at a glance" description={`${stats.completedLessons} lessons completed · ${stats.averageScore}% average accuracy · ${stats.minutes} minutes practised`} action={<Link href="/progress/statistics" className="text-xs font-semibold text-lavender-deep hover:text-coral">Full statistics</Link>} />
          <div className="mt-5 flex items-end gap-2 sm:gap-3">
            {stats.days.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="relative flex h-28 w-full items-end rounded-lg bg-ivory-deep/50">
                  <div
                    className={`w-full rounded-lg transition-all ${day.xp > 0 ? "bg-lavender" : "bg-ink/10"}`}
                    style={{ height: `${Math.max(6, (day.xp / maxDay) * 100)}%` }}
                    title={`${day.xp} XP`}
                  />
                </div>
                <span className="text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-ink-muted">{day.label}</span>
                <span className="text-[0.62rem] text-ink">{day.xp}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {stats.skills.slice(0, 3).map((skill) => (
              <div key={skill.label} className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5">
                <div className="flex items-center justify-between text-[0.68rem] font-semibold text-ink-soft">
                  <span>{skill.label}</span>
                  <span>{skill.percent}%</span>
                </div>
                <div className="mt-1.5">
                  <Progress value={skill.percent} tone={skill.percent >= 70 ? "teal" : "coral"} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          {challenge && (
            <Card className="p-5" tone="navy">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-powder">{t("home.challenge")}</span>
                <span className="rounded-full bg-ivory/10 px-2 py-1 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-ivory">+{challenge.xpReward} XP</span>
              </div>
              <h3 className="mt-2 font-display text-xl text-ivory">{challenge.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ivory/70">{challenge.description}</p>
              <div className="mt-3 flex items-center gap-3">
                <CharacterBubble code="leo" size={38} />
                <div className="min-w-0">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ivory/70">Hosted by Leo</p>
                  <p className="text-[0.7rem] text-ivory/60">
                    {challenge.bestScore !== null ? `Best score ${challenge.bestScore}%` : "No attempt yet"} · {challenge.questions.length} questions
                  </p>
                </div>
              </div>
              <Button href="/challenges" variant="coral" className="mt-3 w-full !py-2 !text-[0.82rem]">
                Play today&apos;s challenge
              </Button>
            </Card>
          )}

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">{t("nav.achievements")}</p>
              <Link href="/progress/achievements" className="text-[0.7rem] font-semibold text-lavender-deep hover:text-coral">
                View all
              </Link>
            </div>
            <p className="mt-2 font-display text-2xl text-ink">
              {achievementCount[0]?.count ?? 0} <span className="text-sm text-ink-muted">unlocked</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["first_light", "momentum", "spark_three"].map((code) => (
                <span key={code} className="rounded-full border border-teal/25 bg-teal-soft/50 px-2 py-1 text-[0.62rem] font-semibold text-ink">
                  {code.replace(/_/g, " ")}
                </span>
              ))}
            </div>
            <Link href="/progress/leaderboard" className="mt-3 flex items-center justify-between rounded-lg border border-ink/8 bg-ivory/60 px-2.5 py-2 text-xs text-ink-soft transition hover:border-lavender/40">
              See this week&apos;s leaderboard <Icon name="arrow" className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </div>
      </section>

      <section>
        <SectionHeader eyebrow="Next steps" title={t("home.recommended")} description="Selected from your level, target language and what you have not completed yet." action={<Link href="/programs" className="text-xs font-semibold text-lavender-deep hover:text-coral">All programmes</Link>} />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {recommended.length === 0 && (
            <Card className="p-4 md:col-span-3">
              <p className="text-sm text-ink-muted">You have completed every available lesson for this level. Start another programme to keep going.</p>
              <Button href="/programs" size="sm" className="mt-3">
                Browse programmes
              </Button>
            </Card>
          )}
          {recommended.map((item) => {
            const guideCharacter = characterByCode(item.lesson.characterCode);
            return (
              <Card key={item.lesson.id} className="flex flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <Pill tone="powder">{item.language.nativeName} · {item.unit.level}</Pill>
                  <span className="text-[0.65rem] font-semibold text-ink-muted">+{item.lesson.xpReward} XP</span>
                </div>
                <h3 className="mt-2 line-clamp-2 font-display text-lg leading-snug text-ink">{item.lesson.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">{item.lesson.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="flex items-center gap-1.5 text-[0.7rem] text-ink-muted">
                    <CharacterBubble code={guideCharacter.code} size={22} /> {guideCharacter.name} · {item.lesson.durationMinutes} min
                  </span>
                  <Link href={`/lessons/${item.lesson.id}`} className="mova-btn mova-btn-soft !px-3 !py-1.5 !text-[0.72rem]">
                    Start
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Card className="p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-muted">Your guides</p>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {characters.map((character) => (
              <Link key={character.code} href={`/characters#${character.code}`} className="group text-center">
                <span className="relative mx-auto block h-14 w-14 overflow-hidden rounded-full ring-2 ring-white transition group-hover:ring-lavender/50 sm:h-16 sm:w-16">
                  <Image src={character.image} alt={character.name} width={128} height={128} className="h-full w-full object-cover object-top" />
                </span>
                <span className="mt-1 block text-[0.68rem] font-semibold text-ink">{character.name}</span>
                <span className="block text-[0.58rem] leading-tight text-ink-muted">{character.role.split(" ")[0]}</span>
              </Link>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-muted">Continue where you paused</p>
          {next?.lesson ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/8 bg-ivory/60 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{next.lesson.title}</p>
                <p className="text-xs text-ink-muted">{next.program.title} · {next.lesson.durationMinutes} min</p>
              </div>
              <Button href={`/lessons/${next.lesson.id}`} size="sm">
                Resume
              </Button>
            </div>
          ) : (
            <CharacterPanel code="maya" message="Pick a programme, and I will keep your next lesson ready here every day." className="mt-3" />
          )}
          <div className="mova-rule my-3" />
          <CharacterPanel
            code="sofia"
            message={`Pronunciation is the fastest confidence win at ${user.proficiency}. Five minutes in the studio before your next conversation changes the whole session.`}
            title="Pronunciation Coach"
          />
          <Button href="/practice/pronunciation" variant="ghost" size="sm" className="mt-3">
            Open the studio
          </Button>
        </Card>
      </section>
    </div>
  );
}
