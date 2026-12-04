"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { characterByCode } from "@/content/characters";

const ICON_PATHS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5.5 9.5V21h5v-6h3v6h5V9.5",
  book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5ZM20 18v3H6.5",
  spark: "M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8",
  chat: "M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12Z",
  mic: "M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3ZM5 11a7 7 0 0 0 14 0M12 18v3",
  headphones: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1v-5Zm16 0h-3v6h2a1 1 0 0 0 1-1v-5Z",
  cards: "M4 7h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm4-3h12a2 2 0 0 1 2 2v9",
  scale: "M12 3v18M5 7h14M7 7l-3 7h6L7 7Zm10 0-3 7h6l-3-7Z",
  bolt: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0V4ZM5 5h3v3a3 3 0 0 1-3-3Zm14 0h-3v3a3 3 0 0 0 3-3ZM12 13v4m-4 4h8m-6-4h4",
  chart: "M4 20V10m5 10V4m5 16v-7m5 7V7",
  users: "M16 18v-1a4 4 0 0 0-8 0v1M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 7v-1a3.5 3.5 0 0 0-3-3.4M4 18v-1a3.5 3.5 0 0 1 3-3.4",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 0-.2-1.8l2-1.6-2-3.4-2.4.8a8 8 0 0 0-3-1.8L14 1h-4l-.4 2.2a8 8 0 0 0-3 1.8l-2.4-.8-2 3.4 2 1.6a8 8 0 0 0 0 3.6l-2 1.6 2 3.4 2.4-.8a8 8 0 0 0 3 1.8L10 23h4l.4-2.2a8 8 0 0 0 3-1.8l2.4.8 2-3.4-2-1.6c.1-.6.2-1.2.2-1.8Z",
  bell: "M18 8a6 6 0 1 0-12 0c0 6-3 7-3 7h18s-3-1-3-7M10.5 20a2 2 0 0 0 3 0",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.2-11a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2 1-1.2 2M12 17.5h.01",
  shield: "M12 3 4.5 6v6c0 4.5 3.2 7.6 7.5 9 4.3-1.4 7.5-4.5 7.5-9V6L12 3Z",
  check: "m4 12.5 5 5L20 6.5",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  play: "M7 4l13 8-13 8V4Z",
  flame: "M12 3c3 4 5 5.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-5 .5 1.5 1.5 2 2.5 2C12 7 12 5 12 3Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3Z",
  menu: "M4 7h16M4 12h16M4 17h16",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  close: "m6 6 12 12M18 6 6 18",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 4 5 5-5 5m5-5H9",
  send: "m3 21 18-9L3 3l4 9-4 9Z",
  speaker: "M11 5 6 9H3v6h3l5 4V5Zm4 3a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14",
  star: "m12 3 2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.8 6.5 19.7l1.3-6.1L3.2 9.4l6.2-.7L12 3Z",
  eye: "M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Zm10 2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  plus: "M12 5v14M5 12h14",
  cap: "M2 8l10-4 10 4-10 4L2 8Zm4 3v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5",
};

export function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof ICON_PATHS | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={ICON_PATHS[name] ?? ICON_PATHS.spark} />
    </svg>
  );
}

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center rounded-[0.9rem] bg-navy text-ivory shadow-sm">
        <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true" fill="none">
          <path d="M5 25V8l6.5 7L18 8v17" stroke="#FBF7F1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 25V11" stroke="#E4654F" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="22" cy="7" r="2" fill="#E4654F" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={`font-display text-[1.28rem] font-semibold tracking-[0.14em] ${light ? "text-ivory" : "text-ink"}`}>MOVA</span>
          <span className={`mt-1 text-[0.56rem] font-semibold uppercase tracking-[0.24em] ${light ? "text-ivory/70" : "text-ink-muted"}`}>
            Learn · Live More
          </span>
        </span>
      )}
    </span>
  );
}

type ButtonProps = {
  children: ReactNode;
  href?: string;
  variant?: "primary" | "coral" | "ghost" | "soft";
  size?: "sm" | "md" | "lg";
  className?: string;
  prefetch?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ children, href, variant = "primary", size = "md", className = "", prefetch, ...rest }: ButtonProps) {
  const sizeClass = size === "sm" ? "!px-4 !py-2 !text-[0.8rem]" : size === "lg" ? "!px-6 !py-3.5 !text-[0.98rem]" : "";
  const variantClass =
    variant === "coral" ? "mova-btn-coral" : variant === "ghost" ? "mova-btn-ghost" : variant === "soft" ? "mova-btn-soft" : "mova-btn-primary";
  const classes = `mova-btn ${variantClass} ${sizeClass} ${className}`;
  if (href) {
    return (
      <Link href={href} className={classes} prefetch={prefetch}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}

export function Card({ children, className = "", tone = "default" }: { children: ReactNode; className?: string; tone?: "default" | "lavender" | "powder" | "coral" | "teal" | "navy" }) {
  const tones: Record<string, string> = {
    default: "",
    lavender: "!bg-lavender-soft/45",
    powder: "!bg-powder/45",
    coral: "!bg-coral-soft/45",
    teal: "!bg-teal-soft/45",
    navy: "!bg-navy !text-ivory !border-navy",
  };
  return <div className={`mova-card ${tones[tone]} ${className}`}>{children}</div>;
}

export function Pill({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: "neutral" | "lavender" | "coral" | "teal" | "navy" | "powder"; className?: string }) {
  const tones: Record<string, string> = {
    neutral: "",
    lavender: "!bg-lavender-soft !text-lavender-deep !border-lavender/25",
    coral: "!bg-coral-soft !text-coral !border-coral/25",
    teal: "!bg-teal-soft !text-teal !border-teal/25",
    navy: "!bg-navy !text-ivory !border-navy",
    powder: "!bg-powder !text-ink !border-powder-deep/40",
  };
  return <span className={`mova-pill ${tones[tone]} ${className}`}>{children}</span>;
}

export function Progress({ value, tone = "lavender", className = "" }: { value: number; tone?: "lavender" | "coral" | "teal" | "navy" | "powder"; className?: string }) {
  const tones: Record<string, string> = {
    lavender: "bg-lavender",
    coral: "bg-coral",
    teal: "bg-teal",
    navy: "bg-navy",
    powder: "bg-powder-deep",
  };
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-ink/8 ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${tones[tone]} transition-[width] duration-500`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function SectionHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-lavender-deep">{eyebrow}</p>}
        <h2 className="font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">{title}</h2>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function CharacterBubble({
  code,
  size = 56,
  className = "",
  ring = true,
}: {
  code?: string | null;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const character = characterByCode(code);
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-ivory-deep ${ring ? "ring-2 ring-white" : ""} ${className}`}
      style={{ width: size, height: size, boxShadow: ring ? "0 6px 18px -10px rgba(20,28,53,0.6)" : undefined }}
    >
      <Image src={character.image} alt={`${character.name}, ${character.role}`} width={size * 2} height={size * 2} className="h-full w-full object-cover object-top" />
    </span>
  );
}

export function CharacterPanel({
  code,
  message,
  title,
  className = "",
}: {
  code?: string | null;
  message: string;
  title?: string;
  className?: string;
}) {
  const character = characterByCode(code);
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <CharacterBubble code={character.code} size={48} />
      <div className="min-w-0">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-ink-muted">
          {character.name} · {title ?? character.role}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{message}</p>
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = "default" }: { label: string; value: ReactNode; hint?: string; icon?: string; tone?: "default" | "lavender" | "coral" | "teal" | "powder" }) {
  const tones: Record<string, string> = {
    default: "bg-ivory-deep/70 text-ink",
    lavender: "bg-lavender-soft text-lavender-deep",
    coral: "bg-coral-soft text-coral",
    teal: "bg-teal-soft text-teal",
    powder: "bg-powder text-ink",
  };
  return (
    <div className="mova-card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</span>
        {icon && (
          <span className={`grid h-7 w-7 place-items-center rounded-full ${tones[tone]}`}>
            <Icon name={icon} className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-2xl leading-none text-ink">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, body, action, icon = "spark" }: { title: string; body: string; action?: ReactNode; icon?: string }) {
  return (
    <div className="mova-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-lavender-soft text-lavender-deep">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <h3 className="font-display text-lg text-ink">{title}</h3>
      <p className="max-w-md text-sm text-ink-muted">{body}</p>
      {action}
    </div>
  );
}

export function NavLink({
  href,
  icon,
  label,
  className = "",
  variant = "sidebar",
}: {
  href: string;
  icon?: string;
  label: string;
  className?: string;
  variant?: "sidebar" | "mobile";
}) {
  const pathname = usePathname();
  const active = href === "/home" ? pathname === "/home" : pathname === href || pathname.startsWith(`${href}/`);
  if (variant === "mobile") {
    return (
      <Link
        href={href}
        className={`flex flex-col items-center gap-1 px-1 py-2.5 text-[0.62rem] font-semibold transition ${
          active ? "text-coral" : "text-ink-muted hover:text-ink"
        }`}
        aria-current={active ? "page" : undefined}
      >
        {icon && <Icon name={icon} className="h-[1.15rem] w-[1.15rem]" />}
        <span className="truncate">{label}</span>
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-[0.86rem] font-medium transition ${
        active ? "bg-navy text-ivory shadow-sm" : "text-ink-soft hover:bg-ink/[0.045] hover:text-ink"
      } ${className}`}
      aria-current={active ? "page" : undefined}
    >
      {icon && <Icon name={icon} className={`h-[1.05rem] w-[1.05rem] ${active ? "text-powder" : "text-ink-muted group-hover:text-ink-soft"}`} />}
      <span className="truncate">{label}</span>
    </Link>
  );
}

export function LevelBadge({ level }: { level: string }) {
  return <Pill tone="lavender">{level}</Pill>;
}

export function Sparkline({ values, tone = "#7d6bd0" }: { values: number[]; tone?: string }) {
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => `${(index / Math.max(1, values.length - 1)) * 100},${34 - (value / max) * 30}`).join(" ");
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-10 w-full" aria-hidden="true">
      <polyline points={points} fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
