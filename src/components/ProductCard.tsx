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

export function ProductCard({ p }: { p: Product }) {
  const db = useDb();
  const ord = useOrdering();
  const qty = db.device.cart[p.id] ?? 0;
  const soldOut = db.settings.orderMode === "stock" && (p.stock ?? 0) <= 0;
  const delta = priceDelta(p);
  const phone = db.device.phone;
  return (
    <div className={cn("flex flex-col gap-2 rounded-2xl bg-muted p-3 transition-shadow hover:shadow-md", soldOut && "opacity-70")}>
      <div className="relative grid h-32 place-items-center text-7xl sm:h-36">
        <span aria-hidden>{p.emoji}</span>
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
        ) : qty === 0 ? (
          <button disabled={!ord.open} onClick={() => cartAdd(p.id)} aria-label={`${p.bn} কার্টে যোগ`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-40"><Plus size={20} /></button>
        ) : (
          <div className="flex shrink-0 items-center gap-1 rounded-full bg-primary p-1 text-primary-foreground">
            <button className="grid h-8 w-8 place-items-center rounded-full hover:bg-primary-hover" onClick={() => cartSub(p.id)} aria-label="কমান"><Minus size={16} /></button>
            <span className="min-w-5 text-center text-sm font-bold">{fmtNum(qty)}</span>
            <button className="grid h-8 w-8 place-items-center rounded-full hover:bg-primary-hover" onClick={() => cartAdd(p.id)} aria-label="বাড়ান"><Plus size={16} /></button>
          </div>
        )}
      </div>
    </div>
  );
}
