import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pick } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { removeStaff, upsertStaff } from "@/lib/actions";
import { useDb } from "@/lib/store";
import { fmtShort, fmtTime, isoOf } from "@/lib/time";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { toBn } from "@/lib/utils";

export default function Staff() {
  const db = useDb();
  const [n, setN] = useState({ phone: "", name: "", role: "procurement" as Role });
  const staff = db.users.filter((u) => u.role);
  const opts = (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }));
  return (
    <Guard perm="staff">
      <PageTitle>রোল ও অডিট লগ</PageTitle>
      <Tabs defaultValue="staff">
        <TabsList><TabsTrigger value="staff">স্টাফ ({toBn(staff.length)})</TabsTrigger><TabsTrigger value="audit">অডিট লগ ({toBn(db.audits.length)})</TabsTrigger></TabsList>
        <TabsContent value="staff" className="mt-4 flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">রিফান্ড অনুমোদন, দামের সীমা ও সেটিংস শুধু মালিক বদলাতে পারবেন। শুরুতে একজন মালিকই সব কাজ করতে পারেন; লোক বাড়লে আলাদা রোল দিন।</p>
          <div className="flex flex-wrap gap-2 max-sm:[&>*]:flex-[1_1_9rem]"><Input className="w-40 bg-card" placeholder="ফোন" value={n.phone} onChange={(e) => setN({ ...n, phone: e.target.value })} /><Input className="w-44 bg-card" placeholder="নাম" value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} /><div className="w-60"><Pick value={n.role} onChange={(v) => setN({ ...n, role: v as Role })} options={opts} className="h-11 w-full bg-card" /></div><Button onClick={() => { const r = upsertStaff(n.phone, n.name, n.role); r.ok ? (toast.success("সংরক্ষিত"), setN({ phone: "", name: "", role: "procurement" })) : toast.error(r.error); }}>যোগ / বদল</Button></div>
          <div className="admin-table staff-table overflow-x-auto border bg-card"><Table>
            <TableHeader><TableRow><TableHead>নাম</TableHead><TableHead>ফোন</TableHead><TableHead>রোল</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>{staff.map((u) => <TableRow key={u.phone}><TableCell data-label="নাম" className="font-semibold">{u.name}</TableCell><TableCell data-label="ফোন">{toBn(u.phone)}</TableCell><TableCell data-label="রোল" className="w-64"><Pick value={u.role!} onChange={(v) => upsertStaff(u.phone, u.name, v as Role)} options={opts} className="h-9 w-full" /></TableCell><TableCell><Button size="sm" variant="ghost" onClick={() => removeStaff(u.phone)}>সরান</Button></TableCell></TableRow>)}</TableBody>
          </Table></div>
        </TabsContent>
        <TabsContent value="audit" className="mt-4">
          <div className="admin-table staff-table overflow-x-auto border bg-card"><Table>
            <TableHeader><TableRow><TableHead>কখন</TableHead><TableHead>কে</TableHead><TableHead>কী</TableHead><TableHead>আগে</TableHead><TableHead>পরে</TableHead></TableRow></TableHeader>
            <TableBody>{db.audits.slice(0, 300).map((a) => <TableRow key={a.id}><TableCell data-label="কখন" className="whitespace-nowrap text-sm">{fmtShort(isoOf(a.at))} {fmtTime(a.at)}</TableCell><TableCell data-label="কে">{a.by}</TableCell><TableCell data-label="কী">{a.action}<span className="block text-xs text-muted-foreground">{a.target}</span></TableCell><TableCell data-label="আগে" className="max-w-48 truncate text-sm text-muted-foreground" title={a.before}>{a.before}</TableCell><TableCell data-label="পরে" className="max-w-48 truncate text-sm" title={a.after}>{a.after}</TableCell></TableRow>)}{!db.audits.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">এখনো কোনো পরিবর্তন নেই</TableCell></TableRow>}</TableBody>
          </Table></div>
        </TabsContent>
      </Tabs>
    </Guard>
  );
}
