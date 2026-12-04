import Link from "next/link";
import { characterByCode } from "@/content/characters";
import { requireUser } from "@/lib/auth";
import { getDailyChallenges } from "@/lib/queries";
import { ChallengeRunner } from "@/components/challenge-runner";
import { Card, CharacterBubble, EmptyState, Icon, Pill, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ChallengesPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const challenges = await getDailyChallenges(user);
  const selectedId = Number(params.id);
  const selected = challenges.find((challenge) => challenge.id === selectedId) ?? challenges[0];
  const leo = characterByCode("leo");

  if (!challenges.length) {
    return <EmptyState title="Challenges are being prepared" body="Daily challenges are generated from the curriculum. Seed the platform to activate them." icon="bolt" />;
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="Daily challenges"
        title="Five minutes of retrieval"
        description="Timed, scored and saved. Challenges surface what is already automatic — and reveal what needs another lesson."
        action={<Pill tone="coral">{challenges.length} active</Pill>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          <Card className="overflow-hidden" tone="navy">
            <div className="flex flex-wrap items-center gap-3 p-4">
              <CharacterBubble code="leo" size={52} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-powder">Challenge host</p>
                <p className="font-display text-xl text-ivory">{leo.name} is timing you</p>
                <p className="text-[0.72rem] leading-relaxed text-ivory/70">“{leo.quote}”</p>
              </div>
            </div>
          </Card>
          {selected && (
            <ChallengeRunner
              key={selected.id}
              challenge={{
                id: selected.id,
                title: selected.title,
                description: selected.description,
                durationSeconds: selected.durationSeconds,
                xpReward: selected.xpReward,
                level: selected.level,
                questions: selected.questions,
                bestScore: selected.bestScore,
              }}
            />
          )}
        </div>

        <div className="space-y-3">
          <Card className="divide-y divide-ink/8">
            <p className="p-4 pb-2 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">All challenges</p>
            {challenges.map((challenge) => (
              <Link key={challenge.id} href={`/challenges?id=${challenge.id}`} className={`flex items-start gap-3 p-3.5 transition hover:bg-ivory/70 ${challenge.id === selected?.id ? "bg-lavender-soft/30" : ""}`}>
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-coral-soft text-coral">
                  <Icon name="bolt" className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{challenge.title}</p>
                  <p className="text-[0.68rem] text-ink-muted">
                    {challenge.questions.length} questions · {Math.round(challenge.durationSeconds / 60)} min · {challenge.level}
                  </p>
                  <p className="text-[0.68rem] text-ink-muted">{challenge.bestScore !== null ? `Best ${challenge.bestScore}% · ${challenge.attempts} attempts` : "Not attempted"}</p>
                </div>
                <span className="text-[0.65rem] font-bold uppercase tracking-[0.1em] text-teal">+{challenge.xpReward}</span>
              </Link>
            ))}
          </Card>
          <Card className="p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Scoring rules</p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              <li>• XP scales with correct answers; unfinished attempts still count.</li>
              <li>• Completing any challenge unlocks the “Challenge Accepted” badge.</li>
              <li>• Challenges adapt to your target language.</li>
              <li>• Nothing expires — revisit any set to beat your best score.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
