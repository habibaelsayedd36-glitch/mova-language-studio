import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Icon } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const links = [
    { href: "/admin", label: "Overview", icon: "grid" },
    { href: "/admin/programs", label: "Programmes", icon: "cap" },
    { href: "/admin/content", label: "Content", icon: "book" },
    { href: "/admin/users", label: "Users", icon: "users" },
    { href: "/admin/ai", label: "AI usage", icon: "spark" },
  ];
  return (
    <div className="space-y-4">
      <div className="mova-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-navy text-ivory">
            <Icon name="shield" className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-lavender-deep">MOVA administration</p>
            <p className="text-sm font-semibold text-ink">Content, people and platform operations</p>
          </div>
        </div>
        <nav className="mova-scroll flex max-w-full gap-1 overflow-x-auto">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 text-[0.72rem] font-semibold text-ink-soft transition hover:border-lavender/40 hover:text-ink">
              <Icon name={link.icon} className="h-3.5 w-3.5" /> {link.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
