import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { Check, ChevronRight, ShoppingBasket } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { cartFill } from "@/lib/actions";
import { cutoffText } from "@/lib/rules";
import { useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { useDb } from "@/lib/store";
import type { Basket } from "@/lib/types";
import { cn, fmtNum, taka, toBn } from "@/lib/utils";

/** Optional cover photos: drop src/assets/baskets/<basket id>.jpg|png|webp (ids: bachelor, family). Falls back to the first product. */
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
  const [open, setOpen] = useState(false);
  const lines = b.items.flatMap((item) => {
    const product = db.products.find((p) => p.id === item.productId);
    return product?.active ? [{ item, product, price: product.price * item.qty }] : [];
  });
  const picked = lines.filter(({ product }) => !b.editable || !off.has(product.id));
  const total = picked.reduce((sum, line) => sum + line.price, 0);
  const toggle = (id: string) => {
    const next = new Set(off);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOff(next);
    setAdded(false);
  };
  const add = () => {
    const skipped = cartFill(picked.map(({ item }) => item), false);
    toast.success(`${b.bn} কার্টে যোগ হয়েছে`);
    if (skipped.length) toast.info(`${skipped.join(", ")} আজ নেই`);
    setOpen(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };
  const cover = covers[b.id] ?? (lines.length ? productImage(lines[0].product.id) : undefined);
  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div role="status">
        <p className="text-xs text-muted-foreground">আনুমানিক মোট</p>
        <p className="text-xl font-bold tabular-nums">{taka(total)}</p>
      </div>
      <Button type="button" variant={added ? "default" : "cta"} disabled={!ord.open || !picked.length || added} onClick={add} className="px-4">
        {added ? <><Check size={17} />যোগ হয়েছে</> : <><ShoppingBasket size={17} />কার্টে নিন</>}
      </Button>
      {ord.reason === "capacity" && <p className="w-full text-sm text-muted-foreground">{cutoffText(db, ord)}</p>}
    </div>
  );

  return (
    <article className="basket-card flex min-w-0 flex-col gap-4 rounded-[22px] border border-black/5 bg-card p-4 sm:p-5">
      <div className="flex items-center gap-4">
        {cover && <img src={cover} alt="" loading="lazy" className="h-20 w-[34%] max-w-36 shrink-0 rounded-2xl object-cover shadow-sm sm:h-24" />}
        <div>
          <h3 className="text-xl font-bold leading-snug">{b.bn}</h3>
          {b.desc && <p className="mt-1 text-sm text-muted-foreground">{toBn(b.desc)}</p>}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button type="button" disabled={!lines.length} className="group flex w-full items-center gap-3 rounded-2xl bg-card/65 px-3.5 py-3 text-left transition-colors hover:bg-card/90">
            <span className="flex-1">
              <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                {toBn(picked.length)}টি আইটেম
                {!!lines.length && <span className="text-foreground underline decoration-current/40 underline-offset-4 group-hover:decoration-current">{b.editable ? "তালিকা দেখুন ও বদলান" : "তালিকা দেখুন"}</span>}
              </span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                {picked.map(({ product }) => product.bn).join(", ") || (lines.length ? "যোগ করতে তালিকা থেকে সবজি বাছুন" : "আপাতত পাওয়া যাচ্ছে না")}
              </span>
            </span>
            {!!lines.length && <ChevronRight size={18} className="shrink-0 text-muted-foreground" />}
          </button>
        </DialogTrigger>
        <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0">
          <DialogHeader className="shrink-0 border-b p-5 pr-10 text-left">
            <DialogTitle>{b.bn}</DialogTitle>
            <DialogDescription>{b.editable ? "যা লাগবে না, তার টিক তুলে দিন। আবার টিক দিলে ফিরে আসবে।" : "এই বাস্কেটের আইটেম বদলানো যাবে না।"}</DialogDescription>
          </DialogHeader>
          <ul className="min-h-0 divide-y overflow-y-auto overscroll-contain px-4">
            {lines.map(({ item, product, price }) => {
              const on = !b.editable || !off.has(product.id);
              return (
                <li key={product.id}>
                  <label className={cn("flex items-center gap-3 py-2.5", b.editable && "cursor-pointer")}>
                    {b.editable && <input type="checkbox" checked={on} onChange={() => toggle(product.id)} className="size-5 shrink-0 accent-primary" />}
                    <img src={productImage(product.id)} alt="" className={cn("size-10 rounded-lg object-cover", !on && "grayscale")} />
                    <span className="flex-1 text-sm">
                      <span className={cn("block font-semibold", !on && "text-muted-foreground line-through")}>{product.bn}</span>
                      <span className="text-muted-foreground">{amount(product.unit, item.qty)}</span>
                    </span>
                    <span className={cn("text-sm font-semibold", !on && "text-muted-foreground line-through")}>{taka(price)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="shrink-0 border-t p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>{toBn(picked.length)}টি আইটেম</span>
              {b.editable && picked.length < lines.length && <button type="button" className="py-1 font-semibold text-primary" onClick={() => setOff(new Set())}>সব ফিরিয়ে আনুন</button>}
            </div>
            {footer}
          </div>
        </DialogContent>
      </Dialog>
      <div className="mt-auto">{footer}</div>
    </article>
  );
}

/** Pre-made baskets (admin: পণ্য ও বাস্কেট). Hidden when the feature is off or none are active. */
export function Baskets() {
  const db = useDb();
  const baskets = db.baskets.filter((b) => b.active);
  if (!db.settings.features.baskets || !baskets.length) return null;
  return (
    <section className="shop-baskets mx-auto max-w-[1240px] px-4 pt-10 sm:px-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div><h2 className="text-2xl font-bold sm:text-3xl">প্রি-মেড বাস্কেট</h2><p className="text-sm text-muted-foreground">সপ্তাহের বাজার একসঙ্গে নিন।{baskets.some((b) => b.editable) && " চাইলে তালিকা থেকে সবজি বাদ দিন।"}</p></div>
        <Link to="/products?cat=baskets" className="shrink-0 pt-1 text-sm font-semibold text-primary hover:underline">সব দেখুন →</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {baskets.map((b) => <BasketCard key={b.id} b={b} />)}
      </div>
    </section>
  );
}
