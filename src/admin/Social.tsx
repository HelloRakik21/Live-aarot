import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, Facebook, Image as ImageIcon, MessageCircle, Plus, Save, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Guard, PageTitle } from "./AdminLayout";
import { updateSettings } from "@/lib/actions";
import { buildCaption, renderPost, SIZES, type PostSize } from "@/lib/postCanvas";
import { DEFAULT_POST_TEMPLATES, THEMES } from "@/lib/postTemplates";
import type { PostKind, PostTemplate, PostTheme } from "@/lib/settings";
import { useDb } from "@/lib/store";
import { fmtDate, todayISO } from "@/lib/time";
import { cn, taka, uid } from "@/lib/utils";

const KIND_LABEL: Record<PostKind, string> = { prices: "দামের তালিকা", offer: "অফার / কুপন", message: "ঘোষণা" };
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="flex flex-col gap-1.5"><span className="text-xs font-bold text-muted-foreground">{label}</span>{children}</label>;

export default function Social() {
  const db = useDb();
  const list = db.settings.postTemplates ?? DEFAULT_POST_TEMPLATES;
  const [id, setId] = useState(list[0].id);
  const saved = list.find((t) => t.id === id) ?? list[0];
  const [t, setT] = useState<PostTemplate>(saved);
  const [size, setSize] = useState<PostSize>("square");
  const [caption, setCaption] = useState("");
  const [capEdited, setCapEdited] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { setT(saved); setCapEdited(false); }, [saved.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = useMemo(() => db.products.filter((p) => p.active), [db.products]);
  const auto = useMemo(() => [...active].sort((a, b) => Number(b.prevPrice !== b.price) - Number(a.prevPrice !== a.price)).slice(0, 8), [active]);
  const products = useMemo(() => (t.productIds.length ? t.productIds.map((pid) => db.products.find((p) => p.id === pid)).filter((p): p is NonNullable<typeof p> => !!p) : auto), [t.productIds, db.products, auto]);
  const coupons = db.settings.coupons.filter((c) => c.active);
  const coupon = db.settings.coupons.find((c) => c.code === t.couponCode) ?? coupons[0];
  const data = useMemo(() => ({ t, size, dateLabel: fmtDate(todayISO()), products, coupon }), [t, size, products, coupon]);
  const dirty = JSON.stringify(t) !== JSON.stringify(saved);

  useEffect(() => { const el = canvas.current; if (el) void renderPost(el, data); if (!capEdited) setCaption(buildCaption(data)); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof PostTemplate>(k: K, v: PostTemplate[K]) => setT((x) => ({ ...x, [k]: v }));
  const persist = (next: PostTemplate[]) => updateSettings("সোশ্যাল টেমপ্লেট", (s) => { s.postTemplates = next; });
  const save = () => { persist(list.some((x) => x.id === t.id) ? list.map((x) => (x.id === t.id ? t : x)) : [...list, t]); toast.success("টেমপ্লেট সেভ হয়েছে"); };
  const create = () => { const n: PostTemplate = { ...DEFAULT_POST_TEMPLATES[2], id: uid("t"), name: "নতুন টেমপ্লেট", headline: "নতুন পোস্ট" }; persist([...list, n]); setId(n.id); };
  const dup = () => { const n = { ...t, id: uid("t"), name: `${t.name} (কপি)` }; persist([...list, n]); setId(n.id); toast.success("কপি হয়েছে"); };
  const del = () => { if (list.length <= 1) return toast.error("অন্তত একটি টেমপ্লেট রাখতে হবে"); const next = list.filter((x) => x.id !== t.id); persist(next); setId(next[0].id); toast.success("মুছে ফেলা হয়েছে"); };

  const blob = () => new Promise<Blob>((res, rej) => canvas.current?.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
  const fileName = `post-${todayISO()}-${t.kind}.png`;
  const download = async () => { const url = URL.createObjectURL(await blob()); const a = document.createElement("a"); a.href = url; a.download = fileName; a.click(); URL.revokeObjectURL(url); toast.success("ছবি ডাউনলোড হয়েছে"); };
  const copyCap = async () => { await navigator.clipboard?.writeText(caption); toast.success("ক্যাপশন কপি হয়েছে"); };
  const share = async () => {
    const file = new File([await blob()], fileName, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: caption }); } catch { /* cancelled */ } }
    else toast.message("এই ব্রাউজারে সরাসরি শেয়ার চলে না। ছবি ডাউনলোড করে ক্যাপশন কপি করুন।");
  };
  const toggleProduct = (pid: string) => set("productIds", t.productIds.includes(pid) ? t.productIds.filter((x) => x !== pid) : [...t.productIds, pid]);
  const site = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <Guard perm="social">
      <PageTitle sub="টেমপ্লেট বেছে আজকের দাম বা অফার দিয়ে পোস্টের ছবি ও ক্যাপশন বানান, তারপর সোশ্যাল মিডিয়ায় দিন">সোশ্যাল পোস্ট</PageTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {list.map((x) => (
          <button key={x.id} type="button" onClick={() => setId(x.id)} aria-pressed={x.id === id} className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors", x.id === id ? "border-foreground/25 bg-card ring-1 ring-foreground/15" : "bg-card/60 text-muted-foreground hover:bg-card hover:text-foreground")}>
            <span className="size-3 rounded-full" style={{ background: `linear-gradient(135deg, ${THEMES[x.theme].bg[0]}, ${THEMES[x.theme].bg[1]})` }} />{x.name}
          </button>
        ))}
        <Button variant="outline" size="sm" className="rounded-full" onClick={create}><Plus size={14} />নতুন টেমপ্লেট</Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Card className="gap-4 py-5">
            <CardHeader className="px-5"><CardTitle>টেমপ্লেট</CardTitle><CardDescription>লেখা ও রং বদলে "টেমপ্লেট সেভ করুন" চাপলে পরেরবারও এভাবেই পাবেন</CardDescription></CardHeader>
            <CardContent className="grid gap-3 px-5 sm:grid-cols-2">
              <Field label="টেমপ্লেটের নাম"><Input value={t.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="ধরন">
                <div className="flex gap-1 rounded-xl bg-muted p-1">{(Object.keys(KIND_LABEL) as PostKind[]).map((k) => <button key={k} type="button" onClick={() => set("kind", k)} className={cn("flex-1 rounded-lg px-2 py-1.5 text-xs font-bold", t.kind === k ? "bg-card shadow-sm" : "text-muted-foreground")}>{KIND_LABEL[k]}</button>)}</div>
              </Field>
              <Field label="শিরোনাম"><Input value={t.headline} onChange={(e) => set("headline", e.target.value)} /></Field>
              <Field label="উপশিরোনাম"><Input value={t.subline} onChange={(e) => set("subline", e.target.value)} /></Field>
              <Field label="নিচের বাটনের লেখা"><Input value={t.footer} onChange={(e) => set("footer", e.target.value)} /></Field>
              <Field label="হ্যাশট্যাগ"><Input value={t.hashtags} onChange={(e) => set("hashtags", e.target.value)} /></Field>
              <div className="sm:col-span-2"><span className="mb-1.5 block text-xs font-bold text-muted-foreground">রং</span>
                <div className="flex flex-wrap gap-2">{(Object.keys(THEMES) as PostTheme[]).map((k) => <button key={k} type="button" onClick={() => set("theme", k)} aria-pressed={t.theme === k} aria-label={THEMES[k].label} className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold", t.theme === k ? "border-foreground/30 bg-muted ring-1 ring-foreground/15" : "hover:bg-accent")}><span className="grid size-5 place-items-center rounded-full" style={{ background: `linear-gradient(135deg, ${THEMES[k].bg[0]}, ${THEMES[k].bg[1]})` }}>{t.theme === k && <Check size={12} className="text-white" />}</span>{THEMES[k].label}</button>)}</div>
              </div>
            </CardContent>
          </Card>

          {t.kind === "prices" && (
            <Card className="gap-3 py-5">
              <CardHeader className="px-5"><CardTitle>কোন কোন পণ্য থাকবে</CardTitle><CardDescription>{t.productIds.length ? `${t.productIds.length}টি বাছা হয়েছে (ছবিতে সর্বোচ্চ ${SIZES[size].h > 1080 ? 8 : 6}টি)` : "কিছু না বাছলে আজ যেগুলোর দাম বদলেছে সেগুলো আগে আসবে"}</CardDescription></CardHeader>
              <CardContent className="px-5">
                <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">{active.map((p) => { const on = t.productIds.includes(p.id); return <button key={p.id} type="button" onClick={() => toggleProduct(p.id)} aria-pressed={on} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold", on ? "border-foreground/30 bg-muted ring-1 ring-foreground/15" : "bg-card hover:bg-accent")}>{on && <Check size={12} />}{p.emoji} {p.bn} <span className="text-muted-foreground">{taka(p.price)}</span></button>; })}</div>
                {t.productIds.length > 0 && <button type="button" onClick={() => set("productIds", [])} className="mt-3 text-xs font-bold text-muted-foreground underline underline-offset-2">বাছাই মুছুন (অটো)</button>}
              </CardContent>
            </Card>
          )}
          {t.kind === "offer" && (
            <Card className="gap-3 py-5">
              <CardHeader className="px-5"><CardTitle>কোন কুপন</CardTitle><CardDescription>চালু কুপনগুলো থেকে বাছুন</CardDescription></CardHeader>
              <CardContent className="flex flex-col gap-3 px-5">
                <div className="flex flex-wrap gap-2">{coupons.map((c) => <button key={c.code} type="button" onClick={() => set("couponCode", c.code)} aria-pressed={coupon?.code === c.code} className={cn("rounded-full border px-3 py-1.5 text-xs font-bold", coupon?.code === c.code ? "border-foreground/30 bg-muted ring-1 ring-foreground/15" : "bg-card hover:bg-accent")}>{c.code}</button>)}{!coupons.length && <p className="text-sm text-muted-foreground">কোনো চালু কুপন নেই। সেটিংস থেকে কুপন যোগ করুন।</p>}</div>
                <Field label="নিচে অতিরিক্ত লেখা (ঐচ্ছিক)"><Textarea rows={2} value={t.body} onChange={(e) => set("body", e.target.value)} /></Field>
              </CardContent>
            </Card>
          )}
          {t.kind === "message" && (
            <Card className="gap-3 py-5"><CardHeader className="px-5"><CardTitle>বার্তা</CardTitle></CardHeader><CardContent className="px-5"><Textarea rows={5} value={t.body} onChange={(e) => set("body", e.target.value)} placeholder="যা জানাতে চান লিখুন" /></CardContent></Card>
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={!dirty}><Save size={16} />টেমপ্লেট সেভ করুন</Button>
            <Button variant="outline" onClick={dup}>কপি করুন</Button>
            <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={del}><Trash2 size={16} />মুছুন</Button>
            {dirty && <span className="self-center text-xs font-semibold text-amber-600">সেভ না করা পরিবর্তন আছে</span>}
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-20">
          <Card className="gap-3 py-5">
            <CardHeader className="px-5"><CardTitle className="flex items-center gap-2"><ImageIcon size={18} />প্রিভিউ</CardTitle>
              <div className="flex gap-1 rounded-xl bg-muted p-1">{(Object.keys(SIZES) as PostSize[]).map((k) => <button key={k} type="button" onClick={() => setSize(k)} className={cn("flex-1 rounded-lg px-2 py-1.5 text-xs font-bold", size === k ? "bg-card shadow-sm" : "text-muted-foreground")}>{SIZES[k].label}</button>)}</div>
            </CardHeader>
            <CardContent className="px-5"><canvas ref={canvas} className="w-full rounded-2xl border bg-muted" style={{ aspectRatio: `${SIZES[size].w} / ${SIZES[size].h}` }} /></CardContent>
          </Card>
          <Card className="gap-3 py-5">
            <CardHeader className="px-5"><CardTitle>ক্যাপশন</CardTitle><CardDescription>ছবির সাথে পোস্টে বসাবেন। চাইলে বদলে নিন।</CardDescription></CardHeader>
            <CardContent className="flex flex-col gap-3 px-5">
              <Textarea rows={8} value={caption} onChange={(e) => { setCaption(e.target.value); setCapEdited(true); }} />
              {capEdited && <button type="button" onClick={() => { setCaption(buildCaption(data)); setCapEdited(false); }} className="w-fit text-xs font-bold text-muted-foreground underline underline-offset-2">অটো ক্যাপশনে ফিরুন</button>}
              <div className="grid grid-cols-2 gap-2">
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
