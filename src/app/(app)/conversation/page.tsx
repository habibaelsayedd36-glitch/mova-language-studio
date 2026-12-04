import Image from "next/image";
import Link from "next/link";
import { characterByCode } from "@/content/characters";
import { getAiStatus } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { getScenarioList } from "@/lib/queries";
import { EmptyState, Icon, Pill, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const SCENARIO_ICONS: Record<string, string> = {
  "ordering-food": "headphones",
  "airport-checkin": "globe",
  "hotel-checkin": "home",
  shopping: "cards",
  "job-interview": "cap",
  "business-meeting": "chart",
  "daily-small-talk": "chat",
  "asking-directions": "globe",
};

export default async function ConversationPage() {
  const user = await requireUser();
  const scenarios = await getScenarioList(user);
  const status = getAiStatus();

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="Conversation practice"
        title="Step into a real situation"
        description="Eight roleplay scenarios with a MOVA partner, phrase support and a written summary at the end. Voice capture works through your browser when supported."
        action={<Pill tone={status.configured ? "teal" : "powder"}>{status.configured ? "AI roleplay enabled" : "Scaffolded play mode"}</Pill>}
      />

      {!status.configured && (
        <div className="mova-card border-powder-deep/40 bg-powder/35 p-4 text-sm leading-relaxed text-ink-soft">
          <strong className="text-ink">Honest status:</strong> no hosted AI provider is configured in this deployment. The partner&apos;s turns come from MOVA&apos;s
          curated scenario scripts (shown in English) while you produce your target language. Add <code className="rounded bg-white/70 px-1">OPENAI_API_KEY</code> or{" "}
          <code className="rounded bg-white/70 px-1">ANTHROPIC_API_KEY</code> on the server to switch the same scenarios into free, target-language AI conversation.
        </div>
      )}

      {scenarios.length === 0 ? (
        <EmptyState title="Scenarios are loading" body="Conversation scenarios are seeded with the MOVA curriculum. Run the seed script if this is a fresh deployment." icon="chat" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {scenarios.map((scenario) => {
            const persona = characterByCode(scenario.personaCode);
            return (
              <article key={scenario.id} className="mova-card flex flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-2 p-4 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-lavender-soft text-lavender-deep">
                      <Icon name={SCENARIO_ICONS[scenario.slug] ?? "chat"} className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{scenario.title}</p>
                      <p className="text-[0.65rem] text-ink-muted">{scenario.personaCode === "adam" ? "Adam" : persona.role}</p>
                    </div>
                  </div>
                  <Pill tone="powder">{scenario.level}</Pill>
                </div>
                <p className="px-4 text-xs leading-relaxed text-ink-soft">{scenario.description}</p>
                <div className="px-4 py-2">
                  <p className="rounded-lg bg-ivory/70 px-2.5 py-2 text-[0.7rem] italic text-ink-muted">“{scenario.openingLine}”</p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 p-4 pt-2">
                  <span className="text-[0.68rem] text-ink-muted">{scenario.sessions > 0 ? `${scenario.sessions} session${scenario.sessions === 1 ? "" : "s"}` : "New"}</span>
                  <div className="flex items-center gap-2">
                    <span className="relative h-7 w-7 overflow-hidden rounded-full ring-1 ring-white">
                      <Image src={persona.image} alt={persona.name} width={56} height={56} className="h-full w-full object-cover object-top" />
                    </span>
                    <Link href={`/conversation/${scenario.slug}`} className="mova-btn mova-btn-primary !py-1.5 !text-[0.74rem]">
                      Practise
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mova-card p-4">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">How MOVA conversation practice works</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "Choose a scenario and read the goal and setting.",
            "Reply by typing or with browser voice input.",
            "Review feedback: length, corrections, phrase use.",
            "End the session for a written summary of strengths and focus.",
          ].map((step, index) => (
            <div key={step} className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5 text-xs text-ink-soft">
              <span className="mb-1 grid h-5 w-5 place-items-center rounded-full bg-navy text-[0.6rem] font-bold text-ivory">{index + 1}</span>
              {step}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
