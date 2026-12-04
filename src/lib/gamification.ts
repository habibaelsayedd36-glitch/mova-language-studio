import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  achievements,
  aiConversations,
  challengeSubmissions,
  lessonAttempts,
  notifications,
  userAchievements,
  users,
  vocabulary,
  xpEvents,
  type User,
} from "@/db/schema";

export const LEVEL_TITLES = [
  { min: 0, title: "Explorer", code: "A1" },
  { min: 300, title: "Wayfinder", code: "A2" },
  { min: 800, title: "Conversationalist", code: "B1" },
  { min: 1600, title: "Navigator", code: "B2" },
  { min: 3000, title: "Luminary", code: "C1" },
  { min: 5000, title: "Polyglot", code: "C2" },
];

export function levelFromXp(xp: number) {
  let index = 0;
  LEVEL_TITLES.forEach((level, i) => {
    if (xp >= level.min) index = i;
  });
  const current = LEVEL_TITLES[index];
  const next = LEVEL_TITLES[index + 1];
  const span = next ? next.min - current.min : 1;
  const into = xp - current.min;
  return {
    level: index + 1,
    title: current.title,
    xp,
    nextAt: next?.min ?? null,
    progressPercent: next ? Math.min(100, Math.round((into / span) * 100)) : 100,
  };
}

export function isoDate(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 86400000);
}

export function daysBetween(a: string, b: string): number {
  const start = new Date(`${a}T00:00:00Z`).getTime();
  const end = new Date(`${b}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
}

export async function recordActivity(userId: number): Promise<{ streak: number; longestStreak: number }> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return { streak: 0, longestStreak: 0 };
  const today = isoDate();
  const last = user.lastActiveDate;
  let streak = user.streak;
  if (last === today) {
    streak = Math.max(streak, 1);
  } else if (last && daysBetween(last, today) === 1) {
    streak += 1;
  } else {
    streak = 1;
  }
  const longest = Math.max(user.longestStreak, streak);
  await db.update(users).set({ streak, longestStreak: longest, lastActiveDate: today }).where(eq(users.id, userId));
  return { streak, longestStreak: longest };
}

export async function addXp(userId: number, amount: number, reason: string, source = "lesson"): Promise<number> {
  if (amount <= 0) return 0;
  await db.insert(xpEvents).values({ userId, amount, reason, source });
  const [row] = await db
    .update(users)
    .set({ xp: sql`${users.xp} + ${amount}` })
    .where(eq(users.id, userId))
    .returning({ xp: users.xp });
  return row?.xp ?? 0;
}

export async function weeklyXp(userId: number): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int` })
    .from(xpEvents)
    .where(and(eq(xpEvents.userId, userId), gte(xpEvents.createdAt, daysAgo(7))));
  return row?.total ?? 0;
}

export async function evaluateAchievements(userId: number): Promise<{ code: string; title: string; xpReward: number }[]> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return [];

  const [lessons] = await db
    .select({
      count: sql<number>`count(*)::int`,
      perfect: sql<number>`count(*) filter (where ${lessonAttempts.correctCount} = ${lessonAttempts.totalCount} and ${lessonAttempts.totalCount} > 0)::int`,
    })
    .from(lessonAttempts)
    .where(and(eq(lessonAttempts.userId, userId), eq(lessonAttempts.completed, true)));

  const [words] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(vocabulary)
    .where(eq(vocabulary.userId, userId));

  const [challenges] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(challengeSubmissions)
    .where(eq(challengeSubmissions.userId, userId));

  const [tutorTurns] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiConversations)
    .where(eq(aiConversations.userId, userId));

  const metrics: Record<string, number> = {
    lessons: lessons?.count ?? 0,
    perfect: lessons?.perfect ?? 0,
    streak: user.streak,
    xp: user.xp,
    words: words?.count ?? 0,
    challenges: challenges?.count ?? 0,
    conversations: tutorTurns?.count ?? 0,
  };

  const all = await db.select().from(achievements);
  const owned = await db
    .select({ achievementId: userAchievements.achievementId })
    .from(userAchievements)
    .where(eq(userAchievements.userId, userId));
  const ownedIds = new Set(owned.map((o) => o.achievementId));
  const unlocked: { code: string; title: string; xpReward: number }[] = [];

  for (const achievement of all) {
    if (ownedIds.has(achievement.id)) continue;
    const value = metrics[achievement.metric] ?? 0;
    if (value >= achievement.threshold) {
      await db.insert(userAchievements).values({ userId, achievementId: achievement.id }).onConflictDoNothing();
      await addXp(userId, achievement.xpReward, `Achievement: ${achievement.title}`, "achievement");
      await db.insert(notifications).values({
        userId,
        title: `Achievement unlocked: ${achievement.title}`,
        body: `${achievement.description} +${achievement.xpReward} XP`,
        kind: "achievement",
        href: "/achievements",
      });
      unlocked.push({ code: achievement.code, title: achievement.title, xpReward: achievement.xpReward });
    }
  }
  return unlocked;
}

export function greetingForHour(hour: number): string {
  if (hour < 5) return "Still awake";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export async function ensureDailyNotifications(user: User): Promise<void> {
  const since = daysAgo(1);
  const existing = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), gte(notifications.createdAt, since), eq(notifications.kind, "daily")))
    .limit(1);
  if (existing.length > 0) return;
  await db.insert(notifications).values({
    userId: user.id,
    title: "Your daily MOVA moment",
    body: `A ${user.dailyMinutes}-minute session keeps your streak alive. Your guides are ready when you are.`,
    kind: "daily",
    href: "/programs",
  });
}
