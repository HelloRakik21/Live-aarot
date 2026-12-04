import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pick } from "@/components/Pick";
import { ProductCard } from "@/components/ProductCard";
import { cartFill } from "@/lib/actions";
import { matchProduct } from "@/lib/hooks";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { CATEGORIES } from "@/lib/types";
import { cn, taka } from "@/lib/utils";

const TAGS = ["আজকের সেরা", "মৌসুমি", "দাম কমেছে"];
export default function Products() {
  const db = useDb();
  const [sp, setSp] = useSearchParams();
  const [sort, setSort] = useState("default");
  const q = sp.get("q") ?? "";
  const cat = sp.get("cat") ?? "all";
  const tag = sp.get("tag") ?? "";
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  const list = useMemo(() => db.products.filter((p) => p.active && matchProduct(p, q) && (cat === "all" || cat === "baskets" || p.category === cat) && (!tag || (tag === "দাম কমেছে" ? priceDelta(p) < 0 : p.tags.includes(tag)))).sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : sort === "name" ? a.bn.localeCompare(b.bn) : 0)), [db.products, q, cat, tag, sort]);
  const baskets = db.baskets.filter((b) => b.active);
  const tabs = [{ id: "all", bn: "সব" }, ...CATEGORIES, ...(db.settings.features.baskets && baskets.length ? [{ id: "baskets", bn: "প্রি-মেড বাস্কেট" }] : [])];
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{q ? `"${q}" খুঁজে পাওয়া গেছে` : (CATEGORIES.find((c) => c.id === cat)?.bn ?? "সব সবজি")}</h1>
        <div className="w-44"><Pick className="h-10 w-full rounded-full" value={sort} onChange={setSort} options={[{ value: "default", label: "সাজান: ডিফল্ট" }, { value: "low", label: "দাম: কম → বেশি" }, { value: "high", label: "দাম: বেশি → কম" }, { value: "name", label: "নাম অনুযায়ী" }]} /></div>
      </div>
      <div className="relative mb-4 md:hidden"><Search className="absolute left-3.5 top-3 text-muted-foreground" size={18} /><Input className="rounded-full bg-muted pl-10" placeholder="সবজি খুঁজুন — বেগুন / বাইগন / কদু" value={q} onChange={(e) => set("q", e.target.value)} /></div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">{tabs.map((t) => <Button key={t.id} size="sm" variant={cat === t.id || (t.id === "all" && !cat) ? "default" : "outline"} className="shrink-0 rounded-full" onClick={() => set("cat", t.id === "all" ? "" : t.id)}>{t.bn}</Button>)}</div>
      {cat !== "baskets" && <div className="mb-6 flex flex-wrap gap-2">{TAGS.map((t) => <button key={t} onClick={() => set("tag", tag === t ? "" : t)} className={cn("rounded-full border px-3 py-1 text-sm", tag === t ? "border-foreground bg-foreground font-semibold text-white" : "bg-card hover:bg-accent")}>{t}</button>)}</div>}
      {cat === "baskets" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {baskets.map((b) => {
            const lines = b.items.map((i) => ({ i, p: db.products.find((x) => x.id === i.productId) })).filter((x) => x.p?.active);
            const total = lines.reduce((a, x) => a + x.p!.price * x.i.qty, 0);
            return (
              <Card key={b.id} className="flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between"><div><h3 className="text-xl font-bold">{b.bn}</h3><p className="text-sm text-muted-foreground">{b.desc}</p></div><Badge variant="organic">~{taka(total)}</Badge></div>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{lines.map(({ i, p }) => <li key={p!.id} className="flex justify-between"><span>{p!.emoji} {p!.bn} × {i.qty}</span><span className="text-muted-foreground">~{taka(p!.price * i.qty)}</span></li>)}</ul>
                <Button onClick={() => { const sk = cartFill(b.items, false); toast.success(`${b.bn} কার্টে যোগ হয়েছে`); if (sk.length) toast.info(`${sk.join(", ")} আজ নেই`); }}>বাস্কেট কার্টে নিন</Button>
              </Card>
            );
          })}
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
