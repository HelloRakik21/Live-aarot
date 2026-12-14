import { Star } from "lucide-react";
import { REVIEWS, type Review } from "@/lib/reviews";
import { cn, fmtNum } from "@/lib/utils";

// Optional photos: src/assets/reviews/<id>.jpg — shown behind the card on hover.
const photos: Record<string, string> = {};
for (const [path, url] of Object.entries(import.meta.glob("/src/assets/reviews/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>)) {
  photos[path.split("/").pop()!.replace(/\.[^.]+$/, "")] = url;
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`৫ এর মধ্যে ${fmtNum(value)}`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block h-4 w-4">
            <Star size={16} className="absolute inset-0 text-current opacity-20" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}><Star size={16} className="fill-current" /></span>
          </span>
        );
      })}
    </span>
  );
}

function Card({ r }: { r: Review }) {
  const photo = photos[r.id];
  return (
    <article tabIndex={0} className={cn("review-card group relative isolate flex min-h-[220px] flex-none flex-col justify-between gap-5 overflow-hidden rounded-3xl border bg-card p-6 outline-none transition-all duration-300", photo ? "hover:border-transparent hover:bg-[#191918] hover:text-white focus-visible:border-transparent focus-visible:bg-[#191918] focus-visible:text-white" : "hover:border-primary/40 hover:bg-soft-green/40 hover:shadow-lg focus-visible:border-primary/40 focus-visible:bg-soft-green/40")}>
      {photo && <img src={photo} alt="" aria-hidden draggable={false} loading="lazy" className="absolute inset-0 -z-20 h-full w-full scale-125 object-cover opacity-0 grayscale transition-all duration-500 [clip-path:circle(0%_at_32px_calc(100%-40px))] group-hover:scale-100 group-hover:opacity-100 group-hover:[clip-path:circle(160%_at_32px_calc(100%-40px))]" />}
      {photo && <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/70 via-black/65 to-black/85 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-[#936100] group-hover:text-inherit group-focus-visible:text-inherit">
          <Stars value={r.rating} />
          <span className="text-sm font-semibold text-foreground group-hover:text-inherit group-focus-visible:text-inherit">{fmtNum(r.rating)}</span>
        </div>
        <p className="text-[15px] leading-relaxed">“{r.text}”</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-soft-green text-base font-bold text-primary ring-2 ring-transparent transition group-hover:bg-card">{r.name.slice(0, 1)}</span>
        <span className="min-w-0"><b className="block truncate text-sm">{r.name}</b><span className="block truncate text-xs text-muted-foreground group-hover:text-inherit group-focus-visible:text-inherit">{r.area}</span></span>
      </div>
    </article>
  );
}

// Three lanes on desktop (alternating up / down), one sideways row on mobile. Pauses on hover. Content is doubled for a seamless loop.
function Lane({ items, dir, className }: { items: Review[]; dir: "up" | "down" | "left"; className?: string }) {
  const loop = [...items, ...items];
  return (
    <div className={`review-lane ${className ?? ""}`}>
      <div className={`review-track review-${dir}`}>
        {loop.map((r, i) => <div key={r.id + i} className="review-item" aria-hidden={i >= items.length || undefined}><Card r={r} /></div>)}
      </div>
    </div>
  );
}

export function Reviews() {
  const lanes = [0, 1, 2].map((n) => REVIEWS.filter((_, i) => i % 3 === n));
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-6" aria-labelledby="reviews-h">
      <div className="mb-6 flex flex-col gap-1.5 sm:mb-8">
        <span className="text-xs font-bold tracking-wider text-primary">গ্রাহকের কথা</span>
        <h2 id="reviews-h" className="text-2xl font-bold sm:text-4xl">যাঁরা নিয়মিত কিনছেন, তাঁরা কী বলছেন</h2>
      </div>
      {/* mobile: one horizontal row */}
      <Lane items={REVIEWS} dir="left" className="review-row md:hidden" />
      {/* md+: three vertical lanes */}
      <div className="hidden gap-3 md:grid md:grid-cols-3">
        {lanes.map((l, i) => <Lane key={i} items={l} dir={i % 2 === 0 ? "up" : "down"} className="review-col" />)}
      </div>
    </section>
  );
}
