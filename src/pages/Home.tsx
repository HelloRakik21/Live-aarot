import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Check, ClipboardCheck, MessageSquareWarning, RefreshCw, ShoppingBasket, Truck, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import heroImg from "@/assets/hero.jpg";
import { AreaMap } from "@/components/AreaMap";
import { OfferBanners } from "@/components/OfferBanners";
import { TopSelling } from "@/components/TopSelling";
import { Baskets } from "@/components/Baskets";
import { Carousel } from "@/components/Carousel";
import { ProductCard } from "@/components/ProductCard";
import { productImage } from "@/lib/productImage";
import { priceDelta } from "@/lib/rules";
import type { Product } from "@/lib/types";
import { cartFill, selectArea } from "@/lib/actions";
import { useCustomer, useOrdering } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtDate } from "@/lib/time";

// Optional photos for the 4 steps: src/assets/how-it-works-1.jpg ... how-it-works-4.jpg (png/webp ok).
// Optional cut-out of a person on a transparent/flat dark-green background: src/assets/hero-person.png (jpg/webp ok). Falls back to hero.jpg.
const heroPerson = Object.values(import.meta.glob("/src/assets/hero-person.*", { eager: true, query: "?url", import: "default" }))[0] as string | undefined;
const howImgs: (string | undefined)[] = [];
for (const [path, url] of Object.entries(import.meta.glob("/src/assets/how-it-works-*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>)) {
  const n = Number(path.match(/how-it-works-(\d+)\./)?.[1]);
  if (n >= 1 && n <= 4) howImgs[n - 1] = url;
}

const STEPS: { t: string; d: string; Icon: LucideIcon; e: string }[] = [
  { t: "সবজি বাছুন", d: "এলাকা বাছাই করে কার্টে যোগ করুন। লগইন লাগবে না। দাম বাজারদরে আনুমানিক।", Icon: ShoppingBasket, e: "🛒" },
  { t: "অর্ডার নিশ্চিত করুন", d: "ঠিকানা আর সময় দিন। এখন কোনো টাকা দিতে হবে না।", Icon: ClipboardCheck, e: "📝" },
  { t: "সকালে বুঝে নিন", d: "বাজার থেকে কিনে আপনার দরজায়। হাতে পেয়ে নগদ বা বিকাশে দিন।", Icon: Truck, e: "🛵" },
  { t: "অভিযোগ ও রিফান্ড", d: "পৌঁছানোর পর ১ ঘণ্টার মধ্যে জানান।", Icon: MessageSquareWarning, e: "💬" },
];

// One accent per step so the four cards read differently: green = choose, blue = confirm, amber = on the way, red = problem.
const ACCENT = [
  { solid: "#1F8A4C", soft: "#E3F4E3", pill: "#B7F59A" },
  { solid: "#2A5BD7", soft: "#E6EEFB", pill: "#BFD4FA" },
  { solid: "#D97706", soft: "#FFF1D6", pill: "#FFD98A" },
  { solid: "#D93838", soft: "#FDE8E8", pill: "#FBC0C0" },
];
type Accent = (typeof ACCENT)[number];
const row = "flex items-center justify-between gap-2 rounded-lg bg-muted px-2.5 py-1.5 text-[13px]";
const btn = "mt-2.5 block rounded-full py-2 text-center text-[13px] font-bold text-white";
/** Small illustrative UI card shown over the step photo. Only uses real store data (products, area, delivery date). */
function StepCard({ step, products, areaName, date, a }: { step: number; products: Product[]; areaName?: string; date: string; a: Accent }) {
  if (step === 0) return (
    <>
      <p className="mb-2 text-sm font-bold">আজকের সবজি</p>
      <div className="grid grid-cols-4 gap-1.5">
        {products.slice(0, 8).map((p) => <span key={p.id} className="grid aspect-square place-items-center overflow-hidden rounded-md bg-muted text-lg">{productImage(p.id) ? <img src={productImage(p.id)} alt="" className="h-full w-full object-cover" /> : p.emoji}</span>)}
      </div>
    </>
  );
  if (step === 1) return (
    <>
      <p className="mb-2 text-sm font-bold">অর্ডার নিশ্চিত করুন</p>
      <div className="flex flex-col gap-1.5">
        <p className={row}><span className="text-muted-foreground">ডেলিভারি</span><b>{fmtDate(date)} সকাল</b></p>
        <p className={row}><span className="text-muted-foreground">এলাকা</span><b>{areaName ?? "বাছাই করুন"}</b></p>
        <p className={row}><span className="text-muted-foreground">এখন দিতে হবে</span><b style={{ color: a.solid }}>কিছু না</b></p>
      </div>
      <span className={btn} style={{ background: a.solid }}>অর্ডার নিশ্চিত করুন</span>
    </>
  );
  if (step === 2) return (
    <>
      <p className="mb-2 text-sm font-bold">আপনার অর্ডার</p>
      <ol className="flex flex-col gap-2">
        {[["বাজার থেকে কেনা হয়েছে", true], ["ডেলিভারিতে বের হয়েছে", true], ["আপনার দরজায়", false]].map(([t, done]) => (
          <li key={t as string} className="flex items-center gap-2 text-[13px]">
            <span className={`grid h-5 w-5 place-items-center rounded-full ${done ? "text-white" : "border-2"}`} style={done ? { background: a.solid } : { borderColor: a.solid }}>{done && <Check size={12} />}</span>
            <span className={done ? "text-muted-foreground" : "font-bold"}>{t as string}</span>
          </li>
        ))}
      </ol>
      <span className="mt-2.5 block rounded-lg py-1.5 text-center text-[13px] font-semibold" style={{ background: a.soft, color: a.solid }}>নগদ বা বিকাশে দিন</span>
    </>
  );
  return (
    <>
      <p className="mb-2 text-sm font-bold">সমস্যা জানান</p>
      <div className="flex flex-wrap gap-1.5">
        {["পচা/নষ্ট", "কম ওজন", "ভুল সবজি"].map((t, i) => <span key={t} className="rounded-full border px-2.5 py-1 text-[12px] font-semibold" style={i === 0 ? { background: a.solid, borderColor: a.solid, color: "#fff" } : undefined}>{t}</span>)}
      </div>
      <p className={`${row} mt-2`}><span className="text-muted-foreground">সময় বাকি</span><b>পৌঁছানোর ১ ঘণ্টা</b></p>
      <span className={btn} style={{ background: a.solid }}>অভিযোগ জানান</span>
    </>
  );
}

export default function Home() {
  const db = useDb();
  const user = useCustomer();
  const ord = useOrdering();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const howRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: howRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)))));
  const jump = (i: number) => {
    const el = howRef.current; if (!el) return;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + ((i + 0.5) / STEPS.length) * span, behavior: "smooth" });
  };
  const area = db.areas.find((a) => a.id === db.device.areaId);
  const mine = useMemo(() => db.orders.filter((o) => o.userPhone === user?.phone && o.status !== "cancelled"), [db.orders, user]);
  const last = mine[0];
  const regular = useMemo(() => {
    const m = new Map<string, number>();
    mine.forEach((o) => o.items.forEach((i) => m.set(i.productId, (m.get(i.productId) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([productId]) => ({ productId, qty: 1 }));
  }, [mine]);
  const shelves: [string, string, typeof db.products][] = useMemo(() => {
    const act = db.products.filter((p) => p.active);
    return [
      ["দাম কমেছে", "/products?tag=দাম কমেছে", act.filter((p) => priceDelta(p) < 0)],
      ["মৌসুমি", "/products?tag=মৌসুমি", act.filter((p) => p.tags.includes("মৌসুমি"))],
      ["নিত্যপ্রয়োজনীয়", "/products?cat=essential", act.filter((p) => p.category === "essential")],
    ];
  }, [db.products]);
  const fill = (items: { productId: string; qty: number }[], msg: string) => { const sk = cartFill(items); toast.success(msg + (sk.length ? ` (${sk.join(", ")} আজ নেই)` : "")); nav("/cart"); };
  return (
    <main>
      <section className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-6">
        <div className="relative grid overflow-hidden rounded-2xl bg-[#063E27] lg:min-h-[440px] lg:grid-cols-[1.1fr_1fr]">
          <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -left-20 -top-24 h-[520px] w-[520px] text-white opacity-[0.05]"><path fill="currentColor" d="M200 20c90 0 170 70 170 170 0 120-110 190-200 190S30 300 30 200C30 100 110 20 200 20Z" /></svg>
          <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -bottom-32 left-1/3 h-[420px] w-[420px] text-white opacity-[0.05]"><circle cx="200" cy="200" r="180" fill="currentColor" /></svg>
          <div className="relative z-10 flex flex-col items-start gap-5 p-6 sm:p-10 lg:justify-center lg:pr-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-white"><Truck size={16} />আজ রাতে অর্ডার → কাল সকালে সবজি</span>
            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">টাটকা <span className="text-[#F39C12]">সবজি</span>, সকালে দরজায়</h1>
            <p className="max-w-lg text-base text-white/80 sm:text-lg">আগের দিন অর্ডার করুন। আমরা সকালে বাজার থেকে কিনে আপনার বাসায় পৌঁছে দিই। টাকা দেবেন ডেলিভারির সময়।</p>
          </div>
          <div className="relative h-64 sm:h-80 lg:h-auto">
            {heroPerson ? (
              <img src={heroPerson} alt="সবজির ঝুড়ি হাতে হাসিমুখে একজন" className="absolute bottom-0 right-0 h-full w-full object-contain object-bottom lg:object-right-bottom" />
            ) : (
              <img src={heroImg} alt="ফ্ল্যাটের দরজায় টাটকা সবজির ব্যাগ বুঝে নিচ্ছেন একজন গ্রাহক" className="absolute inset-0 h-full w-full object-cover object-[50%_40%] [mask-image:linear-gradient(to_top,black_70%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent,black_35%)]" />
            )}
          </div>
        </div>
      </section>

      {user && db.settings.features.repeatOrder && last && (
        <section className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6">
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1"><h2 className="text-xl font-bold">স্বাগতম, {user.name}</h2><p className="text-muted-foreground">{ord.open ? `${fmtDate(ord.deliveryDate)} সকালের জন্য এক ক্লিকে অর্ডার সাজান` : "অর্ডার খুললে এক ক্লিকে সাজিয়ে নিতে পারবেন"}</p></div>
            <Button variant="cta" onClick={() => fill(last.items.map((i) => ({ productId: i.productId, qty: i.qty })), "গতবারের মতো কার্ট সাজানো হয়েছে")}><RefreshCw size={16} />গতবারের মতো অর্ডার করুন</Button>
            <Button variant="outline" onClick={() => fill(regular, "নিয়মিত তালিকার বাস্কেট কার্টে আছে")}>আমার নিয়মিত তালিকা</Button>
          </Card>
        </section>
      )}

      <TopSelling />
      <Baskets />

      <section ref={howRef} className="mx-auto h-[300vh] max-w-[1240px] px-4 sm:px-6">
        <div className="sticky top-[88px] py-6">
          <div className="rounded-2xl border bg-white px-5 py-8 sm:px-10 sm:py-10">
            <div className="mb-6 text-center sm:mb-8">
              <p className="text-sm font-semibold text-primary">সহজ ৪ ধাপ</p>
              <h2 className="mt-1 text-3xl font-bold sm:text-4xl">কীভাবে কাজ করে</h2>
              <p className="mt-2 text-muted-foreground">কোনো ঝামেলা নেই। আজ রাতে অর্ডার, কাল সকালে সবজি।</p>
            </div>
            <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-16">
              <div className="relative mx-auto w-full max-w-sm pb-10 sm:pb-14">
                <div className="relative aspect-[4/5] max-h-[46vh] overflow-hidden rounded-2xl shadow-lg sm:max-h-[52vh] lg:w-[80%]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div key={step} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
                      {howImgs[step] ? <img src={howImgs[step]} alt={STEPS[step].t} className="h-full w-full object-cover" /> : <div aria-hidden className="grid h-full w-full place-items-center bg-fresh text-8xl">{STEPS[step].e}</div>}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <span className="absolute right-[4%] top-[48%] z-10 rounded-full px-4 py-1.5 text-sm font-bold shadow transition-colors" style={{ background: ACCENT[step].pill }}>ধাপ {step + 1} / {STEPS.length}</span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="absolute bottom-0 right-0 hidden w-[68%] rounded-2xl border bg-white p-3 shadow-xl sm:block">
                    <StepCard step={step} products={db.products.filter((p) => p.active)} areaName={area?.bn} date={ord.deliveryDate} a={ACCENT[step]} />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="flex flex-col">
                {STEPS.map(({ t, d, Icon }, i) => {
                  const on = step === i;
                  return (
                    <button key={t} type="button" onClick={() => jump(i)} aria-current={on} className="flex items-start gap-4 border-l-[3px] py-3.5 pl-5 text-left transition-colors sm:py-5" style={{ borderColor: on ? ACCENT[i].solid : undefined }}>
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition-colors sm:h-12 sm:w-12 ${on ? "border-transparent" : "bg-white"}`} style={on ? { background: ACCENT[i].pill, color: ACCENT[i].solid } : undefined}><Icon size={22} /></span>
                      <span><span className="block text-lg font-semibold sm:text-xl">{t}</span><span className={`mt-1 block text-[15px] leading-snug transition-colors ${on ? "text-foreground" : "text-muted-foreground"}`}>{d}</span></span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {shelves.map(([title, to, items]) => items.length > 0 && (
          <Carousel key={title} title={title} to={to}>{items.map((p, i) => <div key={p.id} className="w-40 shrink-0 snap-start sm:w-44"><ProductCard p={p} i={i} /></div>)}</Carousel>
        ))}
      </div>

      <OfferBanners />

      <section className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6">
        <div className="grid items-center gap-6 rounded-2xl border bg-white p-6 sm:p-8 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold">আমরা কোথায় ডেলিভারি দিই</h2>
            <p className="text-lg text-muted-foreground">ম্যাপে আপনার এলাকায় ক্লিক করুন। সেই এলাকার জন্য সবজি আর ডেলিভারি সময় দেখাবে।</p>
            <div className="flex flex-wrap gap-2">
              {db.areas.filter((a) => a.active).map((a) => (
                <button key={a.id} onClick={() => selectArea(a.id)} aria-pressed={area?.id === a.id} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${area?.id === a.id ? "border-foreground bg-foreground text-white" : "bg-white hover:bg-accent"}`}>{a.bn}</button>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-xl"><AreaMap /></div>
        </div>
      </section>
    </main>
  );
}
