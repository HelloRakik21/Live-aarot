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
import { cn, fmtNum, taka, toBn } from "@/lib/utils";

export default function Packing() {
  const db = useDb();
  const [date, setDate] = useDate();
  const [sel, setSel] = useState<string | null>(null);
  const [shown, setShown] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setShown((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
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
      {calls.length > 0 && <Card className="mb-4 gap-0 border-amber-600/25 bg-amber-50 p-4 dark:border-amber-300/20 dark:bg-amber-400/10"><p className="mb-2 font-bold">ফোন কনফার্মেশন বাকি ({toBn(calls.length)})</p><div className="flex flex-wrap gap-2">{calls.map((o) => <Button key={o.id} size="sm" variant="outline" onClick={() => { markConfirmCall(o.id); toast.success("কল সম্পন্ন"); }}><Phone size={13} />{o.userName} · {toBn(o.addr.phone)}</Button>)}</div></Card>}
      <Tabs defaultValue="pack">
        <TabsList variant="line"><TabsTrigger value="pack">প্যাকিং চেকলিস্ট</TabsTrigger><TabsTrigger value="deliver">ডেলিভারি তালিকা</TabsTrigger></TabsList>
        <TabsContent value="pack" className="mt-4 flex flex-col gap-3">
          <div className="flex gap-2"><Button size="sm" onClick={() => { bulkStatus(date, ["sourcing", "locked", "placed"], "packing"); toast.success("প্যাকিং শুরু"); }}>সব অর্ডার প্যাকিংয়ে</Button></div>
          <div className="grid items-start gap-3 lg:grid-cols-2">
            {orders.filter((o) => o.status !== "failed").map((o) => (
              <Card key={o.id} className={cn("gap-0 overflow-hidden p-0", o.packed && "border-success/40")}>
                <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3">
                  <button className="font-bold hover:underline" onClick={() => setSel(o.id)}>#{toBn(o.id.replace("AR-", ""))}</button>
                  <span className="min-w-0 truncate text-sm text-muted-foreground">{o.addr.areaName} · {o.userName}</span>
                  {o.packed && <Badge variant="organic" className="ml-auto shrink-0"><Check size={12} />প্যাক হয়েছে</Badge>}
                </div>
                {(!o.packed || shown.has(o.id)) && <div className="flex flex-1 flex-col gap-1 px-4 py-3">
                  <div className="grid grid-cols-[1fr_auto_5.5rem] items-center gap-3 pb-1 text-xs font-semibold text-muted-foreground"><span>পণ্য</span><span className="text-right">চাওয়া</span><span className="text-center">প্যাক করা</span></div>
                  {activeItems(o).map((i) => {
                    const diff = i.packedQty !== undefined && i.packedQty !== i.qty;
                    return (
                      <div key={i.productId} className="grid grid-cols-[1fr_auto_5.5rem] items-center gap-3 text-sm">
                        <span className="min-w-0">{i.name} <span className="text-muted-foreground">({i.unit})</span></span>
                        <span className="text-right font-semibold tabular-nums text-muted-foreground">{fmtNum(i.qty)}</span>
                        <Input className={cn("h-9 text-center font-bold", diff && "border-warning bg-warning-soft")} inputMode="decimal" defaultValue={i.packedQty ?? i.qty} onBlur={(e) => setPacked(o.id, i.productId, Number(e.target.value) || i.qty)} aria-label={`${i.name} প্যাক করা পরিমাণ`} />
                      </div>
                    );
                  })}
                </div>}
                <div className="flex items-center gap-2 border-t px-4 py-3">
                  {o.packed ? (
                    <>
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-success"><Check size={15} />প্যাক সম্পন্ন</span>
                      <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => toggle(o.id)}>{shown.has(o.id) ? "লুকান" : "পণ্য দেখুন"}</Button><Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => markPacked(o.id, false)}>ফিরিয়ে নিন</Button>
                    </>
                  ) : (
                    <Button size="sm" variant="outline" className="w-full border-success/50 text-success hover:bg-success/10" onClick={() => markPacked(o.id, true)}><Check size={14} />প্যাক সম্পন্ন করুন</Button>
                  )}
                </div>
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
