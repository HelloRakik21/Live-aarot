import type { ReactNode } from "react";
import { type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { T, type Tone } from "./tone";

export type StatCardProps = { icon: LucideIcon; tone: Tone; label: string; value: ReactNode; unit?: string; sub?: ReactNode; bar?: { pct: number; caption: string }; to?: string };

export function StatCard({ icon: Icon, tone, label, value, unit, sub, bar, to }: StatCardProps) {
  return (
    <div className={`admin-tile relative flex min-w-0 flex-col gap-1 border bg-card p-3 sm:p-4 ${to ? "transition-colors hover:border-primary/50" : ""}`}>
      {to && <Link to={to} className="absolute inset-0 rounded-2xl focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${label} বিস্তারিত দেখুন`} />}
      <div className="flex items-center gap-1.5 text-[13px] font-semibold sm:gap-2 sm:text-sm">
        <span className={`grid size-7 shrink-0 place-items-center rounded-lg sm:size-9 sm:rounded-xl ${T[tone].chip}`}><Icon size={17} /></span>
        {label}
      </div>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
        <span className={`text-2xl font-bold leading-tight [overflow-wrap:anywhere] sm:text-[30px] ${tone === "red" || tone === "amber" ? T[tone].ink : ""}`}>{value}</span>
        {unit && <span className="text-xs text-muted-foreground sm:text-sm">{unit}</span>}
      </p>
      {sub && <p className="text-[13px] leading-5 text-muted-foreground sm:text-sm">{sub}</p>}
      {bar && <div className="mt-auto flex items-center gap-2 pt-1.5">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${T[tone].bar}`} style={{ width: `${Math.min(100, Math.max(bar.pct, 0))}%` }} /></div>
        <span className="text-xs text-muted-foreground">{bar.caption}</span>
      </div>}
    </div>
  );
}
