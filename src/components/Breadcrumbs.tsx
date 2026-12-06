import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; to?: string };

/** "হোম > সব সবজি > ফল". The last item is the current page (not a link). */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const all: Crumb[] = [{ label: "হোম", to: "/" }, ...items];
  return (
    <nav aria-label="পথ" className={cn("text-sm", className)}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <Fragment key={i}>
              <li className="min-w-0">{c.to && !last ? <Link to={c.to} className="font-medium text-foreground hover:underline">{c.label}</Link> : <span aria-current={last ? "page" : undefined} className="text-muted-foreground">{c.label}</span>}</li>
              {!last && <li aria-hidden className="text-muted-foreground"><ChevronRight size={14} /></li>}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
