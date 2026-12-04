import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/auth-flow";
import { Logo } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listLanguages } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.onboardingComplete) redirect("/home");
  const languages = await listLanguages();

  return (
    <div className="mova-shell min-h-screen">
      <header className="border-b border-ink/8 bg-ivory/80 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Logo />
          <Link href="/" className="text-xs font-semibold text-ink-muted hover:text-ink">
            Exit setup
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-4xl justify-center px-4 py-8 sm:py-12">
        <OnboardingWizard
          locale={user.uiLocale}
          languages={languages.map((language) => ({
            id: language.id,
            code: language.code,
            name: language.name,
            nativeName: language.nativeName,
            dir: language.dir,
          }))}
        />
      </main>
    </div>
  );
}
