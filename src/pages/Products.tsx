import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BasketCard } from "@/components/Baskets";
import { Pick } from "@/components/Pick";
import { ProductCard } from "@/components/ProductCard";
import { matchProduct, useCategories } from "@/lib/hooks";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import type { Product } from "@/lib/types";
import { cn, taka } from "@/lib/utils";

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} aria-pressed={on} className={cn("h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors", on ? "bg-foreground text-background" : "bg-chip text-foreground hover:bg-chip-hover")}>{children}</button>
);

const TAGS = ["আজকের সেরা", "মৌসুমি", "দাম কমেছে"];
export default function Products() {
  const db = useDb();
  const CATEGORIES = useCategories();
  const [sp, setSp] = useSearchParams();
  const [sort, setSort] = useState("default");
  const q = sp.get("q") ?? "";
  const cat = sp.get("cat") ?? "all";
  const tag = sp.get("tag") ?? "";
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  const list = useMemo(() => { const out = (p: Product) => !p.active || (db.settings.orderMode === "stock" && (p.stock ?? 0) <= 0); const l = db.products.filter((p) => matchProduct(p, q) && (cat === "all" || cat === "baskets" || p.category === cat) && (!tag || (tag === "দাম কমেছে" ? priceDelta(p) < 0 : p.tags.includes(tag)))).sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : sort === "name" ? a.bn.localeCompare(b.bn) : (a.priority ?? 99) - (b.priority ?? 99))); return [...l.filter((p) => !out(p)), ...l.filter(out)]; }, [db.products, db.settings.orderMode, q, cat, tag, sort]);
  const baskets = db.baskets.filter((b) => b.active);
  const basketTab = db.settings.features.baskets && baskets.length ? [{ id: "baskets", bn: "প্রি-মেড বাস্কেট" }] : [];
  const tabs = [{ id: "all", bn: "সব" }, ...CATEGORIES.flatMap((c) => (c.id === "essential" ? [c, ...basketTab] : [c]))];
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <Breadcrumbs className="mb-4" items={q ? [{ label: "সব সবজি", to: "/products" }, { label: `খোঁজার ফল: ${q}` }] : cat && cat !== "all" ? [{ label: "সব সবজি", to: "/products" }, { label: cat === "baskets" ? "প্রি-মেড বাস্কেট" : (CATEGORIES.find((c) => c.id === cat)?.bn ?? cat) }] : [{ label: "সব সবজি" }]} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-primary sm:text-2xl">{q ? `"${q}" খুঁজে পাওয়া গেছে` : (CATEGORIES.find((c) => c.id === cat)?.bn ?? "সব সবজি")}</h1>
        <div className="w-44"><Pick className="h-10 w-full rounded-full" value={sort} onChange={setSort} options={[{ value: "default", label: "সাজান: ডিফল্ট" }, { value: "low", label: "দাম: কম → বেশি" }, { value: "high", label: "দাম: বেশি → কম" }, { value: "name", label: "নাম অনুযায়ী" }]} /></div>
      </div>
      <div className="relative mb-4 md:hidden"><Search className="absolute left-3.5 top-3 text-muted-foreground" size={18} /><Input className="rounded-full bg-muted pl-10" placeholder="সবজি খুঁজুন — বেগুন / বাইগন / কদু" value={q} onChange={(e) => set("q", e.target.value)} /></div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {tabs.map((t) => <Chip key={t.id} on={cat === t.id || (t.id === "all" && !cat)} onClick={() => set("cat", t.id === "all" ? "" : t.id)}>{t.bn}</Chip>)}
        {cat !== "baskets" && <span aria-hidden className="mx-1 hidden h-5 w-px shrink-0 bg-border sm:block" />}
        {cat !== "baskets" && TAGS.filter((t) => tag === t || !CATEGORIES.some((c) => c.bn === t)).map((t) => <Chip key={t} on={tag === t} onClick={() => set("tag", tag === t ? "" : t)}>{t}</Chip>)}
      </div>
      {cat === "baskets" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {baskets.map((b) => <BasketCard key={b.id} b={b} />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 xl:grid-cols-4">{list.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
          {list.length === 0 && <p className="py-16 text-center text-muted-foreground">কোনো সবজি পাওয়া যায়নি।</p>}
        </>
      )}
      <p className="mt-10 text-center text-sm text-muted-foreground">দাম বাজারের আজকের দাম অনুযায়ী আনুমানিক। <Link to="/help#faq" className="underline">কেন আনুমানিক?</Link></p>
    </main>
  );
}
