import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, type LucideIcon } from "lucide-react";
import { catIcon } from "@/lib/categoryIcons";
import { matchProduct } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { priceDelta } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { CATEGORIES, type Product } from "@/lib/types";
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
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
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
  const go = (term: string) => { setOpen(false); setQ(""); nav(`/products${term.trim() ? `?q=${encodeURIComponent(term.trim())}` : ""}`); };
  const goCat = (id: string) => { setOpen(false); nav(`/products?cat=${id}`); };
  const shelf = (title: string, items: Product[]) => items.length > 0 && (
    <section>
      <h3 className="mb-2 text-lg font-bold">{title}</h3>
      <div className="flex flex-wrap gap-x-2 gap-y-4">{items.map((p) => <Tile key={p.id} emoji={p.emoji} img={productImage(p.id)} label={p.bn} onClick={() => go(p.bn)} />)}</div>
    </section>
  );
  return (
    <>
      {open && <div className="fixed inset-0 top-[73px] z-10 bg-black/30" aria-hidden />}
      <form ref={box} className="relative z-20 hidden flex-1 md:block" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <Search className="absolute left-3.5 top-3 text-foreground" size={18} />
        <input value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} placeholder="সবজি খুঁজুন — বেগুন, বাইগন, কদু…" aria-label="সবজি খুঁজুন" className={`h-11 w-full rounded-full border bg-muted pl-10 pr-10 text-[15px] outline-none ${open ? "border-foreground bg-white ring-1 ring-foreground" : "border-input"}`} />
        {q && <button type="button" onClick={() => setQ("")} className="absolute right-3 top-3 text-muted-foreground" aria-label="মুছুন"><X size={18} /></button>}
        {open && (
          <div className="absolute inset-x-0 top-[calc(100%+8px)] max-h-[calc(100vh-110px)] overflow-y-auto rounded-2xl border bg-white p-5 shadow-xl">
            {q.trim() ? (
              hits.length ? (
                <ul>{hits.map((p) => (
                  <li key={p.id}><button type="button" onClick={() => go(p.bn)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-accent">
                    <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-lg border bg-muted text-2xl">{productImage(p.id) ? <img src={productImage(p.id)} alt="" className="h-full w-full object-cover" /> : p.emoji}</span>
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
                  <div className="flex flex-wrap gap-x-2 gap-y-4">{CATEGORIES.map((c) => <Tile key={c.id} icon={catIcon(c.id)} label={c.bn} onClick={() => goCat(c.id)} />)}</div>
                </section>
              </div>
            )}
          </div>
        )}
      </form>
    </>
  );
}
