import { ProductThumb } from "@/components/ProductThumb";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Guard, PageTitle } from "./AdminLayout";
import { setStock } from "@/lib/actions";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import { fmtNum, normalizeDigits } from "@/lib/utils";

export default function Stock() {
  const db = useDb();
  const [v, setV] = useState<Record<string, string>>({});
  const num = (id: string) => Number(normalizeDigits(v[id] ?? ""));
  return (
    <Guard perm="stock">
      <PageTitle>স্টক (স্টক মোড)</PageTitle>
      <p className="mb-3 text-sm text-muted-foreground">সকালে গণনা করে পরিমাণ সেট করুন। অর্ডার জমা হলে স্টক কমে, শেষ হলে "শেষ" দেখায়। শেষ সকালে অবিক্রিত/নষ্ট সবজি লিখে রাখুন।</p>
      <div className="admin-table stock-table overflow-x-auto border bg-card"><Table>
        <TableHeader><TableRow><TableHead>সবজি</TableHead><TableHead className="text-right">বর্তমান স্টক</TableHead><TableHead className="w-32">পরিমাণ</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{db.products.map((p) => <TableRow key={p.id}><TableCell data-label="সবজি" className="font-semibold"><ProductThumb id={p.id} className="mr-2" />{p.bn} <span className="text-xs text-muted-foreground">({p.unit})</span></TableCell><TableCell data-label="বর্তমান স্টক" className="text-right font-bold">{fmtNum(p.stock ?? 0)}</TableCell><TableCell data-label="পরিমাণ"><Input aria-label={`${p.bn} পরিমাণ`} className="h-9" inputMode="decimal" placeholder="পরিমাণ লিখুন" value={v[p.id] ?? ""} onChange={(e) => setV({ ...v, [p.id]: e.target.value })} /></TableCell><TableCell className="flex gap-1.5"><Button size="sm" variant={v[p.id] ? "default" : "outline"} disabled={!(num(p.id) >= 0) || !v[p.id]} onClick={() => { setStock(p.id, num(p.id), "count"); setV({ ...v, [p.id]: "" }); toast.success("স্টক সেট"); }}>স্টক সেট</Button><Button size="sm" variant="outline" disabled={!(num(p.id) > 0)} onClick={() => { setStock(p.id, num(p.id), "waste"); setV({ ...v, [p.id]: "" }); toast("নষ্ট/অবিক্রিত লেখা হয়েছে"); }}>নষ্ট</Button></TableCell></TableRow>)}</TableBody>
      </Table></div>
      {db.stockLogs.length > 0 && <ul className="mt-4 rounded-xl border bg-card p-4 text-sm">{db.stockLogs.slice(0, 30).map((l) => <li key={l.id}>{fmtTime(l.at)} · {db.products.find((p) => p.id === l.productId)?.bn} · {l.kind === "count" ? "গণনা" : "নষ্ট"} {fmtNum(l.qty)} · {l.by}</li>)}</ul>}
    </Guard>
  );
}
