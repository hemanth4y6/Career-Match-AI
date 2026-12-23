import { ReactNode } from "react";
import { Link } from "react-router-dom";

export const inputClass =
  "w-full rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accent/10";
export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-150 hover:-translate-y-px hover:bg-accentHover active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition duration-150 hover:-translate-y-px hover:border-accent/40 hover:text-accent active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";
export const dangerButton =
  "inline-flex items-center justify-center rounded-xl border border-danger/20 bg-dangerFill px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10";

export type IconName =
  | "home"
  | "target"
  | "resume"
  | "learning"
  | "opportunity"
  | "profile"
  | "logout"
  | "arrow"
  | "arrowDown"
  | "arrowUp"
  | "upload"
  | "check"
  | "calendar"
  | "external"
  | "spark"
  | "briefcase"
  | "clock"
  | "chevron";

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const common = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  };

  switch (name) {
    case "home":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5M5.5 9.8V20a1 1 0 0 0 1 1h4v-5.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1V21h4a1 1 0 0 0 1-1V9.8" /></svg>;
    case "target":
      return <svg {...common}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>;
    case "resume":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M14 3v5h5M9 13h6M9 17h4" /></svg>;
    case "learning":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M4 17 10 11l4 4 6-7" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 8h5v5" /></svg>;
    case "opportunity":
      return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="2" /><path strokeLinecap="round" d="M8 9h8M8 13h8M8 17h5" /></svg>;
    case "profile":
      return <svg {...common}><circle cx="12" cy="8" r="3.5" /><path strokeLinecap="round" strokeLinejoin="round" d="M5.5 20a6.5 6.5 0 0 1 13 0" /></svg>;
    case "logout":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" /></svg>;
    case "arrow":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case "arrowDown":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16M6 14l6 6 6-6" /></svg>;
    case "arrowUp":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M12 20V4M6 10l6-6 6 6" /></svg>;
    case "upload":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>;
    case "check":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" /></svg>;
    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path strokeLinecap="round" d="M16 3v4M8 3v4M3 10h18" /></svg>;
    case "external":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5M19 5l-8 8M12 5H5v14h14v-7" /></svg>;
    case "spark":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="m12 3 1.4 4.1L17 9l-3.6 1.9L12 15l-1.4-4.1L7 9l3.6-1.9L12 3ZM5 15l.7 2.3L8 18l-2.3.7L5 21l-.7-2.3L2 18l2.3-.7L5 15Z" /></svg>;
    case "briefcase":
      return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path strokeLinecap="round" d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;
    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M12 7v5l3 2" /></svg>;
    case "chevron":
      return <svg {...common}><path strokeLinecap="round" strokeLinejoin="round" d="m8 10 4 4 4-4" /></svg>;
  }
}

export type PillTone = "slate" | "indigo" | "sage" | "warning" | "danger";

export function Pill({ children, tone = "slate", className = "" }: { children: ReactNode; tone?: PillTone; className?: string }) {
  const tones = {
    slate: "bg-recessed text-secondary",
    indigo: "bg-indigoSoft text-accent",
    sage: "bg-sageFill text-sageInk",
    warning: "bg-warningFill text-warning",
    danger: "bg-dangerFill text-danger",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone: PillTone = status === "closed" || status === "rejected" ? "danger" :
    status === "offer" ? "sage" :
    status === "applied" || status === "interviewing" || status === "interview" ? "indigo" :
    status === "planning" ? "warning" : "slate";
  return <Pill tone={tone} className="capitalize">{status}</Pill>;
}

export function PageTitle({ eyebrow, title, detail, action }: { eyebrow: string; title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-5 border-b border-hairline pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">{eyebrow}</p>
        <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">{title}</h1>
        {detail && <p className="mt-3 max-w-[68ch] text-sm leading-[1.6] text-secondary sm:text-base">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export function Loading({ label = "Loading your workspace..." }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-elevated p-6 text-sm text-secondary">
      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
      {label}
    </div>
  );
}

export function Empty({ title, body, link, to }: { title: string; body: string; link?: string; to?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-hairline bg-recessed/60 px-6 py-12 text-center">
      <div className="mx-auto mb-4 grid h-10 w-10 place-items-center rounded-full bg-indigoSoft text-accent">
        <Icon name="spark" />
      </div>
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">{body}</p>
      {link && to && <Link to={to} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent">{link}<Icon name="arrow" className="h-4 w-4" /></Link>}
    </div>
  );
}

export function ErrorAlert({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl border border-danger/15 bg-dangerFill px-4 py-3 text-sm text-danger">{children}</p>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div>
      {label && <div className="mb-2 flex items-center justify-between text-xs font-semibold text-secondary"><span>{label}</span><span className="font-tabular">{bounded}%</span></div>}
      <div className="h-2 overflow-hidden rounded-full bg-recessed">
        <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-editorial" style={{ width: `${bounded}%` }} />
      </div>
    </div>
  );
}

export function ScoreRing({ value, label = "Match score", size = "lg" }: { value: number; label?: string; size?: "sm" | "lg" }) {
  const bounded = Math.max(0, Math.min(100, value));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - bounded / 100);
  const dimensions = size === "lg" ? "h-32 w-32" : "h-20 w-20";
  const fontSize = size === "lg" ? 18 : 13;
  return (
    <div className="relative inline-grid place-items-center">
      <svg className={dimensions} viewBox="0 0 80 80" role="img" aria-label={`${label} ${Math.round(bounded)}%`}>
          <circle cx="40" cy="40" r={radius} fill="none" stroke="#46546B" strokeWidth="8" />
          <circle className="score-ring" cx="40" cy="40" r={radius} fill="none" stroke="#ABB9FF" strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 40 40)" />
          <text x="40" y="45" textAnchor="middle" fill="currentColor" fontSize={fontSize} fontWeight="700" className="font-tabular">{Math.round(bounded)}%</text>
      </svg>
    </div>
  );
}
