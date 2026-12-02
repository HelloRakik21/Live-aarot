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
import { fmtNum, normalizeDigits, taka, toBn } from "@/lib/utils";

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
      <p className="mb-3 text-sm text-muted-foreground">{toBn(orders.length)}টি অর্ডার · {toBn(rows.length)}টি সবজি · কেনা হয়েছে {toBn(done)}/{toBn(rows.length)}</p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead className="w-12">কেনা</TableHead><TableHead>সবজি</TableHead><TableHead className="text-right">মোট পরিমাণ</TableHead>{stockMode && <TableHead className="text-right">স্টক → কিনতে হবে</TableHead>}<TableHead className="text-right">অর্ডার দাম</TableHead><TableHead className="w-36">আসল দাম (৳/একক)</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => {
              const pr = db.procure[pkey(date, r.id)];
              const k = r.id;
              return (
                <TableRow key={r.id} className={pr?.notFound ? "bg-error-soft" : pr?.bought ? "bg-secondary/60" : ""}>
                  <TableCell><Checkbox checked={!!pr?.bought} onCheckedChange={(v) => setBought(date, r.id, v === true, Number(normalizeDigits(actual[k] ?? "")) || pr?.actual)} /></TableCell>
                  <TableCell className="font-semibold">{r.p.emoji} {r.p.bn}<span className="block text-xs font-normal text-muted-foreground">{r.p.unit} · {toBn(r.n)}টি অর্ডার</span></TableCell>
                  <TableCell className="text-right text-lg font-bold">{fmtNum(r.qty)}</TableCell>
                  {stockMode && <TableCell className="text-right">{fmtNum(r.p.stock ?? 0)} → <b>{fmtNum(Math.max(0, r.qty - (r.p.stock ?? 0)))}</b></TableCell>}
                  <TableCell className="text-right">{taka(r.p.price)}</TableCell>
                  <TableCell><Input inputMode="decimal" className="h-9" placeholder={pr?.actual ? String(pr.actual) : "আসল দাম"} value={actual[k] ?? ""} onChange={(e) => setActual({ ...actual, [k]: e.target.value })} onBlur={() => { const n = Number(normalizeDigits(actual[k] ?? "")); if (n > 0) setBought(date, r.id, !!pr?.bought, n); }} /></TableCell>
                  <TableCell>{pr?.notFound ? <Button size="sm" variant="outline" onClick={() => setNotFound(date, r.id, false)}><Badge variant="sale">পাওয়া যায়নি</Badge> ফেরান</Button> : <Button size="sm" variant="outline" onClick={() => { setNotFound(date, r.id, true); toast.warning(`${r.p.bn} — প্রভাবিত অর্ডারগুলো চিহ্নিত হয়েছে`); }}>পাওয়া যায়নি</Button>}</TableCell>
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
