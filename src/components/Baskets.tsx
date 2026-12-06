import { FadeImg } from "@/components/FadeImg";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus, ShoppingBasket } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { cartFill } from "@/lib/actions";
import { useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { useDb } from "@/lib/store";
import type { Basket } from "@/lib/types";
import { cn, fmtNum, taka } from "@/lib/utils";

/** Optional cover photos: drop src/assets/baskets/<basket id>.jpg|png|webp (ids: bachelor, family). Falls back to the product-photo spread. */
const covers: Record<string, string> = {};
for (const [path, url] of Object.entries(import.meta.glob("/src/assets/baskets/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>)) {
  covers[path.split("/").pop()!.replace(/\.[^.]+$/, "")] = url;
}

/** "1 কেজি" × 2 → "2 কেজি"; falls back to "<unit> × qty" when the unit has no leading number. */
const amount = (unit: string, qty: number) => {
  const m = unit.match(/^([\d.]+)\s*(.+)$/);
  return m ? `${fmtNum(parseFloat(m[1]) * qty)} ${m[2]}` : `${unit} × ${fmtNum(qty)}`;
};

export function BasketCard({ b }: { b: Basket }) {
  const db = useDb();
  const ord = useOrdering();
  const [off, setOff] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState(false);
  const lines = b.items.map((i) => ({ i, p: db.products.find((x) => x.id === i.productId) })).filter((x) => x.p?.active);
  const picked = lines.filter(({ p }) => !off.has(p!.id));
  const total = picked.reduce((a, x) => a + x.p!.price * x.i.qty, 0);
  const toggle = (id: string) => b.editable && setOff((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const add = () => {
    const sk = cartFill(picked.map(({ i }) => i), false);
    toast.success(`${b.bn} কার্টে যোগ হয়েছে`);
    if (sk.length) toast.info(`${sk.join(", ")} আজ নেই`);
    setAdded(true); setTimeout(() => setAdded(false), 1800);
  };
  const shown = picked.slice(0, 5);
  return (
    <div className="group/b flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-shadow duration-300 hover:shadow-lg">
      {covers[b.id] ? (
        <div className="relative overflow-hidden rounded-xl">
          <img src={covers[b.id]} alt={b.bn} loading="lazy" draggable={false} className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover/b:scale-[1.04]" />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl bg-secondary px-4 py-5">
          <div className="flex min-w-0 items-center -space-x-4 transition-all duration-300 group-hover/b:-space-x-2">
            <AnimatePresence initial={false}>
              {shown.map(({ p }, k) => { const img = productImage(p!.id); return (
                <motion.span key={p!.id} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} style={{ zIndex: shown.length - k }}
                  className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-secondary bg-muted text-2xl transition-transform duration-300 group-hover/b:-translate-y-1.5">
                  {img ? <FadeImg src={img} alt={p!.bn} className="size-full object-cover" /> : p!.emoji}
                </motion.span>); })}
            </AnimatePresence>
            {picked.length > shown.length && <span className="relative z-0 grid size-11 shrink-0 place-items-center rounded-full border-[3px] border-secondary bg-card text-sm font-bold text-primary">+{picked.length - shown.length}</span>}
          </div>
          <motion.span key={total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="shrink-0 rounded-full bg-card px-3.5 py-1.5 text-base font-extrabold text-primary shadow-sm">~{taka(total)}</motion.span>
        </div>
      )}

      <div>
        <h3 className="text-xl font-bold">{b.bn}</h3>
        <p className="text-sm text-muted-foreground">{b.desc} · {picked.length}টি আইটেম</p>
      </div>

      <div>
        {b.editable && <p className="mb-2 text-xs text-muted-foreground">যে সবজি লাগবে না, সেটায় চাপ দিয়ে বাদ দিন</p>}
        <ul className="flex flex-wrap gap-2">
          {lines.map(({ i, p }) => { const img = productImage(p!.id); const on = !off.has(p!.id); return (
            <li key={p!.id}>
              <button type="button" onClick={() => toggle(p!.id)} aria-pressed={on} disabled={!b.editable}
                className={cn("flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition-all", on ? "bg-card font-semibold hover:border-primary" : "bg-muted text-muted-foreground line-through opacity-60", b.editable && "active:scale-95")}>
                <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted">{img ? <FadeImg src={img} alt="" className={cn("size-full object-cover", !on && "grayscale")} /> : p!.emoji}</span>
                {p!.bn} <span className="font-normal text-muted-foreground">· {amount(p!.unit, i.qty)}</span>
                {b.editable && (on ? <Check size={14} className="text-primary" /> : <Plus size={14} />)}
              </button>
            </li>); })}
        </ul>
      </div>

      <button type="button" disabled={!ord.open || !picked.length} onClick={add}
        className={cn("mt-auto flex h-12 items-center justify-center gap-2 rounded-full font-bold transition-all active:scale-[0.98] disabled:opacity-40", added ? "bg-success text-white" : "bg-cta text-cta-foreground shadow-[0_2px_0_rgba(0,0,0,0.12),0_4px_12px_-2px_rgba(224,176,0,0.55)] hover:shadow-[0_3px_0_rgba(0,0,0,0.12),0_8px_16px_-2px_rgba(224,176,0,0.6)] active:translate-y-px active:shadow-[0_1px_0_rgba(0,0,0,0.12),0_2px_6px_-2px_rgba(224,176,0,0.5)] dark:shadow-[0_0_0_1px_rgba(255,226,74,0.25),0_4px_16px_-2px_rgba(255,226,74,0.3)] hover:brightness-95")}>
        {added ? <><Check size={18} />কার্টে যোগ হয়েছে</> : <><ShoppingBasket size={18} />বাস্কেট কার্টে নিন · ~{taka(total)}</>}
      </button>
    </div>
  );
}

/** Pre-made baskets (admin: পণ্য ও বাস্কেট). Hidden when the feature is off or none are active. */
export function Baskets() {
  const db = useDb();
  const baskets = db.baskets.filter((b) => b.active);
  if (!db.settings.features.baskets || !baskets.length) return null;
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-3">
        <div><h2 className="text-2xl font-bold sm:text-3xl">প্রি-মেড বাস্কেট</h2><p className="text-sm text-muted-foreground">এক ক্লিকে পুরো সপ্তাহের বাজার</p></div>
        <Link to="/products?cat=baskets" className="text-sm font-semibold text-primary hover:underline">সব দেখুন →</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {baskets.map((b) => <BasketCard key={b.id} b={b} />)}
      </div>
    </section>
  );
}
