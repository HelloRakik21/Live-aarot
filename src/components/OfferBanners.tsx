import { useEffect, useRef } from "react";
import wide from "@/assets/banner-wide.jpg";
import promoGreen from "@/assets/promo-green.jpg";
import promoOrange from "@/assets/promo-orange.jpg";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { cn, fmtNum } from "@/lib/utils";

// Optional finished banner images: src/assets/offers/<id>.jpg (png/webp ok), ids: wide, free, pay, drops, best, refund, season.
// When one exists the card is just that picture (no text, no button). Without it the card falls back to the built-in artwork + text.
const offerImgs: Record<string, string> = {};
for (const [path, url] of Object.entries(import.meta.glob("/src/assets/offers/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>)) {
  offerImgs[path.split("/").pop()!.replace(/\.[^.]+$/, "")] = url;
}

type Card = { id: string; hl: string; sub: string; cta: string; to: string; img: string; tone: "light" | "dark"; wide?: boolean };

// Mobile (<sm): picture on top, text underneath (nothing covers the vegetables).
// sm and up: text sits on the empty left half of the picture, like Instacart.
function Banner({ c }: { c: Card }) {
  const dark = c.tone === "dark";
  const full = offerImgs[c.id];
  if (full) return <img src={full} alt={c.hl} loading="lazy" draggable={false} className="aspect-[2/1] w-full rounded-2xl object-cover sm:aspect-[5/2] xl:aspect-[2/1]" />;
  return (
    <div className={cn("group flex flex-col gap-4 sm:relative sm:isolate sm:block sm:overflow-hidden sm:rounded-2xl", "sm:aspect-[5/2] xl:aspect-[2/1]", dark ? "sm:text-white" : "sm:text-[#1C2320]")}>
      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-2xl sm:absolute sm:inset-0 sm:-z-10 sm:aspect-auto sm:rounded-none">
        {c.wide ? (
          <div className="absolute inset-0 bg-[#063E27]">
            {/* 3:1 artwork in a 2:1 slot: solid colour (same as the artwork background) fills the gaps, so nothing is cropped */}
            <img src={c.img} alt="" aria-hidden className="absolute inset-x-0 top-1/2 h-auto w-full -translate-y-1/2 transition-transform duration-500 [mask-image:linear-gradient(to_bottom,transparent,#000_16%,#000_84%,transparent)] group-hover:scale-[1.03]" />
          </div>
        ) : (
          <img src={c.img} alt="" aria-hidden className="h-full w-full object-cover object-right transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
      </div>
      <div className="flex flex-col gap-2.5 sm:h-full sm:max-w-[55%] sm:justify-center sm:gap-2 sm:p-6 lg:gap-3 lg:p-8">
        <h2 className={cn("text-balance font-extrabold leading-tight", "text-xl sm:text-2xl xl:text-xl 2xl:text-2xl")}>
          <mark className="rounded-sm bg-cta px-1.5 text-cta-foreground [box-decoration-break:clone]">{c.hl}</mark>
        </h2>
        <p className={cn("text-pretty leading-snug text-foreground/80", "text-sm", dark ? "sm:text-white/90" : "sm:text-[#1C2320]/80")}>{c.sub}</p>
      </div>
    </div>
  );
}

// Banners only state facts that are true in the store data / site rules. Add a promo by editing the cards below.
export function OfferBanners() {
  const db = useDb();
  const track = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const active = db.areas.filter((a) => a.active);
  const drops = db.products.filter((p) => p.active && priceDelta(p) < 0).length;
  // area.charge 0 means "use the default charge", so the real fee is area.charge || default.
  const free = active.length > 0 && active.every((a) => (a.charge || db.settings.defaultDeliveryCharge) === 0);
  const cards: Card[] = [
    { id: "wide", wide: true, hl: "কাল সকালে টাটকা সবজি", sub: "আজ রাতে অর্ডার করুন, বাজার থেকে দরজায়।", cta: "সবজি দেখুন", to: "/products", img: wide, tone: "dark" },
    free
      ? { id: "free", hl: "ডেলিভারি চার্জ ফ্রি", sub: "সব এলাকায়। আজ রাতে অর্ডার, কাল সকালে দরজায়।", cta: "অর্ডার করুন", to: "/products", img: promoOrange, tone: "light" }
      : { id: "pay", hl: "ডেলিভারির সময় পেমেন্ট", sub: "আগে কোনো টাকা নেই। হাতে পেয়ে ক্যাশ, বিকাশ বা নগদে দিন।", cta: "অর্ডার করুন", to: "/products", img: promoOrange, tone: "light" },
    drops > 0
      ? { id: "drops", hl: `${fmtNum(drops)}টি সবজির দাম কমেছে`, sub: "আজ বাজারে কমে পাওয়া সবজি দেখুন।", cta: "দেখুন", to: "/products?tag=দাম কমেছে", img: promoGreen, tone: "dark" }
      : { id: "best", hl: "আজকের সেরা সবজি", sub: "আজ বাজারে সবচেয়ে ভালো পাওয়া সবজি।", cta: "দেখুন", to: "/products?tag=আজকের সেরা", img: promoGreen, tone: "dark" },
    { id: "refund", hl: "অভিযোগ ও রিফান্ড", sub: "সবজি ঠিক না হলে পৌঁছানোর 1 ঘণ্টার মধ্যে জানান।", cta: "জানুন", to: "/help#faq", img: promoOrange, tone: "light" },
    { id: "season", hl: "মৌসুমি সবজি", sub: "এই সময়ের টাটকা সবজি, সরাসরি বাজার থেকে।", cta: "দেখুন", to: "/products?tag=মৌসুমি", img: promoGreen, tone: "dark" },
  ];
  const step = (d: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const kids = [...el.children] as HTMLElement[];
    const x = el.scrollLeft;
    const atEnd = x + el.clientWidth >= el.scrollWidth - 4;
    if (d === 1) {
      const next = kids.find((k) => k.offsetLeft > x + 4);
      el.scrollTo({ left: atEnd || !next ? 0 : next.offsetLeft, behavior: "smooth" });
    } else {
      const prev = [...kids].reverse().find((k) => k.offsetLeft < x - 4);
      el.scrollTo({ left: prev ? prev.offsetLeft : el.scrollWidth, behavior: "smooth" });
    }
  };
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!hold.current && !document.hidden) step(1); }, 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="flex mx-auto max-w-[1240px] flex-col gap-8 px-4 pt-8 sm:gap-5 sm:px-6" aria-label="অফার">
      <div className="relative" onMouseEnter={() => (hold.current = true)} onMouseLeave={() => (hold.current = false)} onFocus={() => (hold.current = true)} onBlur={() => (hold.current = false)}>
        <div ref={track} className="relative flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {cards.map((c) => (
            <div key={c.id} className={"w-full shrink-0 snap-start xl:w-[calc((100%-1.25rem)/2)]"}><Banner c={c} /></div>
          ))}
        </div>
      </div>
    </section>
  );
}
