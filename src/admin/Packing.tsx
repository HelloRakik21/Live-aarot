import { useState } from "react";
import { Check, ChevronRight, MapPin, Phone, Printer, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { productImage } from "@/lib/productImage";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pick } from "@/components/Pick";
import { OrderChip, PayBadge } from "@/components/StatusBadge";
import { Guard, PageTitle } from "./AdminLayout";
import { DateNav, useDate } from "./Procurement";
import { OrderSheet } from "./OrderSheet";
import { assignRider, bulkStatus, markConfirmCall, clearPacked, markPacked, setOrderStatus, setPacked } from "@/lib/actions";
import { DeliverButtons } from "./Rider";
import { PAY_METHOD_LABEL, activeItems } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { cn, fmtNum, taka, toBn } from "@/lib/utils";

export default function Packing() {
  const db = useDb();
  const [date, setDate] = useDate();
  const [sel, setSel] = useState<string | null>(null);
  const [packSel, setPackSel] = useState<string | null>(null);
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
          <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {orders.filter((o) => o.status !== "failed").map((o) => {
              const items = activeItems(o);
              const done = o.packed ? items.length : items.filter((i) => i.packedQty !== undefined).length;
              const pct = items.length ? Math.round((done / items.length) * 100) : 0;
              return (
                <Card key={o.id} className={cn("group relative gap-0 overflow-hidden rounded-2xl border-0 py-0 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.12)] ring-1 ring-foreground/5 transition-shadow hover:ring-foreground/20", o.packed && "ring-success/30")}>
                  <button type="button" onClick={() => setPackSel(o.id)} aria-label={`অর্ডার ${toBn(o.id.replace("AR-", ""))} প্যাক করুন`} className="absolute inset-0 z-10 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  <CardHeader className="gap-1 px-5 pb-3 pt-5">
                    <CardTitle className="flex items-center gap-2 text-xl font-bold tracking-tight">#{toBn(o.id.replace("AR-", ""))}{o.packed && <Badge className="bg-success/10 text-success ring-success/30"><Check size={12} />প্যাক হয়েছে</Badge>}</CardTitle>
                    <CardDescription className="flex items-center gap-1.5 text-sm"><MapPin size={14} className="shrink-0" /><span className="truncate">{o.addr.areaName} · {o.userName}</span></CardDescription>
                    <CardAction><ChevronRight size={20} className="mt-1 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></CardAction>
                  </CardHeader>
                  <CardContent className="flex items-center gap-3 px-5 pb-3">
                    <div className="flex -space-x-2">{items.slice(0, 4).map((i) => <span key={i.productId} className="grid size-10 place-items-center overflow-hidden rounded-full bg-muted ring-2 ring-card"><img src={productImage(i.productId)} alt="" className="size-full object-cover" /></span>)}{items.length > 4 && <span className="grid size-10 place-items-center rounded-full bg-muted text-xs font-bold ring-2 ring-card">+{toBn(items.length - 4)}</span>}</div>
                    <p className="ml-auto text-right"><span className="text-lg font-bold tabular-nums">{toBn(done)}/{toBn(items.length)}</span><span className="block text-xs text-muted-foreground">পণ্য প্যাক</span></p>
                  </CardContent>
                  <div className="px-5 pb-5"><Progress value={pct} className="h-2 bg-muted [&>div]:bg-success" /></div>
                </Card>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="deliver" className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={autoAssign}>এলাকা অনুযায়ী রাইডার বরাদ্দ</Button><Button size="sm" onClick={() => { orders.filter((o) => o.packed && ["packing", "sourcing", "placed", "locked"].includes(o.status)).forEach((o) => setOrderStatus(o.id, "out")); toast.success("প্যাক করা অর্ডার 'পথে' গেছে"); }}>প্যাক করাগুলো পথে পাঠান</Button></div>
          {byArea.map((a) => (
            <div key={a}>
              <h3 className="mb-2 text-lg font-bold text-primary">{a} ({toBn(orders.filter((o) => o.addr.areaName === a).length)})</h3>
              <div className="grid gap-3 lg:grid-cols-2">
                {orders.filter((o) => o.addr.areaName === a).sort((x, y) => x.slotId.localeCompare(y.slotId)).map((o) => (
                  <Card key={o.id} className="gap-0 overflow-hidden py-0 shadow-sm">
                    <CardHeader className="gap-1 px-5 pb-3 pt-4">
                      <CardTitle className="flex flex-wrap items-center gap-2 text-lg"><button className="font-bold hover:underline" onClick={() => setSel(o.id)}>#{toBn(o.id.replace("AR-", ""))}</button><PayBadge status={o.payStatus} /></CardTitle>
                      <CardDescription className="text-sm">{o.userName} · {o.slotLabel}</CardDescription>
                      <CardAction className="text-right"><p className="text-lg font-bold tabular-nums">{taka(o.finalTotal ?? o.totalEst)}</p><p className="text-xs text-muted-foreground">{PAY_METHOD_LABEL[o.payMethod]?.split(" (")[0] ?? o.payMethod}</p></CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2 px-5 pb-4 text-sm">
                      <p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-muted-foreground" /><span>{o.addr.line} — <b>{o.addr.landmark}</b>{o.addr.note && ` · ${o.addr.note}`}</span></p>
                      <a href={`tel:${o.addr.phone}`} className="inline-flex w-fit items-center gap-2 font-semibold tabular-nums hover:underline"><Phone size={16} className="text-muted-foreground" />{toBn(o.addr.phone)}</a>
                    </CardContent>
                    <CardFooter className="flex-wrap gap-3 border-t bg-muted/40 px-5 py-3">
                      <div className="w-40"><Pick value={o.riderPhone ?? ""} onChange={(v) => assignRider(o.id, v)} placeholder="রাইডার বাছুন" className="h-10 w-full bg-card" options={riders.map((r) => ({ value: r.phone, label: r.name }))} /></div>
                      <div className="ml-auto">{["delivered", "partial", "failed"].includes(o.status) ? <OrderChip status={o.status}>{o.status === "failed" ? "ব্যর্থ" : o.status === "partial" ? "আংশিক" : "পৌঁছেছে"}</OrderChip> : <DeliverButtons id={o.id} />}</div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="py-10 text-center text-muted-foreground">এই তারিখে কোনো অর্ডার নেই</p>}
        </TabsContent>
      </Tabs>
      <PackSheet id={packSel} onClose={() => setPackSel(null)} onDetails={(id) => { setPackSel(null); setSel(id); }} />
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}


function PackSheet({ id, onClose, onDetails }: { id: string | null; onClose: () => void; onDetails: (id: string) => void }) {
  const db = useDb();
  const o = db.orders.find((x) => x.id === id);
  const items = o ? activeItems(o) : [];
  const done = o?.packed ? items.length : items.filter((i) => i.packedQty !== undefined).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  return (
    <Sheet open={!!o} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 bg-background p-0 sm:max-w-md">
        {o && (
          <>
            <SheetHeader className="gap-2 px-5 pb-4 pt-5 text-left">
              <SheetTitle className="flex flex-wrap items-center gap-2 text-xl font-bold">প্যাকিং · #{toBn(o.id.replace("AR-", ""))}{o.packed && <Badge className="bg-success/10 text-success ring-success/30"><Check size={12} />প্যাক হয়েছে</Badge>}</SheetTitle>
              <SheetDescription className="flex items-center justify-between gap-3 text-[15px]"><span>{o.addr.areaName} · {o.userName}</span><button type="button" className="shrink-0 text-sm font-semibold text-foreground underline underline-offset-2" onClick={() => onDetails(o.id)}>অর্ডার বিস্তারিত</button></SheetDescription>
              <div className="flex items-center gap-3"><Progress value={pct} className="h-2 flex-1 bg-muted [&>div]:bg-success" /><span className="text-sm font-semibold tabular-nums">{toBn(done)}/{toBn(items.length)}</span></div>
            </SheetHeader>
            <Separator />
            <ScrollArea className="min-h-0 flex-1">
              <div className="flex flex-col gap-2 p-5">
                {items.map((i) => {
                  const ok = o.packed || i.packedQty !== undefined;
                  return (
                    <button key={i.productId} type="button" role="checkbox" aria-checked={ok} disabled={o.packed} onClick={() => (i.packedQty !== undefined ? clearPacked(o.id, i.productId) : setPacked(o.id, i.productId, i.qty))} className={cn("flex min-h-20 items-center gap-3 rounded-2xl p-3 text-left outline-none transition-[background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring", ok ? "bg-success/10 ring-1 ring-success/30" : "bg-muted ring-1 ring-foreground/5 hover:bg-accent")}>
                      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors", ok ? "border-success bg-success text-white" : "border-foreground/30 bg-card")}>{ok && <Check size={16} strokeWidth={3} />}</span>
                      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-card shadow-sm"><img src={productImage(i.productId)} alt="" className="size-full object-cover" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-medium leading-5 text-foreground/80">{i.name}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={cn("text-2xl font-bold leading-8 tabular-nums", ok ? "text-success" : "text-foreground")}>{i.unit}</span>
                          {i.qty !== 1 && <span className={cn("rounded-full px-3 py-0.5 text-lg font-bold leading-7 tabular-nums", ok ? "bg-success text-white" : "bg-foreground text-background")}>× {fmtNum(i.qty)}</span>}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
            <Separator />
            <SheetFooter className="flex-row gap-2 bg-background px-5 py-4">
              {o.packed ? (
                <Button variant="secondary" className="h-12 flex-1 gap-1.5 rounded-xl" onClick={() => markPacked(o.id, false)}><Undo2 size={16} />প্যাক ফিরিয়ে নিন</Button>
              ) : (
                <>
                  {done < items.length && <Button variant="secondary" className="h-12 shrink-0 rounded-xl" onClick={() => items.forEach((i) => i.packedQty === undefined && setPacked(o.id, i.productId, i.qty))}>সব টিক</Button>}
                  <Button className="h-12 flex-1 gap-2 rounded-xl bg-success text-base font-bold text-white hover:bg-success/90 disabled:bg-muted disabled:text-muted-foreground" disabled={done < items.length} onClick={() => { markPacked(o.id, true); toast.success("প্যাক সম্পন্ন"); onClose(); }}><Check size={18} />{done < items.length ? `বাকি ${toBn(items.length - done)} টি` : "প্যাক সম্পন্ন করুন"}</Button>
                </>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
