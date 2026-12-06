import { FadeImg } from "@/components/FadeImg";
import { ShoppingBasket } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { cartFill } from "@/lib/actions";
import { useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { useDb } from "@/lib/store";
import type { Basket } from "@/lib/types";
import { taka } from "@/lib/utils";

export function BasketCard({ b }: { b: Basket }) {
  const db = useDb();
  const ord = useOrdering();
  const lines = b.items.map((i) => ({ i, p: db.products.find((x) => x.id === i.productId) })).filter((x) => x.p?.active);
  const total = lines.reduce((a, x) => a + x.p!.price * x.i.qty, 0);
  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div><h3 className="text-xl font-bold">{b.bn}</h3><p className="text-sm text-muted-foreground">{b.desc} · {lines.length}টি আইটেম</p></div>
        <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-sm font-bold text-primary">~{taka(total)}</span>
      </div>
      <ul className="grid grid-cols-1 gap-y-2 text-sm sm:grid-cols-2 sm:gap-x-6">
        {lines.map(({ i, p }) => { const img = productImage(p!.id); return (
          <li key={p!.id} className="flex items-center gap-2.5">
            <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">{img ? <FadeImg src={img} alt="" className="size-full object-cover" /> : p!.emoji}</span>
            <span className="flex-1 font-medium">{p!.bn} <span className="text-muted-foreground">× {i.qty}</span></span>
            <span className="text-muted-foreground">~{taka(p!.price * i.qty)}</span>
          </li>); })}
      </ul>
      <button type="button" disabled={!ord.open} onClick={() => { const sk = cartFill(b.items, false); toast.success(`${b.bn} কার্টে যোগ হয়েছে`); if (sk.length) toast.info(`${sk.join(", ")} আজ নেই`); }} className="mt-auto flex h-11 items-center justify-center gap-2 rounded-lg border border-primary font-bold text-primary hover:bg-secondary disabled:opacity-40"><ShoppingBasket size={18} />বাস্কেট কার্টে নিন</button>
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
