import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pick } from "@/components/Pick";
import { PayBadge, StatusBadge } from "@/components/StatusBadge";
import { Guard, PageTitle } from "./AdminLayout";
import { OrderSheet } from "./OrderSheet";
import { STATUS_LABEL, effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtShort } from "@/lib/time";
import { normalizeDigits, taka, toBn } from "@/lib/utils";

const ALL = "all";
export default function Orders() {
  const db = useDb();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ date: "", area: ALL, status: ALL, pay: ALL, q: sp.get("q") ?? "" });
  const [sel, setSel] = useState<string | null>(sp.get("open"));
  useEffect(() => { if (sp.get("open")) setSel(sp.get("open")); if (sp.has("q")) setF((x) => ({ ...x, q: sp.get("q") ?? "" })); }, [sp]);
  const q = normalizeDigits(f.q.trim());
  const list = db.orders.filter((o) => (!f.date || o.deliveryDate === f.date) && (f.area === ALL || o.addr.areaId === f.area) && (f.status === ALL || effStatus(o, db.settings) === f.status) && (f.pay === ALL || o.payStatus === f.pay) && (!q || o.addr.phone.includes(q) || o.userPhone.includes(q) || o.id.includes(q) || o.userName.includes(q)));
  return (
    <Guard perm="orders">
      <PageTitle>অর্ডার ম্যানেজমেন্ট</PageTitle>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-1"><Search className="absolute left-3 top-3 text-muted-foreground" size={16} /><Input className="h-10 bg-card pl-9" placeholder="ফোন / অর্ডার নম্বর" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <Input type="date" className="h-10 bg-card" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <Pick className="h-10 w-full bg-card" value={f.area} onChange={(v) => setF({ ...f, area: v })} options={[{ value: ALL, label: "সব এলাকা" }, ...db.areas.map((a) => ({ value: a.id, label: a.bn }))]} />
        <Pick className="h-10 w-full bg-card" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={[{ value: ALL, label: "সব স্ট্যাটাস" }, ...Object.entries(STATUS_LABEL).map(([k, l]) => ({ value: k, label: l }))]} />
        <Pick className="h-10 w-full bg-card" value={f.pay} onChange={(v) => setF({ ...f, pay: v })} options={[{ value: ALL, label: "সব পেমেন্ট" }, { value: "pending", label: "অপেক্ষামাণ" }, { value: "paid_cash", label: "পরিশোধিত (ক্যাশ)" }, { value: "paid_bkash", label: "পরিশোধিত (bKash)" }, { value: "paid_nagad", label: "পরিশোধিত (নগদ)" }, { value: "failed", label: "ব্যর্থ" }, { value: "refunded", label: "রিফান্ড" }]} />
      </div>
      <p className="mb-2 text-sm text-muted-foreground">{toBn(list.length)}টি অর্ডার</p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>অর্ডার</TableHead><TableHead>গ্রাহক</TableHead><TableHead>এলাকা</TableHead><TableHead>ডেলিভারি</TableHead><TableHead>স্ট্যাটাস</TableHead><TableHead>পেমেন্ট</TableHead><TableHead className="text-right">মোট</TableHead></TableRow></TableHeader>
          <TableBody>
            {list.slice(0, 200).map((o) => (
              <TableRow key={o.id} className="cursor-pointer" onClick={() => setSel(o.id)}>
                <TableCell className="font-bold">#{toBn(o.id.replace("AR-", ""))}</TableCell>
                <TableCell>{o.userName}<span className="block text-xs text-muted-foreground">{toBn(o.userPhone)}</span></TableCell>
                <TableCell>{o.addr.areaName}</TableCell>
                <TableCell>{fmtShort(o.deliveryDate)}<span className="block text-xs text-muted-foreground">{o.slotLabel}</span></TableCell>
                <TableCell><StatusBadge order={o} />{o.confirmCall === "pending" && <span className="ml-1 text-xs text-destructive">📞</span>}</TableCell>
                <TableCell><PayBadge status={o.payStatus} /></TableCell>
                <TableCell className="text-right font-semibold">{taka(o.finalTotal ?? o.totalEst)}</TableCell>
              </TableRow>
            ))}
            {list.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">কোনো অর্ডার নেই</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
