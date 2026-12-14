import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, ListChecks, RefreshCw, ShoppingBasket } from "lucide-react";
import { toast } from "sonner";
import basket from "@/assets/reorder-basket.webp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cartFill, track } from "@/lib/actions";
import { useCustomer, useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { useDb } from "@/lib/store";
import { fmtDate } from "@/lib/time";
import type { Order } from "@/lib/types";
import { fmtNum, taka, toBn } from "@/lib/utils";
import "./reorder.css";

type ListKind = "last" | "regular";

function listsFor(orders: Order[], phone: string) {
  const history = orders
    .filter((o) => o.userPhone === phone && o.status !== "cancelled")
    .sort((a, b) => b.createdAt - a.createdAt);
  const frequency = new Map<string, number>();
  for (const order of history) {
    for (const item of order.items) {
      if (item.status !== "cancelled") {
        frequency.set(item.productId, (frequency.get(item.productId) ?? 0) + 1);
      }
    }
  }
  const regular = [...frequency.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([productId]) => ({ productId, qty: 1 }));
  const last = history[0]?.items.filter((item) => item.status !== "cancelled") ?? [];
  return { last, regular, orderId: history[0]?.id };
}

export function ReorderCard() {
  const db = useDb();
  const user = useCustomer();
  const ord = useOrdering();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [preview, setPreview] = useState<ListKind | null>(null);
  const [off, setOff] = useState<string[]>([]);
  const lists = useMemo(() => listsFor(db.orders, db.device.phone), [db.orders, db.device.phone]);
  if (!user || !lists.last.length) return null;

  const hasCart = Object.values(db.device.cart).some((qty) => qty > 0);
  function available(kind: ListKind) {
    return lists[kind].flatMap(({ productId, qty }) => {
      const p = db.products.find((item) => item.id === productId);
      if (!p?.active) return [];
      const inCart = db.device.cart[p.id] ?? 0;
      const count = Math.max(qty, p.minQty ?? 0, p.step);
      if (db.settings.orderMode === "stock" && inCart + count > (p.stock ?? 0)) return [];
      return [{ p, productId, qty: count, inCart, cost: p.price * count }];
    });
  }
  const last = available("last");
  const lines = preview === "regular" ? available("regular") : last;
  const selected = lines.filter(({ productId }) => !off.includes(productId));
  const skipped = lists[preview ?? "last"].length - lines.length;
  const total = (items: typeof lines) => taka(items.reduce((sum, line) => sum + line.cost, 0));

  function show(kind: ListKind, button: HTMLButtonElement) {
    trigger.current = button;
    setOff([]);
    setPreview(kind);
  }
  function add(items: typeof lines) {
    if (!items.length) return;
    cartFill(items.map(({ productId, qty }) => ({ productId, qty })), false);
    track("repeat_click", preview === "regular" ? "regular" : lists.orderId);
    toast.success(`${toBn(items.length)}টি পণ্য কার্টে যোগ হয়েছে`);
    navigate("/cart");
  }

  return (
    <section aria-labelledby="reorder-heading" className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6">
      <div className="reorder">
        <div className="reorder-content">
          <div className="reorder-copy">
            <p className="truncate text-sm font-semibold text-[#16633e]">স্বাগতম, {user.name}</p>
            <h2 id="reorder-heading" className="mt-2 text-balance font-extrabold leading-snug">গতবারের বাজার আবার নেবেন?</h2>
            <p className="mt-1.5 text-sm text-[#42594a]">{ord.open ? `${fmtDate(ord.deliveryDate)} সকালে ডেলিভারি` : "এখন কার্ট সাজিয়ে রাখুন, অর্ডার করুন বাজার খুললে।"}</p>
          </div>
          <button type="button" className="reorder-art" onClick={(e) => show("last", e.currentTarget)} aria-label="গতবারের বাজার দেখুন" aria-haspopup="dialog">
            <motion.img src={basket} alt="" loading="lazy" width={480} height={480} draggable={false}
              initial={reduce ? false : { y: 12, rotate: -6, scale: 0.94 }}
              whileInView={{ y: 0, rotate: 0, scale: 1 }} viewport={{ once: true, amount: 0.4 }}
              whileHover={reduce ? undefined : { rotate: 4, y: -5, scale: 1.04 }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={{ type: "spring", stiffness: 190, damping: 17 }} />
          </button>
          <button type="button" className="reorder-summary group flex min-h-11 w-fit items-center gap-2 rounded-lg text-sm font-semibold" onClick={(e) => show("last", e.currentTarget)} aria-haspopup="dialog">
            <span className="flex -space-x-2" aria-hidden>
              {last.slice(0, 4).map(({ p }) => <img key={p.id} src={productImage(p.id)} alt="" loading="lazy" className="size-8 rounded-full border-2 border-white object-cover shadow-sm" />)}
            </span>
            <span className="group-hover:underline">{last.length ? `${toBn(last.length)}টি পণ্য · প্রায় ${total(last)}` : "গতবারের পণ্য এখন পাওয়া যাচ্ছে না"}</span>
            <ChevronRight aria-hidden size={17} />
          </button>
          <div className="reorder-actions flex flex-wrap gap-2.5">
            <Button type="button" variant="cta" className="h-12 px-5 text-base" disabled={!last.length}
              aria-haspopup={hasCart || skipped ? "dialog" : undefined}
              onClick={(e) => hasCart || skipped ? show("last", e.currentTarget) : add(last)}>
              <RefreshCw size={17} aria-hidden />আবার কার্টে নিন
            </Button>
            <Button type="button" variant="outline" className="h-12 border-black/10 bg-white/80 px-4 text-[#17472e] hover:bg-white" onClick={(e) => show("regular", e.currentTarget)} aria-haspopup="dialog">
              <ListChecks size={18} aria-hidden />নিয়মিত তালিকা
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={preview !== null} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus({ preventScroll: true });
          }}>
          <DialogHeader className="shrink-0 border-b p-5 pr-10 text-left">
            <DialogTitle>{preview === "regular" ? "আমার নিয়মিত তালিকা" : "গতবারের বাজার"}</DialogTitle>
            <DialogDescription>
              {preview === "regular" ? "যে পণ্যগুলো বেশি কেনেন, সেখান থেকে বেছে নিন।" : "যা লাগবে না, তার টিক তুলে দিন।"}
              {hasCart && " কার্টে থাকা পণ্যের সঙ্গে এগুলো যোগ হবে।"}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-5">
            {skipped > 0 && <p className="pt-3 text-sm text-muted-foreground">{toBn(skipped)}টি পণ্য পর্যাপ্ত পরিমাণে নেই, তাই বাদ দেওয়া হয়েছে।</p>}
            {lines.map(({ p, inCart, qty, cost }) => (
              <label key={p.id} className="flex cursor-pointer items-center gap-3 border-b py-3 last:border-0">
                <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={!off.includes(p.id)}
                  onChange={(e) => setOff(e.target.checked ? off.filter((id) => id !== p.id) : [...off, p.id])} />
                <img src={productImage(p.id)} alt="" className="size-10 rounded-xl object-cover" />
                <span className="min-w-0 flex-1 text-sm">
                  <b className="block">{p.bn}</b>
                  <span className="text-muted-foreground">{toBn(p.unit)} × {fmtNum(qty)}{inCart > 0 && ` · কার্টে আছে ${fmtNum(inCart)}`}</span>
                </span>
                <strong className="text-sm">{taka(cost)}</strong>
              </label>
            ))}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t p-4">
            <div role="status" className="text-sm text-muted-foreground">{toBn(selected.length)}টি পণ্য · প্রায় <b className="text-base text-foreground">{total(selected)}</b></div>
            <Button type="button" variant="cta" disabled={!selected.length} onClick={() => add(selected)}>
              <ShoppingBasket aria-hidden size={18} />কার্টে যোগ করুন
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
