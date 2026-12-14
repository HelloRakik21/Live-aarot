import { useEffect, useState } from "react";
import { ArrowRight, MapPin, Minus, Pencil, Phone, PhoneCall, Plus, ShoppingBasket, Star, Truck, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { productImage } from "@/lib/productImage";
import { T } from "./tone";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Pick } from "@/components/Pick";
import { PayBadge, StatusBadge } from "@/components/StatusBadge";
import { adminCancel, adminEditItems, assignRider, clearPayment, markConfirmCall, setOrderStatus } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { can } from "@/lib/perms";
import { PAY_METHOD_LABEL, STATUS_LABEL, orderSubtotal } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtTime } from "@/lib/time";
import type { OrderStatus } from "@/lib/types";
import { cn, fmtNum, taka, toBn } from "@/lib/utils";

const ACTION: Partial<Record<OrderStatus, string>> = { locked: "অর্ডার লক করুন", sourcing: "ক্রয় শুরু করুন", packing: "প্যাকিং শুরু করুন", out: "ডেলিভারিতে পাঠান", delivered: "ডেলিভারি সম্পন্ন করুন" };
const STATUSES: OrderStatus[] = ["placed", "locked", "sourcing", "packing", "out", "delivered", "partial", "failed", "cancelled"];
export function OrderSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const db = useDb();
  const staff = useStaff();
  const o = db.orders.find((x) => x.id === id);
  const [edit, setEdit] = useState<Record<string, number> | null>(null);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => { setEdit(null); setReason(""); setCancelling(false); }, [id]);
  const canEdit = can(staff?.role, "orders");
  const riders = db.users.filter((u) => u.role === "rider" || u.role === "owner");
  const addable = o ? db.products.filter((p) => p.active && !o.items.some((i) => i.productId === p.id)) : [];
  return (
    <Sheet open={!!o} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 bg-background p-0 sm:max-w-md">
        {o && (
          <>
            <SheetHeader className="gap-2 pb-4 pl-5 pr-10 pt-5 text-left">
              <SheetTitle className="flex flex-wrap items-center gap-2 text-xl font-bold">অর্ডার #{toBn(o.id.replace("AR-", ""))} <StatusBadge order={o} /> <PayBadge status={o.payStatus} /></SheetTitle>
              <SheetDescription className="text-[15px] text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel}</SheetDescription>
            </SheetHeader>
            <Separator />
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-wrap:anywhere]">
            <div className="flex flex-col text-[15px]">
              {(o.feedback || o.confirmCall === "pending") && (
                <div className="flex flex-col gap-2 px-5 pt-4">
                  {o.confirmCall === "pending" && <Alert variant="destructive" className="border-destructive/30 bg-error-soft"><PhoneCall /><AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-destructive"><span className="font-semibold">ফোন কনফার্মেশন বাকি (পরপর {toBn(db.settings.failedConfirmThreshold)}বার ডেলিভারি ব্যর্থ)</span>{canEdit && <Button size="sm" className="h-9" onClick={() => markConfirmCall(o.id)}>কল সম্পন্ন</Button>}</AlertDescription></Alert>}
                  {o.feedback && <Alert className={cn(T.amber.card)}><Star /><AlertDescription className="text-foreground"><span className="font-semibold">গ্রাহকের ফিডব্যাক: {({ 4: "দারুণ", 3: "ভালো", 2: "মোটামুটি", 1: "খারাপ" } as const)[o.feedback.rating]}</span>{o.feedback.text && <span className="mt-0.5 block">“{o.feedback.text}”</span>}</AlertDescription></Alert>}
                </div>
              )}

              <div className="flex items-center justify-between px-5 pb-1 pt-5"><h3 className="text-base font-bold">{toBn(o.items.length)} টি পণ্য</h3>{edit && <span className="text-sm text-muted-foreground">সংখ্যা বদলান</span>}</div>
              <ul className="px-5">
                {o.items.map((i) => {
                  const q = edit ? edit[i.productId] ?? 0 : i.qty;
                  const out = i.status !== "ok" || (edit && q === 0);
                  return (
                    <li key={i.productId} className={cn("flex items-center gap-3 py-3", edit && "max-sm:grid max-sm:grid-cols-[44px_minmax(0,1fr)_auto] max-sm:gap-2 max-sm:border-b")}>
                      <span className="grid size-11 shrink-0 sm:size-14 place-items-center overflow-hidden rounded-lg bg-muted"><img src={productImage(i.productId)} alt="" className={cn("size-full object-cover", out && "opacity-40 grayscale")} /></span>
                      <div className={cn("min-w-0 flex-1", out && "text-muted-foreground line-through")}>
                        <p className="font-bold leading-5">{i.name}</p>
                        <p className="text-sm text-muted-foreground">{i.unit}{!edit && <> · × {fmtNum(i.qty)}</>}{i.status === "unavailable" && <Badge variant="muted" className="ml-2 no-underline">পাওয়া যায়নি</Badge>}</p>
                      </div>
                      {edit && <div className="flex items-center gap-1 max-sm:col-span-2 max-sm:col-start-2 max-sm:row-start-2"><Button size="icon" variant="outline" className="size-10" aria-label={`${i.name} কমান`} onClick={() => setEdit({ ...edit, [i.productId]: Math.max(0, q - 1) })}><Minus size={16} /></Button><span className="w-7 text-center font-bold tabular-nums">{fmtNum(q)}</span><Button size="icon" variant="outline" className="size-10" aria-label={`${i.name} বাড়ান`} onClick={() => setEdit({ ...edit, [i.productId]: q + 1 })}><Plus size={16} /></Button></div>}
                      <span className={cn("w-16 text-right font-bold tabular-nums", out && "text-muted-foreground line-through")}>{taka((i.actualPrice ?? i.orderPrice) * q)}</span>
                    </li>
                  );
                })}
              </ul>
              {edit && addable.length > 0 && <div className="px-5 pb-3"><Pick value="" onChange={(v) => setEdit({ ...edit, [v]: 1 })} placeholder="+ পণ্য যোগ করুন" options={addable.map((p) => ({ value: p.id, label: `${p.bn} — ${taka(p.price)}` }))} className="h-11 w-full" /></div>}

              <Separator />
              <div className="flex flex-col gap-2 px-5 py-4">
                {o.discount ? <div className="flex justify-between text-success"><span>ছাড় ({o.coupon})</span><span className="font-semibold tabular-nums">−{taka(o.discount)}</span></div> : null}
                <div className="flex justify-between text-muted-foreground"><span>ডেলিভারি চার্জ</span><span className="tabular-nums">{taka(o.deliveryCharge)}</span></div>
                <div className="mt-1 flex items-baseline justify-between"><span className="text-base font-bold">{o.finalTotal ? "চূড়ান্ত মোট" : "আনুমানিক মোট"}</span><span className="text-xl font-bold tabular-nums">{taka(o.finalTotal ?? Math.round(orderSubtotal(o) + o.deliveryCharge))}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">পেমেন্ট পদ্ধতি</span><span className="font-semibold">{PAY_METHOD_LABEL[o.payMethod]}</span></div>
              </div>

              <Separator />
              <section className="flex flex-col gap-4 px-5 py-4" aria-label="গ্রাহকের তথ্য">
                <div className="flex items-center gap-3">
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-full text-base font-bold", T.blue.chip)}>{o.userName.slice(0, 1)}</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-base font-bold leading-6">{o.userName}</p><p className="text-sm tabular-nums text-muted-foreground">{toBn(o.addr.phone)}</p></div>
                  <Button asChild variant="secondary" className="h-10 shrink-0 gap-2 rounded-xl font-semibold"><a href={`tel:${o.addr.phone}`}><Phone size={16} />কল</a></Button>
                </div>
                <div className="flex items-start gap-3">
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", T.green.chip)}><MapPin size={18} /></span>
                  <div className="min-w-0 flex-1 pt-0.5"><p className="font-semibold leading-6">{o.addr.areaName}</p><p className="leading-6 text-muted-foreground">{o.addr.line}{o.addr.landmark && `, ${o.addr.landmark}`}</p>{o.addr.note && <p className="mt-1 rounded-lg bg-muted px-2.5 py-1.5 text-sm">{o.addr.note}</p>}</div>
                </div>
              </section>

              {canEdit && (
                <><Separator />
                <div className="flex flex-col gap-3 px-5 py-4">
                  <div className="flex items-center justify-between gap-4"><Label className="font-normal text-muted-foreground">স্ট্যাটাস</Label><Pick value={o.status} onChange={(v) => setOrderStatus(o.id, v as OrderStatus)} className="h-11 w-48" options={STATUSES.map((x) => ({ value: x, label: STATUS_LABEL[x] }))} /></div>
                  <div className="flex items-center justify-between gap-4"><Label className="font-normal text-muted-foreground">রাইডার</Label><Pick value={o.riderPhone ?? ""} onChange={(v) => assignRider(o.id, v)} placeholder="বাছুন" className="h-11 w-48" options={riders.map((r) => ({ value: r.phone, label: r.name }))} /></div>
                </div></>
              )}

              <Separator />
              <Accordion type="single" collapsible className="px-5"><AccordionItem value="h" className="border-b-0"><AccordionTrigger className="py-4 text-[15px] font-semibold">ইতিহাস ({toBn(o.history.length)})</AccordionTrigger><AccordionContent><ul className="flex flex-col gap-2 text-sm">{o.history.map((h, i) => <li key={i}><span className="text-muted-foreground tabular-nums">{fmtTime(h.at)} · {h.by}</span><br />{h.text}</li>)}</ul></AccordionContent></AccordionItem></Accordion>
            </div>
            </div>

            {canEdit && (() => {
              const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { placed: "locked", locked: "sourcing", sourcing: "packing", packing: "out", out: "delivered" };
              const nx = NEXT[o.status];
              const live = !["delivered", "cancelled", "failed"].includes(o.status);
              const canCancel = !["delivered", "cancelled", "out", "failed"].includes(o.status);
              return (
                <><Separator /><SheetFooter className="gap-3 bg-background px-4 py-4 [&_button]:whitespace-normal max-sm:[&_button]:px-2">
                  {edit ? <div className="flex gap-2"><Button className="h-12 flex-1 text-base font-bold" onClick={() => { adminEditItems(o.id, Object.entries(edit).map(([productId, qty]) => ({ productId, qty }))); setEdit(null); toast.success("সংরক্ষিত (অডিট লগে)"); }}>পরিবর্তন সংরক্ষণ</Button><Button variant="outline" className="h-12" onClick={() => setEdit(null)}>বাতিল</Button></div> : <>
                    {cancelling && canCancel && <div className="flex gap-2"><Input aria-label="বাতিলের কারণ" autoFocus className="h-11" placeholder="বাতিলের কারণ লিখুন" value={reason} onChange={(e) => setReason(e.target.value)} /><Button variant="destructive" className="h-11 shrink-0" disabled={!reason.trim()} onClick={() => { adminCancel(o.id, reason); toast.success("বাতিল হয়েছে"); }}>বাতিল করুন</Button></div>}
                    {o.payStatus === "pending" && ["delivered", "partial"].includes(o.status) && <Button className="h-12 w-full text-base font-bold" onClick={() => clearPayment(o.id)}>পেমেন্ট ক্লিয়ার করুন{o.payClaim && ` (${o.payClaim.method === "cash" ? "ক্যাশ" : o.payClaim.method === "nagad" ? "নগদ" : "bKash"}${o.payClaim.txn ? ` · ${o.payClaim.txn}` : ""})`}</Button>}
                    {nx && <div className="flex flex-col gap-1.5"><Button className="h-12 w-full gap-2 text-base font-bold" onClick={() => { setOrderStatus(o.id, nx); toast.success(`স্ট্যাটাস: ${STATUS_LABEL[nx]}`); }}>{ACTION[nx]}<ArrowRight size={18} /></Button><p className="text-center text-sm text-muted-foreground">এরপর স্ট্যাটাস হবে “{STATUS_LABEL[nx]}”</p></div>}
                    {live && <div className={cn("grid gap-2", canCancel ? "grid-cols-2" : "grid-cols-1")}><Button type="button" variant="outline" className="h-11 gap-2 font-semibold" onClick={() => setEdit(Object.fromEntries(o.items.map((i) => [i.productId, i.qty])))}><Pencil size={16} />কার্ট সম্পাদনা</Button>{canCancel && <Button type="button" variant="outline" aria-expanded={cancelling} className="h-11 gap-2 border-destructive/40 font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setCancelling((v) => !v)}><X size={16} />অর্ডার বাতিল</Button>}</div>}
                  </>}
                </SheetFooter></>
              );
            })()}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
