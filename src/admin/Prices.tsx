import { ProductThumb } from "@/components/ProductThumb";
import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { History, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Guard, PageTitle } from "./AdminLayout";
import { setPrices } from "@/lib/actions";
import { matchProduct, useCategories } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";

import { normalizeDigits, taka, toBn } from "@/lib/utils";

export default function Prices() {
  const db = useDb();
  const cats = useCategories(true);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  useEffect(() => { setQ(sp.get("q") ?? ""); }, [sp]);
  const [hist, setHist] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const mult = db.settings.priceWarnMultiple;
  const rows = db.products.filter((p) => matchProduct(p, q));
  const num = (id: string) => { const v = draft[id]; return v === undefined || v === "" ? undefined : Number(normalizeDigits(v)); };
  const changes = db.products.map((p) => ({ p, n: num(p.id) })).filter((x) => x.n !== undefined && x.n !== x.p.price);
  const warn = (p: { price: number }, n: number) => !(n > 0) || n >= p.price * mult || n <= p.price / mult;
  const warns = changes.filter((x) => warn(x.p, x.n!));
  const save = () => { setPrices(changes.map((x) => ({ productId: x.p.id, price: x.n! }))); setDraft({}); setConfirm(false); toast.success(`${toBn(changes.length)}টি দাম আপডেট হয়েছে`); };
  return (
    <Guard perm="prices">
      <PageTitle actions={<Input className="w-48 bg-card" type="search" aria-label="সবজি খুঁজুন" placeholder="সবজি খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />}>দাম ব্যবস্থাপনা</PageTitle>
      <p className="mb-3 text-sm text-muted-foreground">একসঙ্গে একাধিক দাম বদলে সংরক্ষণ করুন। দাম {toBn(mult)} গুণ বাড়লে/কমলে বা শূন্য হলে সতর্কতা দেখাবে।</p>
      <div className="admin-table price-table overflow-x-auto border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>সবজি</TableHead><TableHead>একক</TableHead><TableHead className="text-right">আগের</TableHead><TableHead className="text-right">বর্তমান</TableHead><TableHead className="w-32">নতুন দাম</TableHead><TableHead>হালনাগাদ</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {rows.map((p) => {
              const n = num(p.id); const d = n !== undefined && n !== p.price;
              return (
                <TableRow key={p.id} className={`${!p.active ? "opacity-50" : ""} ${d ? "bg-amber-50/70 dark:bg-amber-400/5" : ""}`}>
                  <TableCell data-label="সবজি" className="font-semibold"><ProductThumb id={p.id} className="mr-2" />{p.bn}<span className="block text-xs font-normal text-muted-foreground">{cats.find((c) => c.id === p.category)?.bn}</span></TableCell>
                  <TableCell data-label="একক">{p.unit}</TableCell>
                  <TableCell data-label="আগের" className="text-right text-muted-foreground">{taka(p.prevPrice)}</TableCell>
                  <TableCell data-label="বর্তমান" className="text-right font-bold">{taka(p.price)} {p.price > p.prevPrice ? <TrendingUp className="inline text-destructive" size={14} /> : p.price < p.prevPrice ? <TrendingDown className="inline text-success" size={14} /> : null}</TableCell>
                  <TableCell data-label="নতুন দাম"><Input aria-label={`${p.bn} নতুন দাম`} inputMode="decimal" className={`h-9 ${d && warn(p, n!) ? "border-destructive ring-1 ring-destructive" : d ? "border-primary" : ""}`} value={draft[p.id] ?? ""} placeholder={String(p.price)} onChange={(e) => setDraft({ ...draft, [p.id]: e.target.value })} />{d && warn(p, n!) && <span className="text-xs text-destructive">যাচাই করুন!</span>}</TableCell>
                  <TableCell data-label="হালনাগাদ" className="text-sm text-muted-foreground">{fmtTime(p.priceAt)} · {p.priceBy}</TableCell>
                  <TableCell><Button size="sm" variant="ghost" onClick={() => setHist(p.id)} aria-label="দামের ইতিহাস" title="দামের ইতিহাস"><History size={15} /></Button></TableCell>
                </TableRow>
              );
            })}
            {!rows.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">কোনো পণ্য পাওয়া যায়নি</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      {!!changes.length && (
        <div className="admin-save no-print mt-3 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-2 shadow-lg">
          <Button variant="ghost" onClick={() => setDraft({})}>বাতিল</Button>
          <Button onClick={() => (warns.length ? setConfirm(true) : save())}>{toBn(changes.length)}টি দাম সংরক্ষণ</Button>
        </div>
      )}
      <Dialog open={!!hist} onOpenChange={(v) => !v && setHist(null)}>
        <DialogContent><DialogHeader><DialogTitle>দামের ইতিহাস — {db.products.find((p) => p.id === hist)?.bn}</DialogTitle></DialogHeader>
          <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto text-sm">{db.prices.filter((e) => e.productId === hist).slice().reverse().map((e) => <li key={e.id} className="flex justify-between"><span>{fmtTime(e.at)} · {e.by}</span><b>{taka(e.price)}</b></li>)}</ul>
        </DialogContent>
      </Dialog>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>অস্বাভাবিক দাম — নিশ্চিত?</AlertDialogTitle><AlertDialogDescription>{warns.map((x) => `${x.p.bn}: ${taka(x.p.price)} → ${taka(x.n!)}`).join(" · ")}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>আবার দেখি</AlertDialogCancel><AlertDialogAction onClick={save}>হ্যাঁ, সংরক্ষণ</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Guard>
  );
}
