import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catIcon } from "@/lib/categoryIcons";
import { matchProduct, useCategories } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import type { Product } from "@/lib/types";
import { taka } from "@/lib/utils";

function Tile({ emoji, icon: Icon, img, label, onClick }: { emoji?: string; icon?: LucideIcon; img?: string; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex w-24 shrink-0 flex-col items-center gap-1.5 text-center">
      <span className="grid h-[72px] w-[72px] place-items-center overflow-hidden rounded-xl border bg-muted text-4xl transition group-hover:bg-accent">{img ? <img src={img} alt="" className="h-full w-full object-cover" /> : Icon ? <Icon size={30} className="text-primary" /> : emoji}</span>
      <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{label}</span>
    </button>
  );
}

export function SearchBox() {
  const db = useDb();
  const categories = useCategories();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [mOpen, setMOpen] = useState(false); // full-screen search on small screens
  const box = useRef<HTMLFormElement>(null);
  const active = useMemo(() => db.products.filter((p) => p.active), [db.products]);
  const hits = useMemo(() => (q.trim() ? active.filter((p) => matchProduct(p, q)).slice(0, 8) : []), [active, q]);
  const popular = useMemo(() => { const t = active.filter((p) => p.tags.includes("আজকের সেরা")); return (t.length ? t : active).slice(0, 8); }, [active]);
  const drops = useMemo(() => active.filter((p) => priceDelta(p) < 0).slice(0, 8), [active]);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const go = (term: string) => { setOpen(false); setMOpen(false); setQ(""); nav(`/products${term.trim() ? `?q=${encodeURIComponent(term.trim())}` : ""}`); };
  const goCat = (id: string) => { setOpen(false); setMOpen(false); nav(`/products?cat=${id}`); };
  const shelf = (title: string, items: Product[]) => items.length > 0 && (
    <section>
      <h3 className="mb-2 text-lg font-bold">{title}</h3>
      <div className="flex flex-wrap gap-x-2 gap-y-4">{items.map((p) => <Tile key={p.id} img={productImage(p.id)} label={p.bn} onClick={() => go(p.bn)} />)}</div>
    </section>
  );
  const body = (
    <>
      {q.trim() ? (
        hits.length ? (
          <ul>{hits.map((p) => (
            <li key={p.id}><button type="button" onClick={() => go(p.bn)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-accent">
              <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-lg border bg-muted text-2xl">{productImage(p.id) ? <img src={productImage(p.id)} alt="" className="h-full w-full object-cover" /> : null}</span>
              <span className="flex-1"><span className="block font-semibold">{p.bn}</span><span className="block text-xs text-muted-foreground">{p.unit} · {p.en}</span></span>
              <span className="font-bold">~{taka(p.price)}</span>
            </button></li>
          ))}</ul>
        ) : <p className="py-6 text-center text-muted-foreground">"{q}" পাওয়া যায়নি। অন্য নামে চেষ্টা করুন।</p>
      ) : (
        <div className="flex flex-col gap-6">
          {shelf("জনপ্রিয় সার্চ", popular)}
          {shelf("দাম কমেছে", drops)}
          <section>
            <h3 className="mb-2 text-lg font-bold">ক্যাটাগরি</h3>
            <div className="flex flex-wrap gap-x-2 gap-y-4">{categories.map((c) => <Tile key={c.id} icon={catIcon(c.id)} label={c.bn} onClick={() => goCat(c.id)} />)}</div>
          </section>
        </div>
      )}
    </>
  );
  return (
    <>
      {open && <div className="fixed inset-0 top-[73px] z-10 bg-black/30" aria-hidden />}
      <form ref={box} className="relative z-20 hidden flex-1 md:block" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <Search className="absolute left-4 top-3.5 text-foreground" size={20} />
        <input value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} placeholder="সবজি খুঁজুন — বেগুন, বাইগন, কদু…" aria-label="সবজি খুঁজুন" className={`h-12 w-full rounded-full border bg-card pl-11 pr-10 text-[16px] font-medium outline-none placeholder:text-foreground/70 ${open ? "border-foreground ring-1 ring-foreground" : "border-field hover:border-foreground/40"}`} />
        {q && <button type="button" onClick={() => setQ("")} className="absolute right-4 top-3.5 text-muted-foreground" aria-label="মুছুন"><X size={18} /></button>}
        {open && (
          <div className="absolute inset-x-0 top-[calc(100%+8px)] max-h-[calc(100vh-110px)] overflow-y-auto rounded-2xl border bg-card p-5 shadow-xl">
            {body}
          </div>
        )}
      </form>
      <Button variant="ghost" size="icon" className="ml-auto shrink-0 md:hidden" aria-label="সার্চ" onClick={() => setMOpen(true)}><Search size={22} /></Button>
      {mOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-card md:hidden" role="dialog" aria-label="সার্চ">
          <form className="flex items-center gap-2 border-b p-3" onSubmit={(e) => { e.preventDefault(); go(q); }}>
            <Button type="button" variant="ghost" size="icon" aria-label="বন্ধ করুন" onClick={() => setMOpen(false)}><ArrowLeft size={22} /></Button>
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 text-foreground" size={18} />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="সবজি খুঁজুন — বেগুন, বাইগন, কদু…" aria-label="সবজি খুঁজুন" className="h-11 w-full rounded-full border border-foreground bg-card pl-10 pr-10 text-[15px] outline-none ring-1 ring-foreground" />
              {q && <button type="button" onClick={() => setQ("")} className="absolute right-3 top-3 text-muted-foreground" aria-label="মুছুন"><X size={18} /></button>}
            </div>
          </form>
          <div className="flex-1 overflow-y-auto p-4">{body}</div>
        </div>
      )}
    </>
  );
}
