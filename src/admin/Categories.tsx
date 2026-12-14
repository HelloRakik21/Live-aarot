import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { updateSettings } from "@/lib/actions";
import { useCategories } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import type { Category } from "@/lib/types";
import { normalizeDigits } from "@/lib/utils";

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function Categories() {
  const db = useDb();
  const cats = useCategories(true);
  const [edit, setEdit] = useState<{ isNew: boolean; c: Category } | null>(null);
  const write = (fn: (l: Category[]) => Category[]) => updateSettings("ক্যাটাগরি", (s) => { s.categories = fn((s.categories ?? cats).map((c) => ({ ...c }))); });
  const count = (id: string) => db.products.filter((p) => p.category === id).length;
  const save = () => {
    if (!edit) return; const c = { ...edit.c, id: edit.isNew ? slug(edit.c.en || edit.c.bn) || "cat-" + Date.now() : edit.c.id };
    if (!c.bn.trim()) return toast.error("বাংলা নাম লিখুন");
    if (edit.isNew && cats.some((x) => x.id === c.id)) return toast.error("এই স্লাগ আগে থেকেই আছে");
    write((l) => (edit.isNew ? [...l, c] : l.map((x) => (x.id === c.id ? c : x)))); toast.success("ক্যাটাগরি সংরক্ষিত"); setEdit(null);
  };
  const del = (c: Category) => { if (count(c.id)) return toast.error(`${count(c.id)}টি পণ্য এই ক্যাটাগরিতে আছে। আগে পণ্যগুলো সরান`); write((l) => l.filter((x) => x.id !== c.id)); toast.success("মুছে ফেলা হয়েছে"); };
  return (
    <Guard perm="products">
      <PageTitle sub="সবজি, পাতা সবজি এবং ভবিষ্যৎ গ্রোসারি গ্রুপ সাজান" actions={<Button onClick={() => setEdit({ isNew: true, c: { id: "", bn: "", en: "", order: cats.length + 1, active: true } })}><Plus size={16} />নতুন ক্যাটাগরি</Button>}>ক্যাটাগরি</PageTitle>
      <div className="admin-table overflow-x-auto border bg-card"><Table>
        <TableHeader><TableRow><TableHead>নাম</TableHead><TableHead>স্লাগ</TableHead><TableHead>সাজানো</TableHead><TableHead>পণ্য</TableHead><TableHead>অবস্থা</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{cats.map((c) => (
          <TableRow key={c.id}>
            <TableCell data-label="নাম" className="font-bold">{c.bn}</TableCell>
            <TableCell data-label="স্লাগ" className="text-muted-foreground">{c.en || c.id}</TableCell>
            <TableCell data-label="সাজানো">{c.order}</TableCell>
            <TableCell data-label="পণ্য">{count(c.id)}</TableCell>
            <TableCell data-label="অবস্থা"><Switch checked={c.active} onCheckedChange={(v) => write((l) => l.map((x) => (x.id === c.id ? { ...x, active: v } : x)))} aria-label={c.active ? "চালু" : "বন্ধ"} /></TableCell>
            <TableCell className="whitespace-nowrap"><Button size="sm" variant="ghost" onClick={() => setEdit({ isNew: false, c })} aria-label="সম্পাদনা"><Pencil size={15} /></Button><Button size="sm" variant="ghost" onClick={() => del(c)} aria-label="মুছুন"><Trash2 size={15} /></Button></TableCell>
          </TableRow>))}</TableBody>
      </Table></div>
      <p className="mt-3 text-xs text-muted-foreground">বন্ধ ক্যাটাগরি দোকানের মেনুতে দেখাবে না। পণ্যের ক্যাটাগরি বদলাতে "পণ্য" পেজ ব্যবহার করুন।</p>
      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.isNew ? "নতুন ক্যাটাগরি" : "ক্যাটাগরি সম্পাদনা"}</DialogTitle></DialogHeader>
          {edit && <div className="flex flex-col gap-3">
            <Field label="বাংলা নাম"><Input value={edit.c.bn} onChange={(e) => setEdit({ ...edit, c: { ...edit.c, bn: e.target.value } })} /></Field>
            <Field label="ইংরেজি নাম / স্লাগ" hint={edit.isNew ? "ইংরেজিতে লিখুন, পরে বদলানো যাবে না" : undefined}><Input value={edit.c.en} disabled={!edit.isNew} onChange={(e) => setEdit({ ...edit, c: { ...edit.c, en: e.target.value } })} /></Field>
            <Field label="সাজানোর ক্রম"><Input inputMode="numeric" value={edit.c.order} onChange={(e) => setEdit({ ...edit, c: { ...edit.c, order: Number(normalizeDigits(e.target.value)) || 0 } })} /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={edit.c.active} onCheckedChange={(v) => setEdit({ ...edit, c: { ...edit.c, active: v } })} />চালু</label>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEdit(null)}>বাতিল</Button><Button onClick={save}>সংরক্ষণ</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </Guard>
  );
}
