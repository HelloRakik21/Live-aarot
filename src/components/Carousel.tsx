import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Carousel({ title, to, children }: { title: string; to?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const btn = "grid h-9 w-9 place-items-center rounded-full bg-muted hover:bg-accent";
  return (
    <section className="py-4">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-xl font-bold">{title}</h2>
        {to && <Link to={to} className="ml-auto text-sm font-semibold text-primary hover:underline">সব দেখুন <ChevronRight className="inline" size={14} /></Link>}
        <div className={`${to ? "" : "ml-auto "}hidden gap-2 sm:flex`}>
          <button className={btn} onClick={() => go(-1)} aria-label="আগে"><ChevronLeft size={18} /></button>
          <button className={btn} onClick={() => go(1)} aria-label="পরে"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div ref={ref} className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </section>
  );
}
