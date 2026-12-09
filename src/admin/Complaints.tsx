import { useState } from "react";
import { toast } from "sonner";
import { ComplaintBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pick } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { OrderSheet } from "./OrderSheet";
import { approveRefund, completeRefund, rejectComplaint, requestRefund, setComplaintResolution } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { can } from "@/lib/perms";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import type { Complaint } from "@/lib/types";
import { normalizeDigits, taka, toBn } from "@/lib/utils";

const LABEL: Record<Complaint["status"], string> = { open: "নতুন", refund_requested: "রিফান্ড অনুরোধ — অনুমোদন বাকি", approved: "অনুমোদিত — পাঠানো বাকি", refunded: "রিফান্ড সম্পন্ন", adjusted: "সমন্বয় সম্পন্ন", rejected: "প্রত্যাখ্যাত" };
function Row({ c, onOrder }: { c: Complaint; onOrder: () => void }) {
  const db = useDb();
  const staff = useStaff();
  const [txn, setTxn] = useState("");
  const [amt, setAmt] = useState(String(c.amount));
  const m = db.settings.refundMethods;
  const canApprove = can(staff?.role, "refundApprove");
  const canAct = can(staff?.role, "complaints");
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-center gap-2"><button className="font-bold underline" onClick={onOrder}>#{toBn(c.orderId.replace("AR-", ""))}</button><span>{c.productName} — <b>{c.reason}</b></span><ComplaintBadge className="ml-auto" status={c.status}>{LABEL[c.status]}</ComplaintBadge></div>
      <p className="text-sm text-muted-foreground">{toBn(c.userPhone)} · {fmtTime(c.createdAt)}{c.hasPhoto && " · 📷 ছবি আছে"}{c.note && ` · "${c.note}"`}</p>
      {c.status === "open" && canAct && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-44"><Pick className="h-9 w-full" value={c.resolution} onChange={(v) => setComplaintResolution(c.id, v as Complaint["resolution"], Number(normalizeDigits(amt)) || c.amount)} options={[...(m.refund ? [{ value: "refund", label: "রিফান্ড (bKash)" }] : []), ...(m.adjust ? [{ value: "adjust", label: "পরের অর্ডারে সমন্বয়" }] : [])]} /></div>
          <Input className="h-9 w-24" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} onBlur={() => setComplaintResolution(c.id, c.resolution, Number(normalizeDigits(amt)) || c.amount)} />
          <Button size="sm" onClick={() => { requestRefund(c.id); toast.success("মালিকের অনুমোদনের জন্য পাঠানো হয়েছে"); }}>রিফান্ড অনুরোধ</Button>
          <Button size="sm" variant="ghost" onClick={() => rejectComplaint(c.id)}>প্রত্যাখ্যান</Button>
        </div>
      )}
      {c.status === "refund_requested" && <div className="flex items-center gap-2"><span className="text-sm">{c.resolution === "refund" ? "রিফান্ড" : "সমন্বয়"} {taka(c.amount)}</span>{canApprove ? <><Button size="sm" onClick={() => approveRefund(c.id)}>অনুমোদন দিন</Button><Button size="sm" variant="ghost" onClick={() => rejectComplaint(c.id)}>প্রত্যাখ্যান</Button></> : <span className="text-sm text-muted-foreground">শুধু মালিক অনুমোদন দিতে পারবেন</span>}</div>}
      {c.status === "approved" && canAct && <div className="flex items-center gap-2">{c.resolution === "refund" ? <><Input className="h-9 w-48" placeholder="bKash ট্রানজেকশন আইডি" value={txn} onChange={(e) => setTxn(e.target.value)} /><Button size="sm" disabled={!txn.trim()} onClick={() => completeRefund(c.id, txn.trim())}>রিফান্ড সম্পন্ন {taka(c.amount)}</Button></> : <Button size="sm" onClick={() => completeRefund(c.id, "")}>সমন্বয় সম্পন্ন চিহ্নিত করুন</Button>}</div>}
      {c.txn && <p className="text-sm text-muted-foreground">bKash TrxID: {c.txn}</p>}
    </Card>
  );
}
export default function Complaints() {
  const db = useDb();
  const [sel, setSel] = useState<string | null>(null);
  const open = db.complaints.filter((c) => ["open", "refund_requested", "approved"].includes(c.status));
  const closed = db.complaints.filter((c) => !open.includes(c));
  return (
    <Guard perm="complaints">
      <PageTitle>অভিযোগ ও রিফান্ড</PageTitle>
      <Tabs defaultValue="open">
        <TabsList variant="line"><TabsTrigger value="open">চলমান ({toBn(open.length)})</TabsTrigger><TabsTrigger value="closed">নিষ্পত্তি ({toBn(closed.length)})</TabsTrigger></TabsList>
        <TabsContent value="open" className="mt-4 flex flex-col gap-3">{open.map((c) => <Row key={c.id} c={c} onOrder={() => setSel(c.orderId)} />)}{!open.length && <div className="py-10 text-center"><p className="font-semibold">কোনো চলমান অভিযোগ নেই</p><p className="mt-1 text-sm text-muted-foreground">গ্রাহক অর্ডার পেজ থেকে অভিযোগ জানালে এখানে আসবে।</p></div>}</TabsContent>
        <TabsContent value="closed" className="mt-4 flex flex-col gap-3">{closed.map((c) => <Row key={c.id} c={c} onOrder={() => setSel(c.orderId)} />)}{!closed.length && <p className="py-10 text-center text-muted-foreground">কিছু নেই</p>}</TabsContent>
      </Tabs>
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
