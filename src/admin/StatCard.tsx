import type { ReactNode } from "react";
import { type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { T, type Tone } from "./tone";

export type StatCardProps = { icon: LucideIcon; tone: Tone; label: string; value: ReactNode; unit?: string; sub?: ReactNode; bar?: { pct: number; caption: string }; to?: string };

/** KPI tile: a quiet label, one figure, one line of context. Colour appears only when the number needs attention (amber/red) or on the progress bar of the lead card. */
export function StatCard({ icon: Icon, tone, label, value, unit, sub, bar, to }: StatCardProps) {
  const alert = tone === "amber" || tone === "red";
  return (
    <div className={`group relative flex flex-col gap-1 overflow-hidden rounded-xl border bg-card px-4 py-3.5 transition-colors ${to ? "hover:bg-accent/50" : ""}`}>
      {tone !== "gray" && <span className={`absolute inset-x-0 top-0 h-[3px] ${T[tone].bar}`} aria-hidden />}
      {to && <Link to={to} className="absolute inset-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${label}: বিস্তারিত দেখুন`} />}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className={`grid size-7 shrink-0 place-items-center rounded-lg ${T[tone].chip}`}><Icon size={15} /></span>
        <span className="min-w-0 flex-1 truncate font-semibold text-foreground">{label}</span>
        {alert && <span className={`size-2 shrink-0 rounded-full ${tone === "red" ? "bg-destructive" : "bg-[#F59E0B]"}`} aria-hidden />}
      </div>
      <p className="mt-1 flex items-baseline gap-1.5 tabular-nums"><span className={`text-[28px] font-semibold leading-9 ${tone === "gray" ? "text-foreground" : T[tone].ink}`}>{value}</span>{unit && <span className="text-sm text-muted-foreground">{unit}</span>}</p>
      {sub && <p className="text-sm leading-5 text-muted-foreground">{sub}</p>}
      {bar && <div className="mt-2 flex items-center gap-2.5"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-[width] ${T[tone].bar}`} style={{ width: `${Math.min(100, Math.max(bar.pct, 3))}%` }} /></div><span className="shrink-0 text-[13px] text-muted-foreground">{bar.caption}</span></div>}
    </div>
  );
}
