import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Guard, PageTitle } from "./AdminLayout";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import { toBn } from "@/lib/utils";

export default function Leads() {
  const db = useDb();
  const [area, setArea] = useState("");
  const leads = db.leads.filter((l) => l.kind === "area");
  const counts = useMemo(() => { const m = new Map<string, number>(); leads.forEach((l) => m.set(l.areaName, (m.get(l.areaName) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [leads]);
  const list = leads.filter((l) => !area || l.areaName === area);
  const restock = db.leads.filter((l) => l.kind === "restock");
  const msg = `আড়ৎ এখন ${area || "আপনার এলাকায়"} ডেলিভারি শুরু করেছে! আজ রাতে অর্ডার করুন, কাল সকালে টাটকা সবজি পান।`;
  return (
    <Guard perm="leads">
      <PageTitle>লিড ও ওয়েটলিস্ট</PageTitle>
      <p className="mb-3 text-sm text-muted-foreground">এলাকার বাইরের ইউজার — কোথায় আগে সম্প্রসারণ করা উচিত তা বোঝার তথ্য। শুধু সম্মতি দেওয়া নম্বরেই বার্তা যাবে।</p>
      <div className="mb-4 flex flex-wrap gap-2"><Button size="sm" variant={area ? "outline" : "default"} onClick={() => setArea("")}>সব ({toBn(leads.length)})</Button>{counts.map(([a, n]) => <Button key={a} size="sm" variant={area === a ? "default" : "outline"} onClick={() => setArea(a)}>{a} ({toBn(n)})</Button>)}</div>
      {area && <Card className="mb-4 flex flex-col gap-2 p-4"><p className="text-sm font-bold">প্রস্তাবিত বার্তা (ডেলিভারি শুরু হলে)</p><p className="rounded-lg bg-secondary p-3 text-sm">{msg}</p><Button size="sm" variant="outline" className="w-fit" onClick={() => { navigator.clipboard?.writeText(msg); toast.success("কপি হয়েছে"); }}>কপি করুন</Button></Card>}
      <div className="admin-table overflow-x-auto border bg-card"><Table>
        <TableHeader><TableRow><TableHead>এলাকা</TableHead><TableHead>যোগাযোগ</TableHead><TableHead>সময়</TableHead><TableHead>সম্মতি</TableHead></TableRow></TableHeader>
        <TableBody>{list.map((l) => <TableRow key={l.id}><TableCell data-label="এলাকা" className="font-semibold">{l.areaName}</TableCell><TableCell data-label="যোগাযোগ">{toBn(l.contact)}</TableCell><TableCell data-label="সময়">{fmtTime(l.at)}</TableCell><TableCell data-label="সম্মতি">{l.consent ? "✓" : "—"}</TableCell></TableRow>)}{!list.length && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">কোনো লিড নেই</TableCell></TableRow>}</TableBody>
      </Table></div>
      {restock.length > 0 && <><h2 className="mb-2 mt-8 text-xl font-bold">"জানান" অনুরোধ (স্টক)</h2><ul className="rounded-xl border bg-card p-4 text-sm">{restock.map((l) => <li key={l.id}>{l.note} — {toBn(l.contact)}</li>)}</ul></>}
    </Guard>
  );
}
