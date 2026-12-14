import { FadeImg } from "@/components/FadeImg";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Minus, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { cartAdd, cartSub, submitLead } from "@/lib/actions";
import { useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import type { Product } from "@/lib/types";
import { cn, fmtNum, taka } from "@/lib/utils";

export function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const db = useDb();
  const ord = useOrdering();
  const qty = db.device.cart[p.id] ?? 0;
  const soldOut = db.settings.orderMode === "stock" && (p.stock ?? 0) <= 0;
  const off = !p.active || soldOut; // not orderable: shown, but disabled
  const delta = priceDelta(p);
  const phone = db.device.phone;
  const img = productImage(p.id);
  const tag = p.tags.find((t) => t !== "মৌসুমি" && t !== "আজকের সেরা"); // these two tags are not shown as chips on cards
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.03 }} className={cn("group flex flex-col gap-1", off && "select-none")}>
      <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[18px] bg-muted text-7xl sm:text-8xl">
        {img ? <FadeImg src={img} alt={p.bn} className={cn("h-full w-full object-cover transition-transform duration-300", off ? "opacity-50 grayscale" : "group-hover:scale-105")} /> : null}
        <div className="absolute right-2 top-2">
          {off ? (
            <button type="button" disabled aria-label={`${p.bn} পাওয়া যাচ্ছে না`} className="flex h-9 cursor-not-allowed items-center gap-1 rounded-full bg-[#DADCDD] pl-2.5 pr-3.5 text-sm font-bold text-[#8A8F92]"><Plus size={16} /><span className="font-[Inter,sans-serif] leading-none">Add</span></button>
          ) : (
            <AnimatePresence mode="popLayout" initial={false}>
              {qty === 0 ? (
                <motion.button key="add" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} whileTap={{ scale: 0.92 }} disabled={!ord.open} onClick={() => cartAdd(p.id)} aria-label={`${p.bn} কার্টে যোগ`} className="flex h-9 items-center gap-1 rounded-full bg-primary pl-2.5 pr-3.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary-hover disabled:opacity-40"><Plus size={16} /><span className="font-[Inter,sans-serif] leading-none">Add</span></motion.button>
              ) : (
                <motion.div key="step" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="flex h-9 items-center rounded-full bg-primary text-white shadow">
                  <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-primary-hover" onClick={() => cartSub(p.id)} aria-label="কমান"><Minus size={16} /></button>
                  <motion.span key={qty} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="min-w-5 text-center text-sm font-bold">{fmtNum(qty)}</motion.span>
                  <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-primary-hover" onClick={() => cartAdd(p.id)} aria-label="বাড়ান"><Plus size={16} /></button>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
        {off && <span className="absolute left-2 top-2 rounded bg-foreground/80 px-2 py-0.5 text-[11px] font-bold text-background">{p.active ? "শেষ" : "আজ নেই"}</span>}
        {off && (
          <button type="button" className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full border bg-card shadow" aria-label="স্টকে এলে জানান" onClick={() => { const r = submitLead({ contact: phone || "", areaName: "", consent: !!phone, kind: "restock", note: p.bn }); r.ok ? toast.success("স্টকে এলে জানাব") : toast.error("লগইন করে আবার চেষ্টা করুন"); }}><Bell size={16} /></button>
        )}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-lg font-bold leading-none">~{taka(p.price)}</span>
        {p.regularPrice && p.regularPrice > p.price && <><span className="text-sm text-muted-foreground line-through">{taka(p.regularPrice)}</span><span className="rounded bg-destructive px-1.5 py-0.5 text-[11px] font-bold text-white">-{fmtNum(Math.round((1 - p.price / p.regularPrice) * 100))}%</span></>}
        {delta < 0 && <span className="inline-flex items-center gap-1 rounded bg-soft-green px-1.5 py-0.5 text-[11px] font-bold text-success"><TrendingDown size={12} />দাম কমেছে</span>}
        {delta > 0 && <span className="inline-flex items-center gap-1 rounded bg-error-soft px-1.5 py-0.5 text-[11px] font-bold text-destructive"><TrendingUp size={12} />দাম বেড়েছে</span>}
        {tag && delta >= 0 && <span className="rounded bg-cta px-1.5 py-0.5 text-[11px] font-bold">{tag}</span>}
      </p>
      <h3 className="line-clamp-2 text-[15px] leading-snug">{p.bn} <span className="text-muted-foreground">· {p.unit}</span></h3>
    </motion.div>
  );
}
