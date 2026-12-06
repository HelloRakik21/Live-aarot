import { useState } from "react";
import { Check, Phone, Printer } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pick } from "@/components/Pick";
import { OrderChip, PayBadge } from "@/components/StatusBadge";
import { Guard, PageTitle } from "./AdminLayout";
import { DateNav, useDate } from "./Procurement";
import { OrderSheet } from "./OrderSheet";
import { assignRider, bulkStatus, markConfirmCall, markPacked, setOrderStatus, setPacked } from "@/lib/actions";
import { DeliverButtons } from "./Rider";
import { PAY_METHOD_LABEL, activeItems } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtNum, taka, toBn } from "@/lib/utils";

export default function Packing() {
  const db = useDb();
  const [date, setDate] = useDate();
  const [sel, setSel] = useState<string | null>(null);
  const orders = db.orders.filter((o) => o.deliveryDate === date && !["cancelled"].includes(o.status));
  const riders = db.users.filter((u) => u.role === "rider" || u.role === "owner");
  const byArea = [...new Set(orders.map((o) => o.addr.areaName))].sort();
  const calls = orders.filter((o) => o.confirmCall === "pending");
  const autoAssign = () => {
    const rs = riders.filter((r) => r.role === "rider");
    const pool = rs.length ? rs : riders;
    byArea.forEach((a, ai) => orders.filter((o) => o.addr.areaName === a && !o.riderPhone).forEach((o) => assignRider(o.id, pool[ai % pool.length].phone)));
    toast.success("এলাকা অনুযায়ী রাইডার বরাদ্দ হয়েছে");
  };
  return (
    <Guard perm="packing">
      <PageTitle actions={<><DateNav date={date} setDate={setDate} /><Button variant="outline" onClick={() => window.print()}><Printer size={16} />প্রিন্ট</Button></>}>প্যাকিং ও ডেলিভারি</PageTitle>
      {calls.length > 0 && <Card className="mb-4 border-warning bg-warning-soft p-4"><p className="mb-2 font-bold">ফোন কনফার্মেশন বাকি ({toBn(calls.length)})</p><div className="flex flex-wrap gap-2">{calls.map((o) => <Button key={o.id} size="sm" variant="outline" onClick={() => { markConfirmCall(o.id); toast.success("কল সম্পন্ন"); }}><Phone size={13} />{o.userName} · {toBn(o.addr.phone)}</Button>)}</div></Card>}
      <Tabs defaultValue="pack">
        <TabsList><TabsTrigger value="pack">প্যাকিং চেকলিস্ট</TabsTrigger><TabsTrigger value="deliver">ডেলিভারি তালিকা</TabsTrigger></TabsList>
        <TabsContent value="pack" className="mt-4 flex flex-col gap-3">
          <div className="flex gap-2"><Button size="sm" onClick={() => { bulkStatus(date, ["sourcing", "locked", "placed"], "packing"); toast.success("প্যাকিং শুরু"); }}>সব অর্ডার প্যাকিংয়ে</Button></div>
          <div className="grid gap-3 lg:grid-cols-2">
            {orders.filter((o) => o.status !== "failed").map((o) => (
              <Card key={o.id} className={`p-4 ${o.packed ? "border-primary bg-secondary/50" : ""}`}>
                <div className="mb-2 flex items-center gap-2"><button className="font-bold underline" onClick={() => setSel(o.id)}>#{toBn(o.id.replace("AR-", ""))}</button><span className="text-sm text-muted-foreground">{o.addr.areaName} · {o.userName}</span>{o.packed && <Badge variant="organic" className="ml-auto">প্যাক</Badge>}</div>
                <div className="flex flex-col gap-1.5">
                  {activeItems(o).map((i) => <div key={i.productId} className="flex items-center gap-2 text-sm"><span className="flex-1">{i.name} <span className="text-muted-foreground">({i.unit})</span></span><span className="text-muted-foreground">চাওয়া {fmtNum(i.qty)}</span><Input className="h-8 w-16" inputMode="decimal" defaultValue={i.packedQty ?? i.qty} onBlur={(e) => setPacked(o.id, i.productId, Number(e.target.value) || i.qty)} aria-label="প্যাক করা পরিমাণ" /></div>)}
                </div>
                <Button size="sm" className="mt-3" variant={o.packed ? "outline" : "default"} onClick={() => markPacked(o.id, !o.packed)}><Check size={14} />{o.packed ? "প্যাক বাতিল" : "প্যাক সম্পন্ন"}</Button>
              </Card>
            ))}
          </div>
        </TabsContent>
        <TabsContent value="deliver" className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={autoAssign}>এলাকা অনুযায়ী রাইডার বরাদ্দ</Button><Button size="sm" onClick={() => { orders.filter((o) => o.packed && ["packing", "sourcing", "placed", "locked"].includes(o.status)).forEach((o) => setOrderStatus(o.id, "out")); toast.success("প্যাক করা অর্ডার 'পথে' গেছে"); }}>প্যাক করাগুলো পথে পাঠান</Button></div>
          {byArea.map((a) => (
            <div key={a}>
              <h3 className="mb-2 text-lg font-bold text-primary">{a} ({toBn(orders.filter((o) => o.addr.areaName === a).length)})</h3>
              <div className="flex flex-col gap-2">
                {orders.filter((o) => o.addr.areaName === a).sort((x, y) => x.slotId.localeCompare(y.slotId)).map((o) => (
                  <Card key={o.id} className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1 text-sm"><button className="font-bold underline" onClick={() => setSel(o.id)}>#{toBn(o.id.replace("AR-", ""))}</button> · {o.userName} · <a href={`tel:${o.addr.phone}`} className="underline">{toBn(o.addr.phone)}</a><p>{o.addr.line} — <b>{o.addr.landmark}</b>{o.addr.note && ` · ${o.addr.note}`}</p><p className="text-muted-foreground">{o.slotLabel} · {PAY_METHOD_LABEL[o.payMethod]?.split(" (")[0] ?? o.payMethod} {taka(o.finalTotal ?? o.totalEst)}</p></div>
                    <PayBadge status={o.payStatus} />
                    <div className="w-36"><Pick value={o.riderPhone ?? ""} onChange={(v) => assignRider(o.id, v)} placeholder="রাইডার" className="h-9 w-full" options={riders.map((r) => ({ value: r.phone, label: r.name }))} /></div>
                    {["delivered", "partial", "failed"].includes(o.status) ? <OrderChip status={o.status}>{o.status === "failed" ? "ব্যর্থ" : o.status === "partial" ? "আংশিক" : "পৌঁছেছে"}</OrderChip> : <DeliverButtons id={o.id} />}
                  </Card>
                ))}
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="py-10 text-center text-muted-foreground">এই তারিখে কোনো অর্ডার নেই</p>}
        </TabsContent>
      </Tabs>
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
