import { useState } from "react";
import { Pencil, Plus, Star, Ticket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field, Pick } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { updateSettings } from "@/lib/actions";
import { couponText } from "@/lib/postCanvas";
import type { Coupon } from "@/lib/settings";
import { useDb } from "@/lib/store";
import { todayISO } from "@/lib/time";
import { cn, normalizeDigits, taka } from "@/lib/utils";

const KIND = [{ value: "percent", label: "শতাংশ (%) ছাড়" }, { value: "amount", label: "টাকা (৳) ছাড়" }, { value: "free_delivery", label: "ডেলিভারি ফ্রি" }];
const num = (v: string) => Number(normalizeDigits(v)) || 0;
const status = (c: Coupon) => (c.expiresAt && c.expiresAt < todayISO() ? { t: "মেয়াদ শেষ", cls: "bg-error-soft text-destructive" } : c.maxUses && (c.used ?? 0) >= c.maxUses ? { t: "সীমা শেষ", cls: "bg-error-soft text-destructive" } : c.active ? { t: "চালু", cls: "bg-soft-green text-success" } : { t: "বন্ধ", cls: "bg-muted text-muted-foreground" });

export default function Coupons() {
  const db = useDb();
  const list = db.settings.coupons;
  const [edit, setEdit] = useState<{ i: number; c: Coupon } | null>(null);
  const save = () => {
    if (!edit) return; const c = { ...edit.c, code: edit.c.code.trim().toUpperCase().replace(/\s/g, "") };
    if (!c.code) return toast.error("কুপন কোড লিখুন");
    if (list.some((x, i) => i !== edit.i && x.code === c.code)) return toast.error("এই কোড আগে থেকেই আছে");
    if (c.kind !== "free_delivery" && !(c.value > 0)) return toast.error("ছাড়ের পরিমাণ দিন");
    updateSettings("কুপন", (s) => { if (edit.i < 0) s.coupons.push(c); else s.coupons[edit.i] = c; });
    toast.success("কুপন সংরক্ষিত"); setEdit(null);
  };
  const patch = (i: number, p: Partial<Coupon>) => updateSettings("কুপন", (s) => { Object.assign(s.coupons[i], p); });
  const f = edit?.c;
  const set = (p: Partial<Coupon>) => setEdit((e) => e && { ...e, c: { ...e.c, ...p } });
  return (
    <Guard perm="settings">
      <PageTitle sub="চেকআউটে গ্রাহক যে কুপন দেখবেন ও ব্যবহার করবেন" actions={<Button onClick={() => setEdit({ i: -1, c: { code: "", kind: "percent", value: 10, minOrder: 0, active: true, used: 0 } })}><Plus size={16} />নতুন কুপন</Button>}>কুপন</PageTitle>
      <div className="admin-table overflow-x-auto border bg-card"><Table>
        <TableHeader><TableRow><TableHead>কোড</TableHead><TableHead>ছাড়</TableHead><TableHead>ন্যূনতম অর্ডার</TableHead><TableHead>মেয়াদ</TableHead><TableHead>ব্যবহার</TableHead><TableHead>অবস্থা</TableHead><TableHead>চালু</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>
          {list.map((c, i) => { const st = status(c); return (
            <TableRow key={c.code + i}>
              <TableCell data-label="কোড" className="font-black tracking-wide"><span className="inline-flex items-center gap-1.5">{c.featured && <Star size={14} className="fill-amber-400 text-amber-500" />}{c.code}</span></TableCell>
              <TableCell data-label="ছাড়">{couponText(c)}</TableCell>
              <TableCell data-label="ন্যূনতম অর্ডার">{c.minOrder ? taka(c.minOrder) : "—"}</TableCell>
              <TableCell data-label="মেয়াদ">{c.expiresAt ?? "—"}</TableCell>
              <TableCell data-label="ব্যবহার">{c.used ?? 0}{c.maxUses ? ` / ${c.maxUses}` : " / ∞"}</TableCell>
              <TableCell data-label="অবস্থা"><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", st.cls)}>{st.t}</span></TableCell>
              <TableCell data-label="চালু"><Switch checked={c.active && st.t !== "মেয়াদ শেষ"} disabled={st.t === "মেয়াদ শেষ"} title={st.t === "মেয়াদ শেষ" ? "মেয়াদ বাড়াতে সম্পাদনা করুন" : undefined} onCheckedChange={(v) => patch(i, { active: v })} aria-label="চালু" /></TableCell>
              <TableCell className="whitespace-nowrap"><Button size="sm" variant="ghost" onClick={() => setEdit({ i, c })} aria-label="সম্পাদনা"><Pencil size={15} /></Button><Button size="sm" variant="ghost" onClick={() => { updateSettings("কুপন মুছে ফেলা", (s) => { s.coupons.splice(i, 1); }); toast.success("মুছে ফেলা হয়েছে"); }} aria-label="মুছুন"><Trash2 size={15} /></Button></TableCell>
            </TableRow>); })}
          {!list.length && <TableRow><TableCell colSpan={8} className="py-12 text-center text-muted-foreground"><Ticket className="mx-auto mb-2" />কোনো কুপন নেই</TableCell></TableRow>}
        </TableBody>
      </Table></div>

      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{edit && edit.i < 0 ? "নতুন কুপন" : "কুপন সম্পাদনা"}</DialogTitle></DialogHeader>
          {f && <div className="flex flex-col gap-3">
            <Field label="কুপন কোড"><Input className="font-black uppercase" value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/\s/g, "") })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ছাড়ের ধরন"><Pick value={f.kind} onChange={(v) => set({ kind: v as Coupon["kind"] })} options={KIND} /></Field>
              {f.kind !== "free_delivery" && <Field label={f.kind === "percent" ? "শতাংশ (%)" : "টাকা (৳)"}><Input inputMode="decimal" value={f.value || ""} onChange={(e) => set({ value: num(e.target.value) })} /></Field>}
            </div>
            <Field label="ন্যূনতম অর্ডার (৳)" hint="০ বা ফাঁকা = কোনো সীমা নেই"><Input inputMode="numeric" placeholder="ঐচ্ছিক" value={f.minOrder || ""} onChange={(e) => set({ minOrder: num(e.target.value) })} /></Field>
            <Field label="মেয়াদ শেষের তারিখ" hint="এই দিন পর্যন্ত চলবে। ফাঁকা = মেয়াদ নেই"><Input type="date" value={f.expiresAt ?? ""} onChange={(e) => set({ expiresAt: e.target.value || undefined })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="সর্বোচ্চ ব্যবহার" hint="০ = সীমাহীন"><Input inputMode="numeric" value={f.maxUses || ""} placeholder="সীমাহীন" onChange={(e) => set({ maxUses: num(e.target.value) || undefined })} /></Field>
              <Field label="এখন পর্যন্ত ব্যবহার"><Input inputMode="numeric" value={f.used ?? 0} onChange={(e) => set({ used: num(e.target.value) })} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={f.active} onCheckedChange={(v) => set({ active: v })} />চালু</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={!!f.featured} onCheckedChange={(v) => set({ featured: v })} />Featured (চেকআউটে সবার আগে দেখাবে)</label>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEdit(null)}>বাতিল</Button><Button onClick={save}>সংরক্ষণ</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Guard>
  );
}
