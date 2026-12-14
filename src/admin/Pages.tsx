import { useState } from "react";
import { ExternalLink, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { updateSettings } from "@/lib/actions";
import type { ContentPage } from "@/lib/settings";
import { useDb } from "@/lib/store";
import { uid } from "@/lib/utils";

const blank = (): ContentPage => ({ id: uid("pg"), slug: "", titleBn: "", titleEn: "", bodyBn: "", bodyEn: "", seoTitleBn: "", seoTitleEn: "", seoDescBn: "", seoDescEn: "", active: true });
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function Pages() {
  const db = useDb();
  const list = db.settings.pages ?? [];
  const [f, setF] = useState<ContentPage | null>(null);
  const set = (p: Partial<ContentPage>) => setF((x) => x && { ...x, ...p });
  const save = () => {
    if (!f) return; const slug = slugify(f.slug || f.titleEn);
    if (!f.titleBn.trim()) return toast.error("বাংলা শিরোনাম লিখুন");
    if (!slug) return toast.error("ইংরেজিতে স্লাগ লিখুন (যেমন: about-us)");
    if (list.some((p) => p.slug === slug && p.id !== f.id)) return toast.error("এই স্লাগ আগে থেকেই আছে");
    const next = { ...f, slug };
    updateSettings("কনটেন্ট পেজ", (s) => { const a = s.pages ?? []; const i = a.findIndex((p) => p.id === next.id); if (i >= 0) a[i] = next; else a.push(next); s.pages = a; });
    toast.success("পেজ সংরক্ষিত"); setF(null);
  };
  return (
    <Guard perm="settings">
      <PageTitle sub="আমাদের সম্পর্কে, শর্তাবলি, গোপনীয়তা নীতির মতো স্থির পেজ। চালু পেজ সাইটের ফুটারে দেখাবে" actions={<Button onClick={() => setF(blank())}><Plus size={16} />নতুন পেজ</Button>}>কনটেন্ট পেজ</PageTitle>
      <div className="admin-table overflow-x-auto border bg-card"><Table>
        <TableHeader><TableRow><TableHead>শিরোনাম</TableHead><TableHead>লিংক</TableHead><TableHead>SEO</TableHead><TableHead>চালু</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>
          {list.map((p) => (
            <TableRow key={p.id}>
              <TableCell data-label="শিরোনাম" className="font-bold">{p.titleBn}<span className="block text-xs font-normal text-muted-foreground">{p.titleEn}</span></TableCell>
              <TableCell data-label="লিংক"><Link to={`/p/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">/p/{p.slug}<ExternalLink size={12} /></Link></TableCell>
              <TableCell data-label="SEO" className="text-sm">{p.seoTitleBn && p.seoDescBn ? <span className="text-success">সম্পূর্ণ</span> : <span className="text-amber-600">অসম্পূর্ণ</span>}</TableCell>
              <TableCell data-label="চালু"><Switch checked={p.active} onCheckedChange={(v) => updateSettings("কনটেন্ট পেজ", (s) => { const x = s.pages!.find((y) => y.id === p.id); if (x) x.active = v; })} aria-label="চালু" /></TableCell>
              <TableCell className="whitespace-nowrap"><Button size="sm" variant="ghost" onClick={() => setF(p)} aria-label="সম্পাদনা"><Pencil size={15} /></Button><Button size="sm" variant="ghost" onClick={() => { updateSettings("কনটেন্ট পেজ মুছে ফেলা", (s) => { s.pages = (s.pages ?? []).filter((x) => x.id !== p.id); }); toast.success("মুছে ফেলা হয়েছে"); }} aria-label="মুছুন"><Trash2 size={15} /></Button></TableCell>
            </TableRow>))}
          {!list.length && <TableRow><TableCell colSpan={5} className="py-12 text-center text-muted-foreground"><FileText className="mx-auto mb-2" />এখনো কোনো পেজ নেই। "নতুন পেজ" দিয়ে শুরু করুন।</TableCell></TableRow>}
        </TableBody>
      </Table></div>

      <Dialog open={!!f} onOpenChange={(v) => !v && setF(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{f && list.some((p) => p.id === f.id) ? "কনটেন্ট পেজ সম্পাদনা" : "নতুন কনটেন্ট পেজ"}</DialogTitle></DialogHeader>
          {f && <div className="flex flex-col gap-3">
            <Field label="শিরোনাম (বাংলা)"><Input value={f.titleBn} onChange={(e) => set({ titleBn: e.target.value })} /></Field>
            <Field label="শিরোনাম (ইংরেজি)"><Input value={f.titleEn} onChange={(e) => set({ titleEn: e.target.value })} /></Field>
            <Field label="স্লাগ" hint={`পেজের ঠিকানা: /p/${slugify(f.slug || f.titleEn) || "…"}`}><Input value={f.slug} placeholder="about-us" onChange={(e) => set({ slug: e.target.value })} /></Field>
            <Field label="লেখা (বাংলা)"><Textarea rows={7} value={f.bodyBn} onChange={(e) => set({ bodyBn: e.target.value })} /></Field>
            <Field label="লেখা (ইংরেজি)"><Textarea rows={4} value={f.bodyEn} onChange={(e) => set({ bodyEn: e.target.value })} /></Field>
            <p className="mt-1 text-sm font-bold">SEO</p>
            <Field label="SEO title BN"><Input value={f.seoTitleBn} onChange={(e) => set({ seoTitleBn: e.target.value })} /></Field>
            <Field label="SEO title EN"><Input value={f.seoTitleEn} onChange={(e) => set({ seoTitleEn: e.target.value })} /></Field>
            <Field label="SEO description BN" hint="সার্চ রেজাল্টে যা দেখাবে (১৫০ অক্ষরের মধ্যে ভালো)"><Textarea rows={3} value={f.seoDescBn} onChange={(e) => set({ seoDescBn: e.target.value })} /></Field>
            <Field label="SEO description EN"><Textarea rows={3} value={f.seoDescEn} onChange={(e) => set({ seoDescEn: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={f.active} onCheckedChange={(v) => set({ active: v })} />চালু</label>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setF(null)}>বাতিল</Button><Button onClick={save}>সংরক্ষণ</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Guard>
  );
}
