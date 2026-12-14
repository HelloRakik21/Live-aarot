import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Copy, Download, Facebook, Image as ImageIcon, LayoutTemplate, MessageCircle, Palette, Plus, Save, Search, ShoppingBasket, Share2, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Pick } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { updateSettings } from "@/lib/actions";
import { matchProduct } from "@/lib/hooks";
import { buildCaption, renderPost } from "@/lib/postCanvas";
import { DEFAULT_POST_TEMPLATES, LAYOUTS, layoutOf, normTemplate, PRESET_COLORS, SIZES, TEXT_LABEL } from "@/lib/postTemplates";
import { productImage } from "@/lib/productImage";
import type { PostLayout, PostSize, PostTemplate, PostText } from "@/lib/settings";
import { useDb } from "@/lib/store";
import { addDays, fmtDate, todayISO } from "@/lib/time";
import { cn, taka, uid } from "@/lib/utils";

const GROUP_LABEL = { multi: "মাল্টি প্রোডাক্ট", single: "সিঙ্গেল প্রোডাক্ট", other: "অন্যান্য" } as const;
const TEXTS: PostText[] = ["badge", "headline", "subline", "cta"];
const TEXT_PH: Record<PostText, string> = { badge: "আজকের বাজারের সেরা দাম", headline: "আজকের বাজার, আজই নিন", subline: "তাজা বাজার • পাইকারি দামে", cta: "এখনই অর্ডার করুন" };

/** Reads an image file and shrinks it so it fits comfortably in browser storage. */
const readImage = (file: File, max: number) => new Promise<string>((res, rej) => {
  const fr = new FileReader();
  fr.onerror = () => rej(new Error("read"));
  fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error("img")); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement("canvas"); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.82)); }; im.src = String(fr.result); };
  fr.readAsDataURL(file);
});

function Section({ icon: Icon, title, sub, right, children }: { icon: typeof Check; title: string; sub?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="gap-4 py-5">
      <CardHeader className="px-5"><CardTitle className="flex items-center gap-2 text-base"><Icon size={18} className="text-primary" />{title}</CardTitle>{sub && <CardDescription>{sub}</CardDescription>}{right && <div className="col-start-2 row-span-2 row-start-1 self-start justify-self-end">{right}</div>}</CardHeader>
      <CardContent className="flex flex-col gap-4 px-5">{children}</CardContent>
    </Card>
  );
}

export default function Social() {
  const db = useDb();
  const list = useMemo(() => (db.settings.postTemplates ?? DEFAULT_POST_TEMPLATES).map(normTemplate), [db.settings.postTemplates]);
  const [id, setId] = useState(list[0].id);
  const saved = list.find((x) => x.id === id) ?? list[0];
  const [t, setT] = useState<PostTemplate>(saved);
  const [date, setDate] = useState(todayISO());
  const [caption, setCaption] = useState("");
  const [capEdited, setCapEdited] = useState(false);
  const [q, setQ] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { setT(saved); setCapEdited(false); }, [saved.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const meta = layoutOf(t.layout);
  const active = useMemo(() => db.products.filter((p) => p.active), [db.products]);
  const auto = useMemo(() => [...active].sort((a, b) => Number(!!b.regularPrice) - Number(!!a.regularPrice) || Number(b.prevPrice !== b.price) - Number(a.prevPrice !== a.price)).slice(0, meta.max || 6), [active, meta.max]);
  const chosen = useMemo(() => t.productIds.map((pid) => db.products.find((p) => p.id === pid)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, meta.max || 6), [t.productIds, db.products, meta.max]);
  const products = chosen.length ? chosen : auto;
  const coupons = db.settings.coupons.filter((c) => c.active);
  const coupon = db.settings.coupons.find((c) => c.code === t.couponCode) ?? coupons[0];
  const area = db.areas.find((a) => a.id === t.areaId);
  const areaText = area ? area.bn : db.areas.filter((a) => a.active).slice(0, 4).map((a) => a.bn).join(" · ");
  const data = useMemo(() => ({ t, dateLabel: fmtDate(date), products, coupon, areaText }), [t, date, products, coupon, areaText]);
  const dirty = JSON.stringify(t) !== JSON.stringify(saved);

  useEffect(() => { const el = canvas.current; if (el) void renderPost(el, data); if (!capEdited) setCaption(buildCaption(data)); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof PostTemplate>(k: K, v: PostTemplate[K]) => setT((x) => ({ ...x, [k]: v }));
  const persist = (next: PostTemplate[]) => updateSettings("সোশ্যাল টেমপ্লেট", (s) => { s.postTemplates = next; });
  const save = () => { try { persist(list.some((x) => x.id === t.id) ? list.map((x) => (x.id === t.id ? t : x)) : [...list, t]); toast.success("টেমপ্লেট সেভ হয়েছে"); } catch { toast.error("সেভ করা যায়নি — ছবি ছোট করুন"); } };
  const create = () => { const n: PostTemplate = { ...DEFAULT_POST_TEMPLATES[0], id: uid("t"), name: "নতুন টেমপ্লেট" }; persist([...list, n]); setId(n.id); };
  const dup = () => { const n = { ...t, id: uid("t"), name: `${t.name} (কপি)` }; persist([...list, n]); setId(n.id); toast.success("কপি হয়েছে"); };
  const del = () => { if (list.length <= 1) return toast.error("অন্তত একটি টেমপ্লেট রাখতে হবে"); const next = list.filter((x) => x.id !== t.id); persist(next); setId(next[0].id); toast.success("মুছে ফেলা হয়েছে"); };
  const pickLayout = (l: PostLayout) => setT((x) => ({ ...x, layout: l, productIds: x.productIds.slice(0, layoutOf(l).max || 6) }));

  const addProduct = (pid: string) => setT((x) => { if (x.productIds.includes(pid)) return x; if (meta.max === 1) return { ...x, productIds: [pid] }; if (x.productIds.length >= meta.max) { toast.error(`এই টেমপ্লেটে সর্বোচ্চ ${meta.max}টি পণ্য`); return x; } return { ...x, productIds: [...x.productIds, pid] }; });
  const move = (i: number, d: -1 | 1) => setT((x) => { const a = [...x.productIds]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, productIds: a }; });
  const upload = async (k: "logo" | "header", f?: File) => { if (!f) return; try { set(k, await readImage(f, k === "logo" ? 400 : 1400)); } catch { toast.error("ছবিটি পড়া যায়নি"); } };

  const blob = () => new Promise<Blob>((res, rej) => canvas.current?.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
  const fileName = `post-${date}-${t.layout}.png`;
  const download = async () => { const url = URL.createObjectURL(await blob()); const a = document.createElement("a"); a.href = url; a.download = fileName; a.click(); URL.revokeObjectURL(url); toast.success("ছবি ডাউনলোড হয়েছে"); };
  const copyCap = async () => { await navigator.clipboard?.writeText(caption); toast.success("ক্যাপশন কপি হয়েছে"); };
  const share = async () => { const file = new File([await blob()], fileName, { type: "image/png" }); if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: caption }); } catch { /* cancelled */ } } else toast.message("এই ব্রাউজারে সরাসরি শেয়ার চলে না। ছবি ডাউনলোড করে ক্যাপশন কপি করুন।"); };
  const site = typeof window !== "undefined" ? window.location.origin : "";
  const needsProducts = meta.group !== "other";
  const matches = active.filter((p) => matchProduct(p, q) && !t.productIds.includes(p.id));

  return (
    <Guard perm="social">
      <PageTitle sub="টেমপ্লেট বেছে আজকের দাম বা অফার দিয়ে পোস্টের ছবি ও ক্যাপশন বানান, তারপর সোশ্যাল মিডিয়ায় দিন">সোশ্যাল পোস্ট</PageTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-muted-foreground">সেভ করা টেমপ্লেট:</span>
        {list.map((x) => (
          <button key={x.id} type="button" onClick={() => setId(x.id)} aria-pressed={x.id === id} className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors", x.id === id ? "border-foreground/25 bg-card ring-1 ring-foreground/15" : "bg-card/60 text-muted-foreground hover:bg-card hover:text-foreground")}>
            <span className="size-3 rounded-full" style={{ background: x.primary }} />{x.name}
          </button>
        ))}
        <Button variant="outline" size="sm" className="rounded-full" onClick={create}><Plus size={14} />নতুন</Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex flex-col gap-4">
          <Section icon={LayoutTemplate} title="টেমপ্লেট" sub={meta.hint} right={<span className="rounded-full bg-soft-green px-3 py-1 text-xs font-bold text-success">{meta.label}</span>}>
            <Field label="এই সেভ করা টেমপ্লেটের নাম"><Input value={t.name} onChange={(e) => set("name", e.target.value)} /></Field>
            {(["multi", "single", "other"] as const).map((g) => (
              <div key={g}><p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{GROUP_LABEL[g]}</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{LAYOUTS.filter((l) => l.group === g).map((l) => (
                  <button key={l.id} type="button" onClick={() => pickLayout(l.id)} aria-pressed={t.layout === l.id} className={cn("flex flex-col gap-2 rounded-2xl border p-2 text-left transition-colors", t.layout === l.id ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/40 dark:bg-emerald-950/30" : "bg-card hover:bg-accent")}>
                    <span className="h-14 w-full rounded-xl" style={{ background: `linear-gradient(135deg, ${l.mock[0]}, ${l.mock[1]})` }} />
                    <span className="px-1 text-[13px] font-bold">{l.label}</span>
                  </button>))}</div>
              </div>
            ))}
          </Section>

          {needsProducts && (
            <Section icon={ShoppingBasket} title="পণ্য" right={<span className="rounded-full bg-muted px-3 py-1 text-xs font-bold">{chosen.length}/{meta.max}</span>} sub={chosen.length ? undefined : "কিছু না বাছলে অফারে থাকা ও দাম বদলানো পণ্য নিজে থেকে আসবে"}>
              {chosen.length > 0 && (
                <div className="flex flex-col gap-2"><p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">বাছা পণ্য</p>
                  {chosen.map((p, i) => (
                    <div key={p.id} className="flex items-center gap-1 rounded-xl border bg-muted/40 p-2 sm:gap-3">
                      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white text-2xl">{productImage(p.id) ? <img src={productImage(p.id)} alt="" className="size-full object-cover" /> : null}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{p.bn}</span><span className="text-xs text-muted-foreground">{p.unit} · {taka(p.price)}</span></span>
                      <Button size="icon" variant="ghost" className="size-8" disabled={i === 0} onClick={() => move(i, -1)} aria-label="ওপরে"><ArrowUp size={15} /></Button>
                      <Button size="icon" variant="ghost" className="size-8" disabled={i === chosen.length - 1} onClick={() => move(i, 1)} aria-label="নিচে"><ArrowDown size={15} /></Button>
                      <Button size="icon" variant="ghost" className="size-8 text-destructive" onClick={() => set("productIds", t.productIds.filter((x) => x !== p.id))} aria-label="সরান"><Trash2 size={15} /></Button>
                    </div>))}
                </div>)}
              <div className="relative"><Search size={16} className="absolute left-3 top-3 text-muted-foreground" /><Input className="h-10 pl-9" placeholder="পণ্য খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                {matches.map((p) => (
                  <button key={p.id} type="button" onClick={() => addProduct(p.id)} className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-accent">
                    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-white text-xl">{productImage(p.id) ? <img src={productImage(p.id)} alt="" className="size-full object-cover" /> : null}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.bn}</span><span className="text-xs text-muted-foreground">{p.unit}</span></span>
                    <span className="text-sm font-bold text-success">{taka(p.price)}</span>
                  </button>))}
                {!matches.length && <p className="py-4 text-center text-sm text-muted-foreground">আর কোনো পণ্য নেই</p>}
              </div>
            </Section>)}

          {t.layout === "offer" && (
            <Section icon={ShoppingBasket} title="কোন কুপন" sub="চালু কুপনগুলো থেকে বাছুন">
              <div className="flex flex-wrap gap-2">{coupons.map((c) => <button key={c.code} type="button" onClick={() => set("couponCode", c.code)} aria-pressed={coupon?.code === c.code} className={cn("rounded-full border px-3 py-1.5 text-xs font-bold", coupon?.code === c.code ? "border-foreground/30 bg-muted ring-1 ring-foreground/15" : "bg-card hover:bg-accent")}>{c.code}</button>)}{!coupons.length && <p className="text-sm text-muted-foreground">কোনো চালু কুপন নেই। "কুপন" পেজ থেকে যোগ করুন।</p>}</div>
            </Section>)}
          {(t.layout === "message" || t.layout === "offer") && <Section icon={LayoutTemplate} title={t.layout === "message" ? "বার্তা" : "অতিরিক্ত লেখা (ঐচ্ছিক)"}><Textarea rows={t.layout === "message" ? 5 : 2} value={t.body} onChange={(e) => set("body", e.target.value)} placeholder="যা জানাতে চান লিখুন" /></Section>}

          <Section icon={Palette} title="ব্র্যান্ড ও ডিজাইন">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="প্ল্যাটফর্ম সাইজ"><Pick className="h-auto min-h-11 w-full whitespace-normal text-left [&_span]:block" value={t.size} onChange={(v) => set("size", v as PostSize)} options={(Object.keys(SIZES) as PostSize[]).map((k) => ({ value: k, label: SIZES[k].label }))} /></Field>
              <Field label="ব্যানারের তারিখ">
                <div className="flex flex-wrap gap-2"><Input aria-label="ব্যানারের তারিখ" type="date" value={date} onChange={(e) => setDate(e.target.value || todayISO())} className="h-11 min-w-0 flex-[1_1_9rem]" /><Button variant="outline" className="h-11 px-3" onClick={() => setDate(todayISO())}>আজ</Button><Button variant="outline" className="h-11 px-3" onClick={() => setDate(addDays(todayISO(), 1))}>+১</Button></div>
              </Field>
              <Field label="ডেলিভারি এলাকা"><Pick value={t.areaId || "all"} onChange={(v) => set("areaId", v === "all" ? "" : v)} options={[{ value: "all", label: "সব ডেলিভারি এলাকা" }, ...db.areas.filter((a) => a.active).map((a) => ({ value: a.id, label: a.bn }))]} /></Field>
              <Field label="ব্র্যান্ড নাম"><Input value={t.brand} onChange={(e) => set("brand", e.target.value)} /></Field>
              <Field label="ফোন নম্বর (ফুটারে)"><Input value={t.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" /></Field>
              <Field label="হ্যাশট্যাগ"><Input value={t.hashtags} onChange={(e) => set("hashtags", e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(["logo", "header"] as const).map((k) => (
                <div key={k} className="flex flex-col gap-1.5"><span className="text-sm font-bold">{k === "logo" ? "লোগো" : "হেডার ছবি"}</span>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed bg-muted/40 p-3 hover:bg-accent">
                    <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-card">{t[k] ? <img src={t[k]} alt="" className="size-full object-cover" /> : <Upload size={18} className="text-primary" />}</span>
                    <span className="min-w-0 flex-1 text-sm"><b className="block">{t[k] ? "ছবি বদলান" : k === "logo" ? "লোগো আপলোড (ফাঁকা = সাইটের লোগো)" : "হেডার ছবি আপলোড"}</b><span className="text-xs text-muted-foreground">JPG, PNG বা WebP</span></span>
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void upload(k, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  {t[k] && <button type="button" onClick={() => set(k, "")} className="flex w-fit items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"><X size={12} />সরিয়ে ফেলুন</button>}
                </div>))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="প্রাইমারি রং"><div className="flex items-center gap-2"><input type="color" value={t.primary} onChange={(e) => set("primary", e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border bg-card p-1" /><span className="text-sm font-mono text-muted-foreground">{t.primary}</span></div></Field>
              <Field label="অ্যাকসেন্ট রং"><div className="flex items-center gap-2"><input type="color" value={t.accent} onChange={(e) => set("accent", e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border bg-card p-1" /><span className="text-sm font-mono text-muted-foreground">{t.accent}</span></div></Field>
            </div>
            <div className="flex flex-wrap gap-2">{PRESET_COLORS.map(([p, a]) => <button key={p} type="button" aria-label={`রং ${p}`} onClick={() => setT((x) => ({ ...x, primary: p, accent: a }))} className="flex h-9 w-16 overflow-hidden rounded-full border ring-offset-1 hover:ring-2 hover:ring-foreground/30"><span className="flex-1" style={{ background: p }} /><span className="w-5" style={{ background: a }} /></button>)}</div>
          </Section>

          <Section icon={ImageIcon} title="ব্যানারের লেখা" sub="লেখা সম্পাদনা ও দেখানো/লুকানো নিয়ন্ত্রণ করুন">
            {TEXTS.filter((k) => t.layout !== "message" || k !== "badge").map((k) => {
              const hidden = t.hide.includes(k);
              return (
                <div key={k} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between"><span className="text-sm font-bold">{TEXT_LABEL[k]}</span>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-muted-foreground"><input type="checkbox" className="size-4 accent-emerald-600" checked={hidden} onChange={(e) => set("hide", e.target.checked ? [...t.hide, k] : t.hide.filter((x) => x !== k))} />লুকান</label></div>
                  <Input value={t[k]} disabled={hidden} placeholder={TEXT_PH[k]} onChange={(e) => set(k, e.target.value)} className={cn(hidden && "opacity-50")} />
                </div>);
            })}
          </Section>

          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={!dirty}><Save size={16} />টেমপ্লেট সেভ করুন</Button>
            <Button variant="outline" onClick={dup}>কপি করুন</Button>
            <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={del}><Trash2 size={16} />মুছুন</Button>
            {dirty && <span className="self-center text-xs font-semibold text-amber-600">সেভ না করা পরিবর্তন আছে</span>}
          </div>
        </div>

        <div className="flex flex-col gap-4 xl:sticky xl:top-20">
          <Card className="gap-3 py-5">
            <CardHeader className="px-5"><CardTitle className="flex items-center gap-2"><ImageIcon size={18} />প্রিভিউ</CardTitle><CardDescription>{SIZES[t.size].label}</CardDescription></CardHeader>
            <CardContent className="px-5"><canvas ref={canvas} className="mx-auto max-h-[70vh] w-auto max-w-full rounded-2xl border bg-muted" style={{ aspectRatio: `${SIZES[t.size].w} / ${SIZES[t.size].h}` }} /><p className="mt-2 text-center text-xs text-muted-foreground">{products.length ? `${products.length}টি পণ্য ব্যানারে দেখানো হচ্ছে` : ""}</p></CardContent>
          </Card>
          <Card className="gap-3 py-5">
            <CardHeader className="px-5"><CardTitle>ক্যাপশন</CardTitle><CardDescription>ছবির সাথে পোস্টে বসাবেন। চাইলে বদলে নিন।</CardDescription></CardHeader>
            <CardContent className="flex flex-col gap-3 px-5">
              <Textarea rows={8} value={caption} onChange={(e) => { setCaption(e.target.value); setCapEdited(true); }} />
              {capEdited && <button type="button" onClick={() => { setCaption(buildCaption(data)); setCapEdited(false); }} className="w-fit text-xs font-bold text-muted-foreground underline underline-offset-2">অটো ক্যাপশনে ফিরুন</button>}
              <div className="grid grid-cols-2 gap-2 [&>*]:h-auto [&>*]:min-h-11 [&>*]:px-2 [&>*]:whitespace-normal">
                <Button onClick={download}><Download size={16} />ছবি নামান</Button>
                <Button variant="outline" onClick={copyCap}><Copy size={16} />ক্যাপশন কপি</Button>
                <Button variant="outline" onClick={share}><Share2 size={16} />শেয়ার</Button>
                <Button variant="outline" asChild><a href={`https://wa.me/?text=${encodeURIComponent(caption)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} />WhatsApp</a></Button>
                <Button variant="outline" className="col-span-2" asChild><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(site)}&quote=${encodeURIComponent(caption)}`} target="_blank" rel="noreferrer" onClick={() => void copyCap()}><Facebook size={16} />Facebook-এ পোস্ট করুন (ক্যাপশন কপি হবে)</a></Button>
              </div>
              <p className="text-xs text-muted-foreground">ফেসবুক/ইনস্টাগ্রামে সরাসরি অটো-পোস্ট করতে ওদের API কী ও সার্ভার লাগে, এখনো যোগ হয়নি। এখন ছবি নামিয়ে ওখানে আপলোড করতে হবে।</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </Guard>
  );
}
