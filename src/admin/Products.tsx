import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Pick } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { deleteBasket, upsertBasket, upsertProduct } from "@/lib/actions";
import { useDb } from "@/lib/store";
import { productImage } from "@/lib/productImage";
import { type Basket, type CategoryId, type Product } from "@/lib/types";
import { useCategories } from "@/lib/hooks";
import { ProductGrid } from "./ProductGrid";
import { normalizeDigits, taka, uid } from "@/lib/utils";

/** Shrinks a photo so it stays small in browser storage. */
const shrink = (file: File, max: number) => new Promise<string>((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error("read")); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("img")); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.82)); }; im.src = String(fr.result); }; fr.readAsDataURL(file); });
const TAGS = ["আজকের সেরা", "মৌসুমি"];
const blank = (): Product => ({ id: uid("p"), bn: "", en: "", synonyms: [], category: "essential", unit: "1 কেজি", step: 1, price: 0, prevPrice: 0, priceAt: Date.now(), priceBy: "", active: true, tags: [] });

function ProductDialog({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const db = useDb();
  const CATEGORIES = useCategories(true);
  const [f, setF] = useState<Product | null>(p);
  const [syn, setSyn] = useState(p?.synonyms.join(", ") ?? "");
  const [price, setPrice] = useState(String(p?.price ?? ""));
  if (p && f?.id !== p.id) { setF(p); setSyn(p.synonyms.join(", ")); setPrice(String(p.price)); }
  const isNew = !!f && !db.products.some((x) => x.id === f.id);
  const save = () => {
    if (!f?.bn.trim()) return toast.error("বাংলা নাম লিখুন");
    const pr = Number(normalizeDigits(price));
    if (isNew && !(pr > 0)) return toast.error("দাম দিন");
    upsertProduct({ ...f, synonyms: syn.split(",").map((x) => x.trim()).filter(Boolean), price: isNew ? pr : f.price, prevPrice: isNew ? pr : f.prevPrice });
    toast.success("সংরক্ষিত"); onClose();
  };
  return (
    <Dialog open={!!p} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isNew ? "নতুন পণ্য" : "পণ্য সম্পাদনা"}</DialogTitle></DialogHeader>
        {f && <div className="flex flex-col gap-3">
          <Field label="পণ্যের ছবি" hint="ছবি না দিলে ফাঁকা ছবি দেখাবে। ছবি নিজে ছোট হয়ে সেভ হয়"><div className="flex items-center gap-3"><img src={f.image ?? productImage(f.id)} alt="" className="size-20 rounded-xl border bg-muted object-cover" /><div className="flex flex-col gap-2"><Button type="button" variant="outline" size="sm" asChild><label className="cursor-pointer"><Upload size={14} />ছবি আপলোড<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; try { setF({ ...f, image: await shrink(file, 700) }); } catch { toast.error("ছবিটি পড়া যায়নি"); } }} /></label></Button>{f.image && <button type="button" onClick={() => setF({ ...f, image: undefined })} className="w-fit text-xs font-bold text-muted-foreground underline underline-offset-2">আপলোড করা ছবি সরান</button>}</div></div></Field>
          <Field label="বাংলা নাম"><Input value={f.bn} onChange={(e) => setF({ ...f, bn: e.target.value })} /></Field>
          <Field label="ইংরেজি নাম (ছোট অক্ষরে দেখানো হবে)"><Input value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} /></Field>
          <Field label="সিনোনিম / আঞ্চলিক নাম (কমা দিয়ে)" hint="সার্চে মিলবে — যেমন: কদু, বেগুন/বাইগন"><Input value={syn} onChange={(e) => setSyn(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ক্যাটাগরি"><Pick value={f.category} onChange={(v) => setF({ ...f, category: v as CategoryId })} options={CATEGORIES.map((c) => ({ value: c.id, label: c.bn }))} /></Field>
            <Field label="একক (দামের ভিত্তি)"><Input value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="1 কেজি / 500 গ্রাম / 1 হালি" /></Field>
          </div>
          {isNew && <Field label="শুরুর দাম (৳)"><Input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>}
          <Field label="ট্যাগ"><div className="flex flex-wrap gap-4">{TAGS.map((t) => <label key={t} className="flex items-center gap-2"><Checkbox checked={f.tags.includes(t)} onCheckedChange={(v) => setF({ ...f, tags: v ? [...f.tags, t] : f.tags.filter((x) => x !== t) })} />{t}</label>)}</div></Field>
          <Button onClick={save}>সংরক্ষণ</Button>
        </div>}
      </DialogContent>
    </Dialog>
  );
}

function BasketDialog({ b, onClose }: { b: Basket | null; onClose: () => void }) {
  const db = useDb();
  const [f, setF] = useState<Basket | null>(b);
  if (b && f?.id !== b.id) setF(b);
  const total = f?.items.reduce((a, i) => a + (db.products.find((p) => p.id === i.productId)?.price ?? 0) * i.qty, 0) ?? 0;
  return (
    <Dialog open={!!b} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>বাস্কেট</DialogTitle></DialogHeader>
        {f && <div className="flex flex-col gap-3">
          <Field label="নাম"><Input value={f.bn} onChange={(e) => setF({ ...f, bn: e.target.value })} /></Field>
          <Field label="বিবরণ"><Input value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} /></Field>
          {f.items.map((it, i) => <div key={i} className="flex items-center gap-2"><div className="min-w-0 flex-1"><Pick value={it.productId} onChange={(v) => setF({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, productId: v } : x)) })} options={db.products.map((p) => ({ value: p.id, label: p.bn }))} className="h-9 w-full" /></div><Input className="h-9 w-16" aria-label="পরিমাণ" inputMode="numeric" value={it.qty} onChange={(e) => setF({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, qty: Number(normalizeDigits(e.target.value)) || 0 } : x)) })} /><Button size="sm" variant="ghost" aria-label="আইটেম সরান" onClick={() => setF({ ...f, items: f.items.filter((_, j) => j !== i) })}><Trash2 size={14} /></Button></div>)}
          <Button variant="outline" size="sm" className="w-fit" onClick={() => setF({ ...f, items: [...f.items, { productId: db.products[0].id, qty: 1 }] })}><Plus size={14} />আইটেম</Button>
          <p className="text-sm text-muted-foreground">আনুমানিক মোট: {taka(total)}</p>
          <Button onClick={() => { if (!f.bn.trim() || !f.items.length) return toast.error("নাম ও আইটেম দিন"); upsertBasket(f); toast.success("সংরক্ষিত"); onClose(); }}>সংরক্ষণ</Button>
        </div>}
      </DialogContent>
    </Dialog>
  );
}

export default function Products() {
  const db = useDb();
  const location = useLocation();
  const [tab, setTab] = useState("products");
  useEffect(() => { if (location.search) setTab("products"); }, [location]);
  const [p, setP] = useState<Product | null>(null);
  const [b, setB] = useState<Basket | null>(null);
  return (
    <Guard perm="products">
      <PageTitle>পণ্য ও বাস্কেট</PageTitle>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList variant="line"><TabsTrigger value="products">পণ্য ({db.products.length})</TabsTrigger><TabsTrigger value="baskets">প্রি-মেড বাস্কেট ({db.baskets.length})</TabsTrigger></TabsList>
        <TabsContent forceMount value="products" className="mt-4 data-[state=inactive]:hidden">
          <ProductGrid onEdit={setP} onNew={() => setP(blank())} />
        </TabsContent>
        <TabsContent value="baskets" className="mt-4">
          <Button className="mb-3" onClick={() => setB({ id: uid("b"), bn: "", desc: "", items: [{ productId: db.products[0].id, qty: 1 }], active: true, editable: true })}><Plus size={16} />নতুন বাস্কেট</Button>
          <div className="grid gap-3 md:grid-cols-2">
            {db.baskets.map((x) => (
              <div key={x.id} className="rounded-2xl border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold">{x.bn}</p>
                  <Switch aria-label={`${x.bn} চালু`} checked={x.active} onCheckedChange={(v) => upsertBasket({ ...x, active: v })} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{x.desc} · {x.items.length}টি আইটেম</p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
                  <Button size="sm" variant="outline" aria-label={`${x.bn} সম্পাদনা`} onClick={() => setB(x)}><Pencil size={15} />সম্পাদনা</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" aria-label={`${x.bn} মুছুন`} onClick={() => deleteBasket(x.id)}><Trash2 size={15} />মুছুন</Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
      <ProductDialog p={p} onClose={() => setP(null)} />
      <BasketDialog b={b} onClose={() => setB(null)} />
    </Guard>
  );
}
