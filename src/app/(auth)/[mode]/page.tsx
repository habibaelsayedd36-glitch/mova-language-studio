import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-flow";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/ui";

const MODES = ["login", "register", "forgot-password", "reset-password"] as const;
type Mode = (typeof MODES)[number];

const COPY: Record<Mode, { quote: string; character: string; supporting: string }> = {
  login: {
    quote: "You do not need more motivation. You need a smaller first step.",
    character: "maya",
    supporting: "Your streak, vocabulary and lesson history are exactly where you left them.",
  },
  register: {
    quote: "The first sentence is always the hardest. After that, it is just practice.",
    character: "adam",
    supporting: "Ten languages, a complete CEFR curriculum and an AI tutor. Free, permanently.",
  },
  "forgot-password": {
    quote: "Progress is never lost — including access to it.",
    character: "nora",
    supporting: "We generate a secure, single-use reset link for this deployment.",
  },
  "reset-password": {
    quote: "A fresh password, and your learning history stays intact.",
    character: "nora",
    supporting: "Reset links expire after one hour and can only be used once.",
  },
};

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ token?: string; reset?: string }>;
}) {
  const { mode } = await params;
  const { token } = await searchParams;
  if (!MODES.includes(mode as Mode)) redirect("/login");
  const user = await getCurrentUser();
  if (user && (mode === "login" || mode === "register")) redirect(user.onboardingComplete ? "/home" : "/onboarding");
  const typedMode = mode as Mode;
  const formMode = typedMode === "forgot-password" ? "forgot" : typedMode === "reset-password" ? "reset" : (typedMode as "login" | "register");
  const copy = COPY[typedMode];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-navy lg:block">
        <Image src="/hero-cinematic.jpg" alt="" width={1000} height={1200} className="h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-navy/20" />
        <div className="absolute inset-0 flex flex-col justify-between p-8 text-ivory">
          <Link href="/" aria-label="MOVA home">
            <Logo light />
          </Link>
          <div>
            <div className="relative mb-5 h-24 w-24 overflow-hidden rounded-2xl ring-1 ring-ivory/30">
              <Image src="/characters/maya.png" alt="Maya, MOVA learning guide" width={200} height={240} className="h-full w-full object-cover object-top" />
            </div>
            <blockquote className="max-w-md font-display text-[1.8rem] leading-snug">“{copy.quote}”</blockquote>
            <p className="mt-3 max-w-sm text-sm text-ivory/70">{copy.supporting}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["10 languages", "A1–C2 curriculum", "Always free"].map((item) => (
                <span key={item} className="rounded-full border border-ivory/20 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ivory/80">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mova-shell flex min-h-screen flex-col">
        <div className="flex items-center justify-between p-4 lg:hidden">
          <Link href="/">
            <Logo />
          </Link>
          <Link href="/" className="text-xs font-semibold text-ink-muted">
            Back to site
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-8">
          <AuthForm mode={formMode} token={token} />
        </div>
      </div>
    </div>
  );
}
