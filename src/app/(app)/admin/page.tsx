import Link from "next/link";
import { getAiStatus } from "@/lib/ai";
import { formatDate, formatNumber } from "@/lib/i18n";
import { getAdminOverview } from "@/lib/queries";
import { Card, Icon, Pill, SectionHeader, StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const overview = await getAdminOverview();
  const status = getAiStatus();

  return (
    <div className="space-y-5">
      <SectionHeader eyebrow="Admin" title="Platform overview" description="Live counts from the database, recent accounts and AI usage grouped by route." action={<Pill tone={status.configured ? "teal" : "powder"}>{status.configured ? "AI connected" : "AI local only"}</Pill>} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={formatNumber(overview.users, "en")} icon="users" tone="lavender" hint="Registered accounts" />
        <StatCard label="Programmes" value={formatNumber(overview.programs, "en")} icon="cap" tone="teal" hint="Published + drafts" />
        <StatCard label="Lessons" value={formatNumber(overview.lessons, "en")} icon="book" tone="powder" hint={`${overview.exercises} exercises`} />
        <StatCard label="Attempts" value={formatNumber(overview.attempts, "en")} icon="chart" tone="coral" hint={`${overview.conversations} AI conversations`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-ink/8 bg-ivory/50 px-4 py-3">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Recent accounts</p>
            <Link href="/admin/users" className="text-[0.7rem] font-semibold text-lavender-deep hover:text-coral">
              Manage users
            </Link>
          </div>
          <ul className="divide-y divide-ink/8">
            {overview.recentUsers.map((user) => (
              <li key={user.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-[0.65rem] font-bold ${user.role === "admin" ? "bg-navy text-ivory" : "bg-ivory-deep text-ink-soft"}`}>
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{user.name}</p>
                  <p className="text-[0.68rem] text-ink-muted">{user.email}</p>
                </div>
                <Pill tone={user.role === "admin" ? "navy" : "powder"}>{user.role}</Pill>
                <span className="text-[0.68rem] text-ink-muted">{formatNumber(user.xp, "en")} XP</span>
                <span className="hidden text-[0.66rem] text-ink-muted sm:block">{formatDate(user.createdAt, "en-US")}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">AI usage by route</p>
            {overview.aiUsage.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">No AI calls recorded yet.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {overview.aiUsage.map((row) => (
                  <li key={`${row.route}-${row.provider}`} className="flex items-center justify-between gap-2 rounded-lg border border-ink/8 bg-ivory/60 px-2.5 py-1.5 text-xs">
                    <span className="text-ink">{row.route} · {row.provider}</span>
                    <span className="text-ink-muted">{row.calls} calls · {row.latency}ms</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/ai" className="mova-link mt-2 inline-block text-xs">
              Provider configuration
            </Link>
          </Card>
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Content health</p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-teal" /> {overview.exercises} exercises across {overview.lessons} lessons</li>
              <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-teal" /> {overview.words} saved vocabulary entries</li>
              <li className="flex items-center gap-2"><Icon name="check" className="h-3.5 w-3.5 text-teal" /> {overview.conversations} AI conversations stored</li>
            </ul>
            <Link href="/admin/content" className="mova-btn mova-btn-soft mt-3 w-full !py-2 !text-[0.78rem]">
              Manage content
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
