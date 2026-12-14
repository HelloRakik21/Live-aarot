import { FadeImg } from "@/components/FadeImg";
import { useMemo } from "react";
import { Flame, ShoppingBasket } from "lucide-react";
import { cartAdd } from "@/lib/actions";
import { useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { useDb } from "@/lib/store";
import { taka } from "@/lib/utils";

/** Best sellers ranked by units in real (non-cancelled) orders; falls back to the "আজকের সেরা" tag when there are no orders yet. */
export function TopSelling() {
  const db = useDb();
  const ord = useOrdering();
  const list = useMemo(() => {
    const sold = new Map<string, number>();
    db.orders.filter((o) => o.status !== "cancelled").forEach((o) => o.items.forEach((i) => sold.set(i.productId, (sold.get(i.productId) ?? 0) + i.qty)));
    const act = db.products.filter((p) => p.active);
    const ranked = act.filter((p) => sold.has(p.id)).sort((a, b) => sold.get(b.id)! - sold.get(a.id)!);
    const pool = ranked.length >= 4 ? ranked : [...ranked, ...act.filter((p) => !sold.has(p.id) && p.tags.includes("আজকের সেরা"))];
    return pool.slice(0, 4);
  }, [db.orders, db.products]);
  if (!list.length) return null;
  return (
    <section className="shop-popular mx-auto max-w-[1240px] px-4 pt-10 sm:px-6">
      <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl">সবচেয়ে বেশি বিক্রি হচ্ছে</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((p) => {
          const img = productImage(p.id);
          const drop = p.prevPrice > p.price ? p.prevPrice - p.price : 0;
          const soldOut = db.settings.orderMode === "stock" && (p.stock ?? 0) <= 0;
          const off = !ord.open || soldOut;
          return (
            <article key={p.id} className="relative flex items-center gap-4 rounded-[22px] border bg-card p-4 sm:gap-6 sm:p-5">
              <span className="absolute right-0 top-0 flex items-center gap-1 rounded-bl-2xl rounded-tr-[21px] bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"><Flame size={12} />বেশি বিক্রি</span>
              <div className="relative w-32 shrink-0 sm:w-44">
                <div className="featured-photo relative isolate grid aspect-square w-full place-items-center overflow-hidden rounded-2xl bg-muted text-6xl">
                  {img ? <FadeImg src={img} alt={p.bn} className="h-full w-full object-cover" /> : null}
                </div>
                {drop > 0 && (
                  <span className="absolute -right-3 -top-3 flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full border-[3px] border-white bg-[#ffe897] text-[#352000] shadow-sm sm:h-20 sm:w-20">
                    <span className="text-xl font-extrabold leading-none sm:text-2xl">{taka(drop)}</span>
                    <span className="mt-0.5 text-[11px] font-bold leading-none tracking-wide sm:text-xs">কম</span>
                  </span>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2 pt-3">
                <h3 className="text-lg font-semibold leading-snug sm:text-xl">{p.bn} <span className="text-base font-normal text-muted-foreground">· {p.unit}</span></h3>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-xl font-bold">~{taka(p.price)}</span>
                  {drop > 0 && <span className="text-base text-muted-foreground line-through">{taka(p.prevPrice)}</span>}
                </p>
                {drop > 0 && <span className="w-fit rounded-full bg-soft-green px-2.5 py-0.5 text-xs font-bold text-success">সাশ্রয় {taka(drop)}</span>}
                <div className="mt-1 flex flex-wrap gap-2">
                  <button type="button" disabled={off} onClick={() => cartAdd(p.id)} className="flex h-10 items-center gap-1.5 rounded-full border border-primary bg-card px-4 text-sm font-bold text-primary hover:bg-secondary disabled:opacity-40"><ShoppingBasket size={16} /><span className="font-[Inter,sans-serif] leading-none">Add</span></button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
