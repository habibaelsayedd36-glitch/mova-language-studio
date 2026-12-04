import Link from "next/link";
import { PlacementTest } from "@/components/auth-flow";
import { CharacterBubble, Logo, Pill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getPlacementItems } from "@/lib/queries";
import { db } from "@/db";
import { languages } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function PlacementPage() {
  const user = await requireUser();
  const items = user.targetLanguageId ? await getPlacementItems(user.targetLanguageId) : [];
  const languageName = user.targetLanguageId ? await getLanguageName(user.targetLanguageId) : "your target language";

  return (
    <div className="mova-shell min-h-screen">
      <header className="border-b border-ink/8 bg-ivory/80 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Logo />
          <Link href="/home" className="text-xs font-semibold text-ink-muted hover:text-ink">
            Skip for now
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CharacterBubble code="nora" size={40} />
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-lavender-deep">Placement test</p>
              <h1 className="font-display text-2xl text-ink">Find your exact starting level</h1>
            </div>
          </div>
          <Pill tone="teal">8 questions · about 4 minutes</Pill>
        </div>
        <p className="mb-5 text-sm leading-relaxed text-ink-muted">
          Nora uses these questions to place you between A1 and B2. The result sets your tutor level and recommends a
          programme. You can retake it any time from Settings.
        </p>
        <PlacementTest
          languageName={languageName}
          items={items.map((item) => ({
            id: item.id,
            prompt: item.prompt,
            instructions: item.instructions,
            payload: { options: item.payload.options, answer: item.payload.answer },
            level: item.level,
          }))}
        />
      </main>
    </div>
  );
}

async function getLanguageName(languageId: number) {
  const rows = await db.select({ name: languages.name }).from(languages).where(eq(languages.id, languageId)).limit(1);
  return rows[0]?.name ?? "your target language";
}
