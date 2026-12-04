import { NextResponse, type NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notifications, passwordResets, sessions, users } from "@/db/schema";
import { createSession, destroySession, DEMO_CREDENTIALS } from "@/lib/auth";
import { hashPassword, randomToken, sha256, verifyPassword } from "@/lib/password";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function bad(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  let body: Record<string, unknown> = {};
  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("application/json")) {
      body = (await request.json()) as Record<string, unknown>;
    } else {
      const form = await request.formData();
      body = Object.fromEntries(form.entries());
    }
  } catch {
    body = {};
  }
  const wantsJson = contentType.includes("application/json");
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  try {
    switch (action) {
      case "register": {
        if (!name || name.length < 2) return bad("Please enter your name (at least 2 characters).");
        if (!EMAIL_RE.test(email)) return bad("Enter a valid email address.");
        if (password.length < 8) return bad("Use a password with at least 8 characters.");
        const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
        if (existing.length) return bad("An account with this email already exists. Try signing in.");
        const [created] = await db
          .insert(users)
          .values({ email, name, passwordHash: hashPassword(password), uiLocale: "en" })
          .returning({ id: users.id });
        await db.insert(notifications).values({
          userId: created.id,
          title: "Welcome to MOVA",
          body: "Choose your languages and learning goals. Maya will build your first week around them.",
          kind: "system",
          href: "/onboarding",
        });
        await createSession(created.id);
        if (wantsJson) return NextResponse.json({ ok: true, redirect: "/onboarding" });
        return redirectTo(request, "/onboarding");
      }
      case "login": {
        if (!EMAIL_RE.test(email) || !password) return bad("Enter your email and password.");
        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (!user || !verifyPassword(password, user.passwordHash)) return bad("Those credentials do not match our records.", 401);
        await createSession(user.id);
        const target = user.onboardingComplete ? "/home" : "/onboarding";
        if (wantsJson) return NextResponse.json({ ok: true, redirect: target });
        return redirectTo(request, target);
      }
      case "logout": {
        await destroySession();
        return redirectTo(request, "/");
      }
      case "demo": {
        const [user] = await db.select().from(users).where(eq(users.email, DEMO_CREDENTIALS.email)).limit(1);
        if (!user) return bad("The demo account is not available. Run the MOVA seed script.", 503);
        await createSession(user.id);
        return redirectTo(request, "/home");
      }
      case "forgot": {
        if (!EMAIL_RE.test(email)) return bad("Enter a valid email address.");
        const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
        if (!user) {
          return NextResponse.json({
            ok: true,
            message:
              "If an account exists for that address, a reset link has been created. Transactional email is not configured in this deployment, so ask your administrator for the link.",
          });
        }
        const token = randomToken();
        await db.insert(passwordResets).values({
          userId: user.id,
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + 3600000),
        });
        return NextResponse.json({
          ok: true,
          resetPath: `/reset-password?token=${token}`,
          message:
            "Reset link created for this deployment. Transactional email is not configured, so the secure link is shown here instead of being emailed.",
        });
      }
      case "reset": {
        const token = typeof body.token === "string" ? body.token.trim() : "";
        if (!token) return bad("This reset link is incomplete.");
        if (password.length < 8) return bad("Use a password with at least 8 characters.");
        const [record] = await db
          .select()
          .from(passwordResets)
          .where(and(eq(passwordResets.tokenHash, sha256(token)), gt(passwordResets.expiresAt, new Date()), isNull(passwordResets.usedAt)))
          .limit(1);
        if (!record) return bad("This reset link has expired. Request a new one.", 410);
        await db.update(users).set({ passwordHash: hashPassword(password) }).where(eq(users.id, record.userId));
        await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, record.id));
        await db.delete(sessions).where(eq(sessions.userId, record.userId));
        if (wantsJson) return NextResponse.json({ ok: true, redirect: "/login?reset=1" });
        return redirectTo(request, "/login?reset=1");
      }
      default:
        return bad("Unknown authentication action.", 404);
    }
  } catch (error) {
    console.error("auth error", error);
    return bad("Something went wrong. Please try again.", 500);
  }
}
