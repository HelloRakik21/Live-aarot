import { ProductThumb } from "@/components/ProductThumb";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Save, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Pick } from "@/components/Pick";
import { setPrices, upsertProduct } from "@/lib/actions";
import { matchProduct, useCategories } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { todayISO } from "@/lib/time";
import type { Product } from "@/lib/types";
import { cn, normalizeDigits, toBn } from "@/lib/utils";

/** What the admin edits per row. `price` is the regular price; `offer` (if set) is what customers pay until `offerEnds`. */
type Row = { priority: string; category: string; price: string; offer: string; offerEnds: string; unit: string; minQty: string; step: string; active: boolean };
const toRow = (p: Product): Row => ({ priority: p.priority ? String(p.priority) : "", category: p.category, price: String(p.regularPrice ?? p.price), offer: p.regularPrice ? String(p.price) : "", offerEnds: p.offerEnds ?? "", unit: p.unit, minQty: p.minQty ? String(p.minQty) : "", step: String(p.step), active: p.active });
const n = (s: string) => Number(normalizeDigits(s)) || 0;
const labels: Record<keyof Row, string> = {
  priority: "অগ্রাধিকার", category: "ক্যাটাগরি", price: "দাম (৳)", offer: "অফার দাম (৳)",
  offerEnds: "অফার শেষ", unit: "ইউনিট", minQty: "ন্যূনতম অর্ডার", step: "অ্যাড-অন পরিমাণ", active: "দৃশ্যমান",
};
const SIZES = ["10", "25", "50", "all"];

export function ProductGrid({ onEdit, onNew }: { onEdit: (p: Product) => void; onNew: () => void }) {
  const db = useDb();
  const cats = useCategories(true);
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  useEffect(() => { setQ(sp.get("q") ?? ""); setPage(1); }, [sp]);
  const [size, setSize] = useState("25");
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<Record<string, Partial<Row>>>({});
  const sorted = useMemo(() => [...db.products].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99) || a.bn.localeCompare(b.bn)), [db.products]);
  const rows = sorted.filter((p) => matchProduct(p, q));
  const per = size === "all" ? Math.max(rows.length, 1) : Number(size);
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const cur = Math.min(page, pages);
  const view = rows.slice((cur - 1) * per, cur * per);
  const val = (p: Product): Row => ({ ...toRow(p), ...draft[p.id] });
  const set = (id: string, k: keyof Row, v: string | boolean) => setDraft((d) => ({ ...d, [id]: { ...d[id], [k]: v } }));
  const changed = db.products.filter((p) => draft[p.id] && JSON.stringify(val(p)) !== JSON.stringify(toRow(p)));

  const save = () => {
    const bad = changed.find((p) => { const r = val(p); return !(n(r.price) > 0) || (r.offer !== "" && !(n(r.offer) > 0 && n(r.offer) < n(r.price))); });
    if (bad) return toast.error(`${bad.bn}: দাম ঠিক নেই (অফার দাম আসল দামের চেয়ে কম হতে হবে)`);
    for (const p of changed) {
      const r = val(p), offer = r.offer !== "";
      upsertProduct({ ...p, priority: n(r.priority) || undefined, category: r.category, unit: r.unit.trim() || p.unit, minQty: n(r.minQty) || undefined, step: n(r.step) || p.step, active: r.active, regularPrice: offer ? n(r.price) : undefined, offerEnds: offer && r.offerEnds ? r.offerEnds : undefined });
    }
    setPrices(changed.map((p) => { const r = val(p); return { productId: p.id, price: r.offer !== "" ? n(r.offer) : n(r.price) }; }));
    setDraft({}); toast.success(`${changed.length}টি পণ্য আপডেট হয়েছে`);
  };

  const exportCsv = () => {
    const head = ["priority", "name_bn", "name_en", "category", "price", "offer_price", "offer_ends", "unit", "min_qty", "add_on_qty", "visible"];
    const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = sorted.map((p) => { const r = toRow(p); return [r.priority, p.bn, p.en, cats.find((c) => c.id === p.category)?.bn ?? p.category, r.price, r.offer, r.offerEnds, r.unit, r.minQty, r.step, r.active ? "yes" : "no"].map(esc).join(","); });
    const url = URL.createObjectURL(new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `products-cms-${todayISO()}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  const [more, setMore] = useState(false);
  const cell = "h-9 min-w-0 px-2 text-sm";
  const th = "px-2 py-3 text-left text-xs font-bold text-muted-foreground whitespace-nowrap";
  return (
    <div className="flex flex-col gap-3">
      <div className="product-tools flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-60 max-sm:basis-full"><Search size={16} className="absolute left-3 top-3 text-muted-foreground" /><Input className="h-10 pl-9" type="search" placeholder="নাম বা ইউনিট দিয়ে খুঁজুন" aria-label="পণ্য খুঁজুন" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <Button variant="outline" onClick={() => setMore(!more)} aria-pressed={more}>{more ? "কম তথ্য" : "আরও তথ্য"}</Button>
        <Button variant="outline" onClick={exportCsv}><Download size={16} />CSV</Button>
        <Button onClick={onNew}><Plus size={16} />নতুন পণ্য</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-bold">{toBn(rows.length)}টি পণ্য</p>
        <div className="ml-auto flex items-center gap-1">
          <div className="w-20"><Pick className="h-9 w-full" value={size} onChange={(v) => { setSize(v); setPage(1); }} options={SIZES.map((s) => ({ value: s, label: s === "all" ? "সব" : `${s}টি` }))} /></div>
          <Button size="icon" variant="outline" className="size-9" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="আগের পেজ"><ChevronLeft size={16} /></Button>
          <span className="min-w-10 text-center text-sm font-bold">{toBn(cur)} / {toBn(pages)}</span>
          <Button size="icon" variant="outline" className="size-9" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="পরের পেজ"><ChevronRight size={16} /></Button>
        </div>
      </div>
      <div className="admin-table product-table overflow-x-auto border bg-card">
        <table className="w-full text-sm" data-expanded={more}>
          <thead className="border-b bg-muted/50"><tr>
            <th className={th}>অগ্রাধিকার</th><th className={th}>পণ্য</th><th className={th}>ক্যাটাগরি</th><th className={th}>দাম (৳)</th><th className={th}>অফার দাম (৳)</th>{more && <th className={th}>অফার শেষ</th>}<th className={th}>ইউনিট</th>{more && <><th className={th}>ন্যূনতম অর্ডার</th><th className={th}>অ্যাড-অন পরিমাণ</th></>}<th className={th}>দৃশ্যমান</th><th className={th} />
          </tr></thead>
          <tbody>{view.map((p) => { const r = val(p), dirty = !!draft[p.id] && JSON.stringify(r) !== JSON.stringify(toRow(p)); const hot = (k: keyof Row) => dirty && r[k] !== toRow(p)[k]; const inp = (k: keyof Row, w: string, extra?: object) => <Input aria-label={`${p.bn} ${labels[k]}`} placeholder="—" {...extra} className={cn(cell, w, hot(k) && "border-amber-400 bg-amber-50 dark:bg-amber-950/30")} value={String(r[k])} onChange={(e) => set(p.id, k, e.target.value)} />;
            return (
              <tr key={p.id} className={cn("border-b last:border-0", dirty && "bg-amber-50/40 dark:bg-amber-950/10")}>
                <td data-field="priority" data-label={labels.priority} className="px-2 py-1.5">{inp("priority", "w-16", { inputMode: "numeric" })}</td>
                <td data-field="name" className="px-2 py-1.5 font-semibold whitespace-nowrap"><span className="flex items-center gap-2"><ProductThumb id={p.id} /><span>{p.bn}<span className="block text-xs font-normal text-muted-foreground">{p.en}</span></span></span></td>
                <td data-field="category" data-label={labels.category} className="px-2 py-1.5"><div className="w-40"><Pick className="h-9 w-full text-sm" value={r.category} onChange={(v) => set(p.id, "category", v)} options={cats.map((c) => ({ value: c.id, label: c.bn }))} /></div></td>
                <td data-field="price" data-label={labels.price} className="px-2 py-1.5">{inp("price", "w-24", { inputMode: "decimal" })}</td>
                <td data-field="offer" data-label={labels.offer} className="px-2 py-1.5">{inp("offer", "w-24", { inputMode: "decimal", placeholder: "—" })}</td>
                {more && <td data-field="offerEnds" data-label={labels.offerEnds} className="px-2 py-1.5"><Input aria-label={`${p.bn} অফার শেষ`} type="date" disabled={r.offer === ""} className={cn(cell, "w-36", !r.offerEnds && "text-muted-foreground/30", hot("offerEnds") && "border-amber-400 bg-amber-50 dark:bg-amber-950/30")} value={r.offerEnds} onChange={(e) => set(p.id, "offerEnds", e.target.value)} /></td>}
                <td data-field="unit" data-label={labels.unit} className="px-2 py-1.5">{inp("unit", "w-28")}</td>
                {more && <><td data-field="minQty" data-label={labels.minQty} className="px-2 py-1.5">{inp("minQty", "w-20", { inputMode: "decimal", placeholder: "—" })}</td><td data-field="step" data-label={labels.step} className="px-2 py-1.5">{inp("step", "w-20", { inputMode: "decimal" })}</td></>}
                <td data-field="active" data-label={labels.active} className="px-2 py-1.5"><Switch checked={r.active} onCheckedChange={(v) => set(p.id, "active", v)} aria-label={`${p.bn} দৃশ্যমান`} /></td>
                <td data-field="edit" className="px-2 py-1.5"><Button size="sm" variant="ghost" onClick={() => onEdit(p)} aria-label="বিস্তারিত সম্পাদনা"><Pencil size={15} /></Button></td>
              </tr>); })}
            {!view.length && <tr><td colSpan={more ? 11 : 8} className="py-12 text-center text-muted-foreground">কোনো পণ্য পাওয়া যায়নি</td></tr>}
          </tbody>
        </table>
      </div>
      {changed.length > 0 && (
        <div className="admin-save no-print flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-2 shadow-lg">
          <Button variant="ghost" onClick={() => setDraft({})}>বাতিল</Button>
          <Button onClick={save}><Save size={16} />সংরক্ষণ ({toBn(changed.length)})</Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">অফার দাম দিলে গ্রাহক সেই দামে কিনবেন, আসল দাম কাটা দাগসহ দেখাবে। অফার শেষের পর দাম নিজে থেকে আসল দামে ফিরে যায়।</p>
    </div>
  );
}
