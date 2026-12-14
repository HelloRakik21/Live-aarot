import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pick } from "@/components/Pick";
import { PayBadge, StatusBadge } from "@/components/StatusBadge";
import { Guard, PageTitle } from "./AdminLayout";
import { OrderSheet } from "./OrderSheet";
import { effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtShort } from "@/lib/time";
import { normalizeDigits, taka, toBn } from "@/lib/utils";

const ALL = "all";
const PER = 25;
const FINAL = ["delivered", "cancelled", "failed", "refunded", "partial"];
const GROUPS = [{ k: ALL, l: "সব" }, { k: "active", l: "চলমান" }, { k: "done", l: "সম্পন্ন" }, { k: "issue", l: "বাতিল/সমস্যা" }] as const;
const grp = (s: string) => (s === "delivered" ? "done" : FINAL.includes(s) ? "issue" : "active");
export default function Orders() {
  const db = useDb();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ date: "", area: ALL, status: ALL, pay: ALL, q: sp.get("q") ?? "" });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filters = Number(!!f.date) + Number(f.area !== ALL) + Number(f.pay !== ALL);
  const [sel, setSel] = useState<string | null>(sp.get("open"));
  useEffect(() => {
    setSel(sp.get("open"));
    if (sp.has("q")) setF({ date: "", area: ALL, status: ALL, pay: ALL, q: sp.get("q") ?? "" });
  }, [sp]);
  const q = normalizeDigits(f.q.trim());
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [f]);
  const base = db.orders.filter((o) => (!f.date || o.deliveryDate === f.date) && (f.area === ALL || o.addr.areaId === f.area) && (f.pay === ALL || o.payStatus === f.pay) && (!q || o.addr.phone.includes(q) || o.userPhone.includes(q) || o.id.toLowerCase().includes(q.toLowerCase()) || o.userName.toLowerCase().includes(q.toLowerCase())));
  const cnt = (k: string) => base.filter((o) => k === ALL || grp(effStatus(o, db.settings)) === k).length;
  const idn = (id: string) => Number(id.replace(/\D/g, ""));
  const list = base.filter((o) => f.status === ALL || grp(effStatus(o, db.settings)) === f.status).sort((a, b) => { const fa = grp(effStatus(a, db.settings)) === "active", fb = grp(effStatus(b, db.settings)) === "active"; return fa !== fb ? (fa ? -1 : 1) : fa ? a.deliveryDate.localeCompare(b.deliveryDate) || idn(a.id) - idn(b.id) : b.deliveryDate.localeCompare(a.deliveryDate) || idn(b.id) - idn(a.id); });
  const pages = Math.max(1, Math.ceil(list.length / PER));
  return (
    <Guard perm="orders">
      <PageTitle>অর্ডার ম্যানেজমেন্ট</PageTitle>
      <div className="mb-3 grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative min-w-0"><Search className="absolute left-3 top-3 text-muted-foreground" size={16} /><Input className="h-10 bg-card pl-9" type="search" aria-label="অর্ডার খুঁজুন" placeholder="নাম, ফোন বা অর্ডার নম্বর" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <Button variant="outline" className="h-10 px-3 sm:hidden" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal size={16} />ফিল্টার{filters > 0 && ` (${toBn(filters)})`}
        </Button>
        <div className={filtersOpen ? "col-span-full grid gap-2 sm:contents" : "hidden sm:contents"}>
        <Input aria-label="ডেলিভারির তারিখ" type="date" className="h-10 bg-card" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <Pick className="h-10 w-full bg-card" value={f.area} onChange={(v) => setF({ ...f, area: v })} options={[{ value: ALL, label: "সব এলাকা" }, ...db.areas.map((a) => ({ value: a.id, label: a.bn }))]} />
        <Pick className="h-10 w-full bg-card" value={f.pay} onChange={(v) => setF({ ...f, pay: v })} options={[{ value: ALL, label: "সব পেমেন্ট" }, { value: "pending", label: "অপেক্ষামাণ" }, { value: "paid_cash", label: "পরিশোধিত (ক্যাশ)" }, { value: "paid_bkash", label: "পরিশোধিত (bKash)" }, { value: "paid_nagad", label: "পরিশোধিত (নগদ)" }, { value: "failed", label: "ব্যর্থ" }, { value: "refunded", label: "রিফান্ড" }]} />
        </div>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="স্ট্যাটাস">
        <div className="order-groups flex flex-wrap gap-1.5">
        {GROUPS.map((g) => <button key={g.k} aria-pressed={f.status === g.k} onClick={() => setF({ ...f, status: g.k })} className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${f.status === g.k ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground"}`}>{g.l} <span className="opacity-70">{toBn(cnt(g.k))}</span></button>)}
        </div>
        {(filters > 0 || q || f.status !== ALL) && <button className="px-2 py-2 text-sm font-semibold text-primary underline" onClick={() => setF({ date: "", area: ALL, status: ALL, pay: ALL, q: "" })}>সব ফিল্টার মুছুন</button>}
        <span className="ml-auto hidden text-sm text-muted-foreground sm:inline">{toBn(list.length)}টি অর্ডার · চলমান আগে</span>
      </div>
      <div className="admin-table order-table overflow-x-auto border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>অর্ডার</TableHead><TableHead>গ্রাহক</TableHead><TableHead>এলাকা</TableHead><TableHead>ডেলিভারি</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead>পেমেন্ট</TableHead><TableHead className="text-right">মোট</TableHead><TableHead className="w-8" /></TableRow></TableHeader>
          <TableBody>
            {list.slice(page * PER, (page + 1) * PER).map((o) => (
              <TableRow key={o.id} className={`group cursor-pointer hover:bg-accent/60 ${o.status === "placed" ? "bg-primary/5 shadow-[inset_3px_0_0_0_var(--color-primary)]" : ""}`} onClick={() => setSel(o.id)}>
                <TableCell className="font-bold"><button className="flex items-center gap-2" aria-label={`অর্ডার ${toBn(o.id)} খুলুন`}>#{toBn(o.id.replace("AR-", ""))}{o.status === "placed" && <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-white">নতুন</span>}</button></TableCell>
                <TableCell>{o.userName}<span className="block text-xs text-muted-foreground">{toBn(o.userPhone)}</span></TableCell>
                <TableCell data-label="এলাকা">{o.addr.areaName}</TableCell>
                <TableCell data-label="ডেলিভারি">{fmtShort(o.deliveryDate)}<span className="block text-xs text-muted-foreground">{o.slotLabel}</span></TableCell>
                <TableCell><StatusBadge order={o} quiet />{o.confirmCall === "pending" && <span className="ml-1 text-xs text-destructive">📞</span>}</TableCell>
                <TableCell><PayBadge status={o.payStatus} quiet /></TableCell>
                <TableCell className="text-right font-semibold">{taka(o.finalTotal ?? o.totalEst)}</TableCell>
                <TableCell className="w-8 pr-3 text-muted-foreground"><ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" /></TableCell>
              </TableRow>
            ))}
            {list.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">কোনো অর্ডার নেই</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      {pages > 1 && <div className="mt-3 flex items-center justify-end gap-2 text-sm"><Button size="icon" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="আগের পেজ"><ChevronLeft size={16} /></Button><span className="min-w-14 text-center font-semibold">{toBn(page + 1)} / {toBn(pages)}</span><Button size="icon" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="পরের পেজ"><ChevronRight size={16} /></Button></div>}
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
