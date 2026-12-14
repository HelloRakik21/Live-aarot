import { ProductThumb } from "@/components/ProductThumb";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Guard, PageTitle } from "./AdminLayout";
import { bulkStatus, pkey, setBought, setNotFound } from "@/lib/actions";
import { useOrdering } from "@/lib/hooks";
import { isLocked } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { addDays, fmtDate, todayISO } from "@/lib/time";
import { cn, fmtNum, normalizeDigits, taka, toBn } from "@/lib/utils";

export function useDate() {
  const ord = useOrdering();
  const db = useDb();
  const today = todayISO();
  const first = db.orders.some((o) => o.deliveryDate === today && o.status !== "cancelled") ? today : ord.deliveryDate;
  const [d, setD] = useState(first);
  return [d, setD] as const;
}
export function DateNav({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  return <div className="flex items-center gap-1"><Button size="icon" variant="outline" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={16} /></Button><span className="min-w-40 text-center font-semibold">{fmtDate(date)}</span><Button size="icon" variant="outline" onClick={() => setDate(addDays(date, 1))}><ChevronRight size={16} /></Button></div>;
}

export default function Procurement() {
  const db = useDb();
  const [date, setDate] = useDate();
  const [actual, setActual] = useState<Record<string, string>>({});
  const stockMode = db.settings.orderMode === "stock";
  const orders = db.orders.filter((o) => o.deliveryDate === date && !["cancelled", "failed"].includes(o.status));
  const rows = useMemo(() => {
    const m = new Map<string, { qty: number; n: number; est: number }>();
    for (const o of orders) for (const i of o.items) {
      if (i.status === "cancelled") continue;
      const r = m.get(i.productId) ?? { qty: 0, n: 0, est: 0 };
      if (i.status !== "unavailable") r.qty += i.qty;
      r.n++; r.est += i.orderPrice * i.qty; m.set(i.productId, r);
    }
    return [...m.entries()].map(([id, r]) => ({ id, p: db.products.find((x) => x.id === id)!, ...r })).filter((r) => r.p).sort((a, b) => a.p.category.localeCompare(b.p.category) || a.p.bn.localeCompare(b.p.bn));
  }, [orders, db.products]);
  const locked = isLocked({ deliveryDate: date }, db.settings);
  const done = rows.filter((r) => db.procure[pkey(date, r.id)]?.bought).length;
  return (
    <Guard perm="procurement">
      <PageTitle actions={<><DateNav date={date} setDate={setDate} /><Button variant="outline" onClick={() => window.print()}><Printer size={16} />প্রিন্ট</Button><Button onClick={() => { bulkStatus(date, ["placed", "locked"], "sourcing"); toast.success("অর্ডার 'ক্রয় চলছে' হয়েছে"); }}>ক্রয় শুরু</Button></>}>ক্রয় তালিকা</PageTitle>
      {!locked && <p className="mb-3 rounded-lg bg-warning-soft p-3 text-sm">এই তারিখের cut-off এখনো হয়নি — নতুন অর্ডার আসতে পারে, তালিকা বদলাতে পারে।</p>}
      <div className="mb-4 flex flex-col gap-2 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-bold">কেনা হয়েছে {toBn(done)} / {toBn(rows.length)}<span className="ml-2 text-sm font-normal text-muted-foreground">{done === rows.length && rows.length > 0 ? "সব কেনা শেষ" : `বাকি ${toBn(rows.length - done)}টি`}</span></p>
          <p className="text-sm text-muted-foreground">{toBn(orders.length)}টি অর্ডার · {toBn(rows.length)}টি সবজি</p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={rows.length}><div className="h-full rounded-full bg-success transition-all" style={{ width: `${rows.length ? (done / rows.length) * 100 : 0}%` }} /></div>
      </div>
      <div className="admin-table procurement-table overflow-x-auto border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead className="w-12">কেনা</TableHead><TableHead>সবজি</TableHead><TableHead className="text-right">কিনতে হবে</TableHead>{stockMode && <TableHead className="text-right">স্টক → কিনতে হবে</TableHead>}<TableHead className="text-right">অর্ডার দাম</TableHead><TableHead className="w-44">আসল দাম (৳/একক)</TableHead><TableHead className="w-28" /></TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => {
              const pr = db.procure[pkey(date, r.id)];
              const k = r.id;
              return (
                <TableRow key={r.id} className={cn(pr?.notFound ? "bg-error-soft" : pr?.bought && "bg-emerald-50/70 dark:bg-emerald-400/5")}>
                  <TableCell data-label="কেনা" className="py-2"><Checkbox className="size-5" aria-label={`${r.p.bn} কেনা হয়েছে`} checked={!!pr?.bought} onCheckedChange={(v) => setBought(date, r.id, v === true, Number(normalizeDigits(actual[k] ?? "")) || pr?.actual)} /></TableCell>
                  <TableCell data-label="সবজি" className={cn("font-semibold", pr?.bought && "text-muted-foreground")}><ProductThumb id={r.p.id} className="mr-2" /><span className={cn(pr?.bought && "line-through decoration-1")}>{r.p.bn}</span><span className="block text-xs font-normal text-muted-foreground">{r.p.unit} · {toBn(r.n)}টি অর্ডার</span></TableCell>
                  <TableCell data-label="কিনতে হবে" className="text-right"><span className="block text-lg font-bold leading-tight">{fmtNum(r.qty)}</span><span className="block text-xs text-muted-foreground">× {r.p.unit}</span></TableCell>
                  {stockMode && <TableCell data-label="স্টক → কিনতে হবে" className="text-right">{fmtNum(r.p.stock ?? 0)} → <b>{fmtNum(Math.max(0, r.qty - (r.p.stock ?? 0)))}</b></TableCell>}
                  <TableCell data-label="অর্ডার দাম" className="text-right">{taka(r.p.price)}</TableCell>
                  <TableCell data-label="আসল দাম (৳/একক)"><div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">৳</span><Input inputMode="decimal" className={cn("h-10 pl-7", actual[k] && "border-primary")} aria-label={`${r.p.bn} আসল দাম`} placeholder={pr?.actual ? String(pr.actual) : String(r.p.price)} value={actual[k] ?? ""} onChange={(e) => setActual({ ...actual, [k]: e.target.value })} onBlur={() => { const n = Number(normalizeDigits(actual[k] ?? "")); if (n > 0) setBought(date, r.id, !!pr?.bought, n); }} /></div>{pr?.actual ? <span className={cn("mt-1 block text-xs font-semibold", pr.actual > r.p.price ? "text-destructive" : pr.actual < r.p.price ? "text-success" : "text-muted-foreground")}>{pr.actual === r.p.price ? "অর্ডার দামের সমান" : `${pr.actual > r.p.price ? "▲" : "▼"} ${taka(Math.abs(pr.actual - r.p.price))} ${pr.actual > r.p.price ? "বেশি" : "কম"}`}</span> : null}</TableCell>
                  <TableCell className="text-right">{pr?.notFound ? <Button size="sm" variant="outline" onClick={() => setNotFound(date, r.id, false)}>ফেরান</Button> : <Button size="sm" variant="outline" className="text-muted-foreground hover:border-destructive/50 hover:text-destructive" onClick={() => { setNotFound(date, r.id, true); toast.warning(`${r.p.bn} — প্রভাবিত অর্ডারগুলো চিহ্নিত হয়েছে`); }}>পাওয়া যায়নি</Button>}{pr?.notFound && <Badge variant="sale" className="ml-2">পাওয়া যায়নি</Badge>}</TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">এই তারিখে কোনো অর্ডার নেই</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </Guard>
  );
}
