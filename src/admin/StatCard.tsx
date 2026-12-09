import type { ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { T, type Tone } from "./tone";

export type StatCardProps = { icon: LucideIcon; tone: Tone; label: string; value: ReactNode; unit?: string; sub?: ReactNode; bar?: { pct: number; caption: string }; to?: string; hero?: boolean };

/** KPI tile shared by the dashboard and reports: tinted by tone, optional progress bar, optional link. */
export function StatCard({ icon: Icon, tone: tone0, label, value, unit, sub, bar, to, hero }: StatCardProps) {
  // Only the hero card and cards that need attention (amber/red) are tinted; calm ones stay neutral so colour keeps its signal.
  const tone: Tone = hero || tone0 === "amber" || tone0 === "red" ? tone0 : "gray";
  return (
    <Card className={`group relative gap-3 p-4 shadow-none transition-all ${to ? "hover:-translate-y-0.5 hover:shadow-md" : ""} ${T[tone].card}`}>
      {to && <Link to={to} className="absolute inset-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${label}: বিস্তারিত দেখুন`} />}
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-card shadow-sm"><Icon size={18} className={T[tone].ink} /></span>
        <span className={`min-w-0 flex-1 text-sm font-bold ${tone === "gray" ? "text-muted-foreground" : T[tone].ink}`}>{label}</span>
        {to && <ChevronRight size={16} className={`shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 ${T[tone].ink}`} />}
      </div>
      <p className="flex items-baseline gap-2"><span className={`text-3xl font-black leading-none ${T[tone].ink}`}>{value}</span>{unit && <span className="text-sm font-semibold text-muted-foreground">{unit}</span>}</p>
      {bar && <div><div className="h-1.5 overflow-hidden rounded-full bg-card/80"><div className={`h-full rounded-full transition-all ${T[tone].bar}`} style={{ width: `${Math.min(100, Math.max(bar.pct, 3))}%` }} /></div><p className="mt-1 text-xs font-semibold text-muted-foreground">{bar.caption}</p></div>}
      {sub && <p className="text-[13px] text-muted-foreground">{sub}</p>}
    </Card>
  );
}
