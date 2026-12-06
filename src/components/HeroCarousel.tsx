import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ShoppingBasket, TrendingDown, Truck } from "lucide-react";
import heroImg from "@/assets/hero.jpg";
import { cn, taka } from "@/lib/utils";
import { productImage } from "@/lib/productImage";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";

// Optional cut-out of a person on a transparent/flat dark-green background: src/assets/hero-person.png (jpg/webp ok). Falls back to hero.jpg.
const heroPerson = Object.values(import.meta.glob("/src/assets/hero-person.*", { eager: true, query: "?url", import: "default" }))[0] as string | undefined;
const stepImgs = import.meta.glob("/src/assets/how-it-works-{1,3}.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const stepImg = (n: number) => stepImgs[`/src/assets/how-it-works-${n}.jpg`];

const INTERVAL = 6000;
const H = "text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl";
const photo = "absolute inset-0 h-full w-full object-cover [mask-image:linear-gradient(to_top,black_70%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent,black_35%)]";

type Slide = { key: string; bg: string; accent: string; pill: React.ReactNode; title: React.ReactNode; text: string; side: React.ReactNode };

/** Looping hero carousel. Slides only exist when their claim is true (price drops today, baskets enabled). */
export function HeroCarousel() {
  const db = useDb();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  const drops = useMemo(() => db.products.filter((p) => p.active && priceDelta(p) < 0).sort((a, b) => priceDelta(a) - priceDelta(b)), [db.products]);
  const hasBaskets = db.settings.features.baskets && db.baskets.some((b) => b.active);

  const slides: Slide[] = useMemo(() => {
    const list: Slide[] = [{
      key: "main", bg: "#063E27", accent: "#F39C12",
      pill: <><Truck size={16} />আজ রাতে অর্ডার → কাল সকালে সবজি</>,
      title: <>টাটকা <span className="text-[color:var(--hero-accent)]">সবজি</span>, সকালে দরজায়</>,
      text: "আগের দিন অর্ডার করুন। আমরা সকালে বাজার থেকে কিনে আপনার বাসায় পৌঁছে দিই। টাকা দেবেন ডেলিভারির সময়।",
      side: heroPerson
        ? <img src={heroPerson} alt="সবজির ঝুড়ি হাতে হাসিমুখে একজন" className="absolute bottom-0 right-0 h-full w-full object-contain object-bottom lg:object-right-bottom" />
        : <img src={heroImg} alt="ফ্ল্যাটের দরজায় টাটকা সবজির ব্যাগ বুঝে নিচ্ছেন একজন গ্রাহক" className="absolute inset-0 h-full w-full object-cover object-[50%_40%] [mask-image:linear-gradient(to_top,black_70%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent,black_35%)]" />,
    }];
    if (drops.length) list.push({
      key: "drops", bg: "#8A2F12", accent: "#FFC857",
      pill: <><TrendingDown size={16} />আজকের বাজারদর</>,
      title: <>আজ <span className="text-[color:var(--hero-accent)]">{drops.length}টি</span> সবজির দাম কমেছে</>,
      text: "বাজারদর কমলে আপনিও কম দামে পান। দাম আনুমানিক, বাজারের আজকের দর অনুযায়ী।",
      side: (
        <div className="absolute inset-0 flex items-center justify-center gap-3 p-4 sm:gap-4 lg:justify-end lg:pr-10">
          {drops.slice(0, 3).map((p) => { const img = productImage(p.id); return (
            <div key={p.id} className="flex w-[30%] max-w-[170px] flex-col gap-1.5">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-white/10">
                {img ? <img src={img} alt={p.bn} className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-5xl">{p.emoji}</span>}
                <span className="absolute right-1.5 top-1.5 rounded-full bg-[color:var(--hero-accent)] px-2 py-0.5 text-xs font-extrabold text-[#1c1c1c]">−{taka(-priceDelta(p))}</span>
              </div>
              <span className="truncate text-sm font-semibold text-white">{p.bn}</span>
            </div>
          ); })}
        </div>
      ),
    });
    if (hasBaskets) list.push({
      key: "baskets", bg: "#5B2A86", accent: "#FFC857",
      pill: <><ShoppingBasket size={16} />প্রি-মেড বাস্কেট</>,
      title: <>এক ক্লিকে <span className="text-[color:var(--hero-accent)]">সপ্তাহের বাজার</span></>,
      text: "একা থাকলে বা ছোট পরিবারের জন্য সাজানো বাস্কেট বেছে নিন। কার্টে এসে দরকার মতো বদলে নিতে পারবেন।",
      side: <img src={stepImg(1) ?? heroImg} alt="" aria-hidden className={photo + " object-[50%_30%]"} />,
    });
    return list;
  }, [drops, hasBaskets]);

  const n = slides.length;
  const cur = Math.min(i, n - 1);
  const go = (d: number) => setI((x) => (Math.min(x, n - 1) + d + n) % n);

  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setI((x) => (Math.min(x, n - 1) + 1) % n), INTERVAL);
    return () => clearInterval(t);
  }, [paused, n]);

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-3 sm:px-6" aria-roledescription="carousel" aria-label="অফার ও খবর" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
      <div className="relative overflow-hidden rounded-2xl bg-[#063E27]">
        <div className="relative grid">
          {slides.map((s, k) => (
            <motion.div key={s.key} aria-hidden={k !== cur} initial={false} animate={{ opacity: k === cur ? 1 : 0, x: k === cur ? 0 : 24 }} transition={{ duration: 0.5 }} style={{ backgroundColor: s.bg, "--hero-accent": s.accent } as React.CSSProperties} className={cn("relative col-start-1 row-start-1 grid overflow-hidden lg:min-h-[440px] lg:grid-cols-[1.1fr_1fr]", k !== cur && "pointer-events-none")}>
              <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -left-20 -top-24 h-[520px] w-[520px] text-white opacity-[0.05]"><path fill="currentColor" d="M200 20c90 0 170 70 170 170 0 120-110 190-200 190S30 300 30 200C30 100 110 20 200 20Z" /></svg>
              <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -bottom-32 left-1/3 h-[420px] w-[420px] text-white opacity-[0.05]"><circle cx="200" cy="200" r="180" fill="currentColor" /></svg>
              <div className="relative z-10 flex flex-col items-start gap-5 p-6 pb-14 sm:p-10 sm:pb-14 lg:justify-center lg:pr-0">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-white">{s.pill}</span>
                {k === 0 ? <h1 className={H}>{s.title}</h1> : <h2 className={H}>{s.title}</h2>}
                <p className="max-w-lg text-base text-white/80 sm:text-lg">{s.text}</p>
              </div>
              <div className="relative h-64 sm:h-80 lg:h-auto">{s.side}</div>
            </motion.div>
          ))}
        </div>
        {n > 1 && (
          <>
            <div className="absolute bottom-4 left-6 z-20 flex items-center gap-2 sm:left-10">
              {slides.map((s, k) => <button key={s.key} type="button" aria-label={`স্লাইড ${k + 1}`} aria-current={k === cur} onClick={() => setI(k)} className={cn("h-2 rounded-full transition-all", k === cur ? "w-7" : "w-2 bg-white/40 hover:bg-white/70")} style={k === cur ? { backgroundColor: s.accent } : undefined} />)}
            </div>
            <div className="absolute bottom-3 right-4 z-20 hidden gap-2 sm:flex">
              <button type="button" aria-label="আগেরটি" onClick={() => go(-1)} className="grid size-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronLeft size={18} /></button>
              <button type="button" aria-label="পরেরটি" onClick={() => go(1)} className="grid size-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronRight size={18} /></button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
