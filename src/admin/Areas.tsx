import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Guard, PageTitle } from "./AdminLayout";
import { upsertArea } from "@/lib/actions";
import { useDb } from "@/lib/store";
import { normalizeDigits, taka, toBn, uid } from "@/lib/utils";

export default function Areas() {
  const db = useDb();
  const [n, setN] = useState({ bn: "", en: "" });
  return (
    <Guard perm="areas">
      <PageTitle>এলাকা ব্যবস্থাপনা</PageTitle>
      <p className="mb-3 text-sm text-muted-foreground">নতুন এলাকা যোগ করলে ইউজার-সাইটে সাথে সাথে দেখা যাবে। বানান-বিভ্রান্তি এড়াতে বিকল্প বানান (কমা দিয়ে) যোগ করুন — সার্চে মিলবে।</p>
      <div className="mb-4 flex flex-wrap gap-2"><Input className="w-48 bg-card" placeholder="বাংলা নাম" value={n.bn} onChange={(e) => setN({ ...n, bn: e.target.value })} /><Input className="w-48 bg-card" placeholder="English name" value={n.en} onChange={(e) => setN({ ...n, en: e.target.value })} /><Button onClick={() => {
          const bn = n.bn.trim() || n.en.trim(), en = n.en.trim() || n.bn.trim();
          if (!bn) return toast.error("এলাকার নাম লিখুন (বাংলা বা ইংরেজি)");
          if (db.areas.some((a) => a.bn === bn || a.en.toLowerCase() === en.toLowerCase())) return toast.error("এই এলাকা আগে থেকেই আছে");
          upsertArea({ id: uid("area"), bn, en, aliases: [en.toLowerCase()], active: true, charge: 0 }); setN({ bn: "", en: "" }); toast.success(`${bn} যোগ হয়েছে`);
        }}><Plus size={16} />এলাকা যোগ</Button></div>
      <div className="overflow-x-auto rounded-xl border bg-card"><Table>
        <TableHeader><TableRow><TableHead>এলাকা</TableHead><TableHead>বিকল্প বানান</TableHead><TableHead className="w-32">ডেলিভারি চার্জ (৳)</TableHead><TableHead>অর্ডার</TableHead><TableHead>সক্রিয়</TableHead></TableRow></TableHeader>
        <TableBody>{db.areas.map((a) => (
          <TableRow key={a.id}>
            <TableCell className="font-semibold">{a.bn}<span className="block text-xs font-normal text-muted-foreground">{a.en}</span></TableCell>
            <TableCell><Input className="h-9" defaultValue={a.aliases.join(", ")} onBlur={(e) => upsertArea({ ...a, aliases: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></TableCell>
            <TableCell><Input className="h-9" inputMode="decimal" defaultValue={a.charge} onBlur={(e) => { const v = Number(normalizeDigits(e.target.value)) || 0; if (v !== a.charge) upsertArea({ ...a, charge: v }); }} /><span className="text-xs text-muted-foreground">{a.charge ? taka(a.charge) : "ডিফল্ট"}</span></TableCell>
            <TableCell>{toBn(db.orders.filter((o) => o.addr.areaId === a.id).length)}</TableCell>
            <TableCell><Switch checked={a.active} onCheckedChange={(v) => upsertArea({ ...a, active: v })} /></TableCell>
          </TableRow>))}</TableBody>
      </Table></div>
    </Guard>
  );
}
