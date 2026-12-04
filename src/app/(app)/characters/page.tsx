import Image from "next/image";
import { characters } from "@/content/characters";
import { Button, Card, Icon, Pill, SectionHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function CharactersPage() {
  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="Character Studio"
        title="The MOVA ensemble"
        description="Original cinematic 3D characters built for this platform. Concept sheets document palette, silhouette, materials and expression range so every appearance stays consistent."
        action={<Pill tone="lavender">5 approved concepts</Pill>}
      />

      <div className="mova-card overflow-hidden">
        <div className="grid gap-2 p-3 sm:grid-cols-5">
          {characters.map((character) => (
            <a key={character.code} href={`#${character.code}`} className="group relative overflow-hidden rounded-xl">
              <span className="block aspect-[3/4] overflow-hidden bg-ivory-deep">
                <Image src={character.image} alt={`${character.name}, ${character.role}`} width={360} height={460} className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" sizes="20vw" />
              </span>
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/85 to-transparent px-2 pb-2 pt-6 text-ivory">
                <span className="block font-display text-base">{character.name}</span>
                <span className="block text-[0.58rem] uppercase tracking-[0.1em] text-ivory/70">{character.role}</span>
              </span>
            </a>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {characters.map((character, index) => (
          <section key={character.code} id={character.code} className="scroll-mt-20">
            <Card className="overflow-hidden">
              <div className={`grid gap-0 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] ${index % 2 === 1 ? "md:[&>div:first-child]:order-2" : ""}`}>
                <div className="relative min-h-64 bg-ivory-deep">
                  <Image src={character.image} alt={`Concept portrait of ${character.name}`} width={520} height={640} className="h-full w-full object-cover object-top" sizes="(max-width: 768px) 100vw, 33vw" />
                  <span className="absolute start-3 top-3 rounded-full bg-ivory/90 px-2 py-1 text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink backdrop-blur">
                    Concept {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl text-ink">{character.name}</h2>
                    <Pill tone="lavender">{character.role}</Pill>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink-muted">{character.oneLiner}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{character.bio}</p>

                  <div className="mt-3 rounded-xl border border-lavender/20 bg-lavender-soft/25 p-3">
                    <p className="text-[0.6rem] font-bold uppercase tracking-[0.14em] text-lavender-deep">Signature line</p>
                    <p className="mt-0.5 font-display text-base text-ink">“{character.quote}”</p>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5">
                      <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink-muted">Teaching style</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{character.teachingStyle}</p>
                    </div>
                    <div className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5">
                      <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink-muted">Best for</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{character.bestFor.join(" · ")}</p>
                    </div>
                    <div className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5">
                      <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink-muted">Silhouette</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{character.silhouette}</p>
                    </div>
                    <div className="rounded-xl border border-ink/8 bg-ivory/60 p-2.5">
                      <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink-muted">Materials</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{character.materials}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {character.traits.map((trait) => (
                      <span key={trait} className="rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 text-[0.65rem] font-semibold text-ink-soft">
                        {trait}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3">
                    <p className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink-muted">Concept palette</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {character.concept.palette.map((swatch) => (
                        <span key={swatch} className="rounded-full border border-ink/10 bg-white/70 px-2 py-0.5 text-[0.62rem] text-ink-soft">
                          {swatch}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button href="/conversation" size="sm" variant="ghost">
                      Practise with {character.name}
                    </Button>
                    <Button href="/tutor" size="sm" variant="soft">
                      Ask a question
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </section>
        ))}
      </div>

      <Card className="p-5">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink-muted">Art direction rules</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { title: "Cinematic, not cartoonish", body: "Premium animated-film rendering: soft rim light, shallow depth of field, natural proportions and believable materials." },
            { title: "Consistent identity", body: "Each character has a locked palette, silhouette and expression range used across lessons, feedback and marketing surfaces." },
            { title: "No emoji substitutes", body: "Character artwork is real raster assets shipped with the app. CSS avatars are never used in place of the cast." },
            { title: "Purposeful casting", body: "Guides map to learning jobs: planning, conversation, grammar, challenge and pronunciation." },
            { title: "Global readiness", body: "Portraits crop safely in RTL layouts and on small screens; text always carries the meaning." },
            { title: "Premium restraint", body: "Soft pastels, editorial spacing and navy contrast. Decoration never competes with the next learning action." },
          ].map((rule) => (
            <div key={rule.title} className="rounded-xl border border-ink/8 bg-ivory/60 p-3">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Icon name="star" className="h-3.5 w-3.5 text-coral" /> {rule.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">{rule.body}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
