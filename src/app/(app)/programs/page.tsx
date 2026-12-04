import Link from "next/link";
import { characterByCode } from "@/content/characters";
import { getProgramCards, listLanguages } from "@/lib/queries";
import { requireUser } from "@/lib/auth";
import { Button, CharacterBubble, EmptyState, Icon, Pill, Progress, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  { code: "all", label: "All programmes" },
  { code: "general", label: "Complete language" },
  { code: "grammar", label: "Grammar mastery" },
  { code: "vocabulary", label: "Vocabulary" },
  { code: "speaking", label: "Speaking" },
  { code: "english", label: "English tracks" },
];

export default async function ProgramsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; language?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const category = params.category ?? "all";
  const languageId = params.language ? Number(params.language) : undefined;
  const languages = await listLanguages();
  const cards = await getProgramCards(user, { category, languageId: Number.isFinite(languageId) ? languageId : undefined, search: params.q });
  const enriched = cards.map((card) => ({ ...card, character: characterByCode(card.characterCode) }));

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="Programme catalogue"
        title="Find your next programme"
        description="38 programmes across ten languages, all CEFR-level tagged. Filter by language, category or search by title. Everything is free."
        action={<Pill tone="teal">Free · no paywalls</Pill>}
      />

      <form className="mova-card grid gap-2 p-3 sm:grid-cols-[1.6fr_1fr_auto]" action="/programs" method="get">
        <label>
          <span className="sr-only">Search programmes</span>
          <input className="mova-input" name="q" defaultValue={params.q ?? ""} placeholder="Search programmes, e.g. travel, grammar, Japanese…" />
        </label>
        <label>
          <span className="sr-only">Language</span>
          <select className="mova-input" name="language" defaultValue={params.language ?? ""}>
            <option value="">All languages</option>
            {languages.map((language) => (
              <option key={language.id} value={language.id}>
                {language.name} · {language.nativeName}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <input type="hidden" name="category" value={category} />
          <button type="submit" className="mova-btn mova-btn-primary w-full sm:w-auto">
            <Icon name="globe" className="h-4 w-4" /> Filter
          </button>
        </div>
      </form>

      <div className="mova-scroll -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {CATEGORIES.map((item) => (
          <Link
            key={item.code}
            href={`/programs?category=${item.code}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}${params.language ? `&language=${params.language}` : ""}`}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              category === item.code ? "border-navy bg-navy text-ivory" : "border-ink/12 bg-white/70 text-ink-soft hover:border-lavender/40"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {enriched.length === 0 ? (
        <EmptyState
          title="No programmes match those filters"
          body="Try a different language, category or search term. New programmes appear automatically once published by the MOVA team."
          icon="cap"
          action={<Button href="/programs" size="sm">Reset filters</Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {enriched.map((card) => (
            <article key={card.id} className="mova-card flex flex-col overflow-hidden">
              <div className={`flex items-center justify-between gap-2 px-4 pt-3.5`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill tone="powder">{card.languageName}</Pill>
                  <Pill tone="lavender">{card.level}</Pill>
                </div>
                <CharacterBubble code={card.character.code} size={30} />
              </div>
              <div className="px-4 pt-2">
                <h3 className="font-display text-lg leading-snug text-ink">{card.title}</h3>
                <p className="mt-0.5 text-xs font-medium text-ink-muted">{card.subtitle}</p>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-soft">{card.description}</p>
              </div>
              <div className="mt-3 px-4">
                <div className="flex items-center justify-between text-[0.66rem] font-semibold text-ink-muted">
                  <span>
                    {card.unitCount} units · {card.lessonCount} lessons
                  </span>
                  <span>{card.durationWeeks} weeks</span>
                </div>
                {card.enrolled ? (
                  <div className="mt-1.5">
                    <Progress value={card.progressPercent ?? 0} tone="teal" />
                    <p className="mt-1 text-[0.66rem] text-teal">{card.progressPercent ?? 0}% complete</p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[0.66rem] text-ink-muted">Not started · {card.category === "english" ? "English track" : `${card.category} programme`}</p>
                )}
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 p-4 pt-3">
                <Link href={`/programs/${card.slug}`} className="mova-btn mova-btn-primary !py-2 !text-[0.78rem]">
                  {card.enrolled ? "Continue" : "View programme"}
                </Link>
                <span className="text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-teal">Free</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
