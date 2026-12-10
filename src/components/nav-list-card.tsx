import { Link } from "react-router-dom";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn, toBn } from "@/lib/utils";

export type NavListItem = { key: string; label: string; Icon: LucideIcon; to?: string; onClick?: () => void; active?: boolean; danger?: boolean; count?: number };

/** A titled card holding a list of nav rows: icon tile, label, chevron. The active row is filled. */
export function NavListCard({ title, items, className, chevron = true, collapsed, onToggle }: { title?: string; items: NavListItem[]; className?: string; chevron?: boolean; collapsed?: boolean; onToggle?: () => void }) {
  return (
    <nav aria-label={title} className={cn("overflow-hidden rounded-2xl border bg-card", className)}>
      {title && (onToggle ? <button type="button" onClick={onToggle} aria-expanded={!collapsed} className="flex w-full items-center justify-between px-4 pb-1 pt-3.5 text-xs font-bold tracking-wide text-muted-foreground hover:text-foreground">{title}<ChevronRight size={14} className={cn("transition-transform", !collapsed && "rotate-90")} /></button> : <p className="px-4 pb-1 pt-3.5 text-xs font-bold tracking-wide text-muted-foreground">{title}</p>)}
      <ul className={cn("flex flex-col gap-0.5 p-1.5", collapsed && "hidden")}>
        {items.map(({ key, label, Icon, to, onClick, active, danger, count }) => {
          const cls = cn(
            "group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-[14px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            active ? "bg-foreground text-background" : danger ? "text-destructive hover:bg-error-soft" : "hover:bg-accent",
          );
          const inner = (
            <>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition-colors", active ? "bg-background/15" : danger ? "bg-error-soft" : "bg-muted group-hover:bg-card")}><Icon size={17} /></span>
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {!!count && <span aria-label={`${count} টি নতুন`} className={cn("grid h-6 min-w-6 shrink-0 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums", active ? "bg-background text-foreground" : "bg-destructive text-white")}>{count > 99 ? "99+" : toBn(count)}</span>}
              {chevron && !danger && <ChevronRight size={16} className={cn("shrink-0 transition-transform group-hover:translate-x-0.5", active ? "opacity-70" : "text-muted-foreground")} />}
            </>
          );
          return (
            <li key={key}>
              {to ? <Link to={to} onClick={onClick} aria-current={active ? "page" : undefined} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
