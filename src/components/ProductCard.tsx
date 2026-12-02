import { AnimatePresence, motion } from "framer-motion";
import { Bell, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { cartAdd, cartSub, submitLead } from "@/lib/actions";
import { useOrdering } from "@/lib/hooks";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import type { Product } from "@/lib/types";
import { cn, fmtNum, taka } from "@/lib/utils";

const tagTone = (t: string) => (t === "মৌসুমি" ? "bg-success text-white" : "bg-cta text-cta-foreground");

export function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const db = useDb();
  const ord = useOrdering();
  const qty = db.device.cart[p.id] ?? 0;
  const soldOut = db.settings.orderMode === "stock" && (p.stock ?? 0) <= 0;
  const delta = priceDelta(p);
  const phone = db.device.phone;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.04 }} whileHover={{ y: -3 }} className={cn("flex flex-col gap-2 rounded-2xl bg-muted p-3 transition-shadow hover:shadow-md", soldOut && "opacity-70")}>
      <div className="relative grid h-32 place-items-center text-7xl sm:h-36">
        <motion.span aria-hidden whileHover={{ scale: 1.12, rotate: -4 }} transition={{ type: "spring", stiffness: 300 }}>{p.emoji}</motion.span>
        <div className="absolute left-0 top-0 flex flex-wrap gap-1">
          {delta < 0 && <span className="rounded bg-destructive px-1.5 py-0.5 text-[11px] font-bold text-white">দাম কমেছে</span>}
          {soldOut && <span className="rounded bg-muted-foreground px-1.5 py-0.5 text-[11px] font-bold text-white">শেষ</span>}
        </div>
        {p.tags[0] && <span className={cn("absolute right-0 top-0 rounded px-1.5 py-0.5 text-[11px] font-bold", tagTone(p.tags[0]))}>{p.tags[0]}</span>}
      </div>
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug">{p.bn}</h3>
        <p className="text-xs text-muted-foreground">{p.unit} · {p.en}</p>
      </div>
      <div className="mt-auto flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xl font-bold leading-none">~{taka(p.price)}</p>
          <p className="mt-1 text-[11px] leading-tight text-muted-foreground">{delta !== 0 && <span className={delta < 0 ? "text-success" : "text-destructive"}>{delta > 0 ? "▲" : "▼"} {taka(Math.abs(delta))} · </span>}হালনাগাদ {fmtTime(p.priceAt)}</p>
        </div>
        {soldOut ? (
          <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full border bg-card" aria-label="স্টকে এলে জানান" onClick={() => { const r = submitLead({ contact: phone || "", areaName: "", consent: !!phone, kind: "restock", note: p.bn }); r.ok ? toast.success("স্টকে এলে জানাব") : toast.error("লগইন করে আবার চেষ্টা করুন"); }}><Bell size={16} /></button>
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            {qty === 0 ? (
              <motion.button key="add" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} whileTap={{ scale: 0.85 }} disabled={!ord.open} onClick={() => cartAdd(p.id)} aria-label={`${p.bn} কার্টে যোগ`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-40"><Plus size={20} /></motion.button>
            ) : (
              <motion.div key="step" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="flex shrink-0 items-center gap-1 rounded-full bg-primary p-1 text-primary-foreground">
                <motion.button whileTap={{ scale: 0.8 }} className="grid h-8 w-8 place-items-center rounded-full hover:bg-primary-hover" onClick={() => cartSub(p.id)} aria-label="কমান"><Minus size={16} /></motion.button>
                <motion.span key={qty} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="min-w-5 text-center text-sm font-bold">{fmtNum(qty)}</motion.span>
                <motion.button whileTap={{ scale: 0.8 }} className="grid h-8 w-8 place-items-center rounded-full hover:bg-primary-hover" onClick={() => cartAdd(p.id)} aria-label="বাড়ান"><Plus size={16} /></motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </motion.div>
  );
}
