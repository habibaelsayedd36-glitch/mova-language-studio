import Link from "next/link";
import type { ReactNode } from "react";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import type { User } from "@/db/schema";
import { levelFromXp } from "@/lib/gamification";
import { translator, formatNumber } from "@/lib/i18n";
import { CharacterBubble, Icon, Logo, NavLink, Progress } from "@/components/ui";

type NavItem = { href: string; label: string; icon: string };

export async function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const t = translator(user.uiLocale);
  const level = levelFromXp(user.xp);
  const locale = user.uiLocale === "ar" ? "ar-EG" : user.uiLocale === "fr" ? "fr-FR" : user.uiLocale === "es" ? "es-ES" : "en-US";

  const primary: NavItem[] = [
    { href: "/home", label: t("nav.home"), icon: "home" },
    { href: "/programs", label: t("nav.programs"), icon: "cap" },
    { href: "/tutor", label: t("nav.tutor"), icon: "spark" },
    { href: "/conversation", label: t("nav.conversation"), icon: "chat" },
  ];
  const practice: NavItem[] = [
    { href: "/practice/pronunciation", label: t("nav.pronunciation"), icon: "mic" },
    { href: "/practice/listening", label: t("nav.listening"), icon: "headphones" },
    { href: "/practice/vocabulary", label: t("nav.vocabulary"), icon: "cards" },
    { href: "/practice/grammar", label: t("nav.grammar"), icon: "scale" },
    { href: "/challenges", label: t("nav.challenges"), icon: "bolt" },
  ];
  const progress: NavItem[] = [
    { href: "/progress/achievements", label: t("nav.achievements"), icon: "trophy" },
    { href: "/progress/leaderboard", label: t("nav.leaderboard"), icon: "users" },
    { href: "/progress/statistics", label: t("nav.stats"), icon: "chart" },
  ];
  const secondary: NavItem[] = [
    { href: "/characters", label: t("nav.characters"), icon: "star" },
    { href: "/account/plan", label: t("nav.plan"), icon: "shield" },
    { href: "/account/settings", label: t("nav.settings"), icon: "settings" },
    { href: "/account/help", label: t("nav.help"), icon: "help" },
  ];
  if (user.role === "admin") secondary.splice(1, 0, { href: "/admin", label: t("nav.admin"), icon: "grid" });

  const unreadRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  const unread = unreadRows[0]?.count ?? 0;

  const groups: { label: string; items: NavItem[] }[] = [
    { label: t("nav.learn"), items: primary },
    { label: t("nav.practice"), items: practice },
    { label: t("nav.progress"), items: progress },
  ];

  const mobileNav = [
    { href: "/home", label: t("nav.home"), icon: "home" },
    { href: "/programs", label: t("nav.programs"), icon: "cap" },
    { href: "/tutor", label: t("nav.tutor"), icon: "spark" },
    { href: "/conversation", label: t("nav.conversation"), icon: "chat" },
    { href: "/progress/achievements", label: t("nav.progress"), icon: "trophy" },
  ];

  return (
    <div className="mova-shell min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:start-3 focus:z-50 focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-ivory">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 start-0 z-40 hidden w-[17rem] flex-col border-e border-ink/8 bg-ivory/85 px-4 py-5 backdrop-blur lg:flex">
        <Link href="/home" className="px-2">
          <Logo />
        </Link>

        <div className="mt-6 rounded-2xl border border-ink/8 bg-white/70 p-3">
          <div className="flex items-center gap-2.5">
            <CharacterBubble code="maya" size={38} />
            <div className="min-w-0">
              <p className="truncate text-[0.82rem] font-semibold text-ink">{user.name}</p>
              <p className="text-[0.7rem] text-ink-muted">
                {level.title} · {t("common.level")} {level.level}
              </p>
            </div>
          </div>
          <div className="mt-2.5">
            <Progress value={level.progressPercent} tone="lavender" />
            <div className="mt-1.5 flex items-center justify-between text-[0.68rem] text-ink-muted">
              <span>{formatNumber(user.xp, locale)} {t("home.xp")}</span>
              <span>{level.nextAt ? `${formatNumber(level.nextAt, locale)} ${t("home.xp")}` : "Top"}</span>
            </div>
          </div>
        </div>

        <nav className="mova-scroll mt-5 flex-1 space-y-5 overflow-y-auto pb-4">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-ink-muted/80">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.href} {...item} />
                ))}
              </div>
            </div>
          ))}
          <div>
            <p className="px-3 pb-1.5 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-ink-muted/80">Account</p>
            <div className="space-y-0.5">
              {secondary.map((item) => (
                <NavLink key={item.href} {...item} />
              ))}
            </div>
          </div>
        </nav>

        <form action="/api/auth/logout" method="post" className="pt-2">
          <button type="submit" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[0.82rem] font-medium text-ink-muted transition hover:bg-ink/5 hover:text-ink">
            <Icon name="logout" className="h-4 w-4" />
            {t("common.logout")}
          </button>
        </form>
      </aside>

      <div className="lg:ps-[17rem]">
        <header className="sticky top-0 z-30 border-b border-ink/8 bg-ivory/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 lg:hidden">
              <Link href="/home" aria-label="MOVA home">
                <Logo compact />
              </Link>
              <span className="hidden text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-ink-muted sm:inline">Learn. Live more.</span>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="mova-pill !normal-case !tracking-normal !text-[0.72rem] !text-ink-soft">
                <Icon name="globe" className="h-3.5 w-3.5" />
                Every programme is free
              </span>
              <span className="mova-pill !normal-case !tracking-normal !text-[0.72rem] !text-ink-soft">
                <Icon name="bolt" className="h-3.5 w-3.5 text-coral" />
                {formatNumber(user.xp, locale)} XP
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link href="/progress/statistics" className="flex items-center gap-1 rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 text-[0.72rem] font-semibold text-ink transition hover:border-coral/40">
                <Icon name="flame" className="h-3.5 w-3.5 text-coral" />
                {user.streak}
                <span className="hidden sm:inline">{t("home.streak")}</span>
              </Link>
              <Link href="/account/notifications" className="relative grid h-8 w-8 place-items-center rounded-full border border-ink/10 bg-white/70 text-ink-soft transition hover:text-ink" aria-label={t("nav.notifications")}>
                <Icon name="bell" className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 text-[0.6rem] font-bold text-white">{unread}</span>
                )}
              </Link>
              <Link href="/account/profile" aria-label="Your profile">
                <CharacterBubble code="adam" size={32} />
              </Link>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-14">
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Primary">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {mobileNav.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} icon={item.icon} variant="mobile" />
          ))}
        </div>
      </nav>
    </div>
  );
}
