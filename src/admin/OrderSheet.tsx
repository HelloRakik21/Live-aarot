import { useEffect, useState } from "react";
import { Minus, Phone, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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

const STATUSES: OrderStatus[] = ["placed", "locked", "sourcing", "packing", "out", "delivered", "partial", "failed", "cancelled"];
export function OrderSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const db = useDb();
  const staff = useStaff();
  const o = db.orders.find((x) => x.id === id);
  const [edit, setEdit] = useState<Record<string, number> | null>(null);
  const [reason, setReason] = useState("");
  useEffect(() => { setEdit(null); setReason(""); }, [id]);
  const canEdit = can(staff?.role, "orders");
  const riders = db.users.filter((u) => u.role === "rider" || u.role === "owner");
  const addable = o ? db.products.filter((p) => p.active && !o.items.some((i) => i.productId === p.id)) : [];
  return (
    <Sheet open={!!o} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {o && (
          <>
            <SheetHeader>
              <SheetTitle className="flex flex-wrap items-center gap-2">#{toBn(o.id.replace("AR-", ""))} <StatusBadge order={o} /> <PayBadge status={o.payStatus} /></SheetTitle>
              <SheetDescription>{fmtDate(o.deliveryDate)} · {o.slotLabel}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-4 px-4 pb-8 text-[15px]">
              <div className="rounded-lg bg-muted p-3">
                <p className="font-bold">{o.userName} · <a className="underline" href={`tel:${o.addr.phone}`}>{toBn(o.addr.phone)}</a></p>
                <p>{o.addr.areaName} · {o.addr.line}</p><p className="text-muted-foreground">{o.addr.landmark}{o.addr.note && ` · ${o.addr.note}`}</p>
              </div>
              {o.feedback && <div className="rounded-lg border p-3"><p className="text-sm font-semibold text-muted-foreground">গ্রাহকের ফিডব্যাক</p><p className="mt-0.5 font-bold">{({ 4: "😄 দারুণ", 3: "🙂 ভালো", 2: "😕 মোটামুটি", 1: "😠 খারাপ" } as const)[o.feedback.rating]}</p>{o.feedback.text && <p className="mt-1 text-sm">“{o.feedback.text}”</p>}</div>}
              {o.confirmCall === "pending" && <div className="flex items-center justify-between rounded-lg bg-warning-soft p-3"><span>ফোন কনফার্মেশন বাকি (পরপর {toBn(db.settings.failedConfirmThreshold)}বার ডেলিভারি ব্যর্থ)</span>{canEdit && <Button size="sm" onClick={() => markConfirmCall(o.id)}><Phone size={14} />কল সম্পন্ন</Button>}</div>}
              <div className="flex flex-col gap-2">
                {o.items.map((i) => {
                  const q = edit ? edit[i.productId] ?? 0 : i.qty;
                  return (
                    <div key={i.productId} className={cn("flex items-center gap-2", (i.status !== "ok" || (edit && q === 0)) && "text-muted-foreground line-through")}>
                      <span className="flex-1">{i.name}{i.status === "unavailable" && <Badge variant="muted" className="ml-2">পাওয়া যায়নি</Badge>}</span>
                      {edit ? <div className="flex items-center gap-1"><Button size="sm" variant="outline" className="h-7 w-7 px-0" onClick={() => setEdit({ ...edit, [i.productId]: Math.max(0, q - 1) })}><Minus size={12} /></Button><span className="w-6 text-center font-bold">{fmtNum(q)}</span><Button size="sm" variant="outline" className="h-7 w-7 px-0" onClick={() => setEdit({ ...edit, [i.productId]: q + 1 })}><Plus size={12} /></Button></div> : <span>× {fmtNum(i.qty)}</span>}
                      <span className="w-20 text-right">{taka((i.actualPrice ?? i.orderPrice) * q)}</span>
                    </div>
                  );
                })}
                {edit && addable.length > 0 && <Pick value="" onChange={(v) => setEdit({ ...edit, [v]: 1 })} placeholder="+ পণ্য যোগ করুন" options={addable.map((p) => ({ value: p.id, label: `${p.bn} — ${taka(p.price)}` }))} className="h-9 w-full" />}
              </div>
              <Separator />
              {o.discount ? <div className="flex justify-between text-success"><span>ছাড় ({o.coupon})</span><span>−{taka(o.discount)}</span></div> : null}
              <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{taka(o.deliveryCharge)}</span></div>
              <div className="flex justify-between font-bold text-primary"><span>{o.finalTotal ? "চূড়ান্ত মোট" : "আনুমানিক মোট"}</span><span>{taka(o.finalTotal ?? Math.round(orderSubtotal(o) + o.deliveryCharge))}</span></div>
              <p className="text-sm text-muted-foreground">{PAY_METHOD_LABEL[o.payMethod]}</p>
              {canEdit && (
                <div className="flex flex-col gap-3">
                  {edit ? <div className="flex gap-2"><Button onClick={() => { adminEditItems(o.id, Object.entries(edit).map(([productId, qty]) => ({ productId, qty }))); setEdit(null); toast.success("সংরক্ষিত (অডিট লগে)"); }}>সংরক্ষণ</Button><Button variant="ghost" onClick={() => setEdit(null)}>বাতিল</Button></div>
                    : !["delivered", "cancelled", "failed"].includes(o.status) && <Button variant="outline" onClick={() => setEdit(Object.fromEntries(o.items.map((i) => [i.productId, i.qty])))}>কার্ট সম্পাদনা (কলে অর্ডার বদল)</Button>}
                  <div className="grid grid-cols-2 gap-2">
                    <Pick value={o.status} onChange={(v) => setOrderStatus(o.id, v as OrderStatus)} className="h-10 w-full" options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
                    <Pick value={o.riderPhone ?? ""} onChange={(v) => assignRider(o.id, v)} placeholder="রাইডার" className="h-10 w-full" options={riders.map((r) => ({ value: r.phone, label: r.name }))} />
                  </div>
                  {o.payStatus === "pending" && ["delivered", "partial"].includes(o.status) && <Button variant="outline" onClick={() => clearPayment(o.id)}>পেমেন্ট ক্লিয়ার করুন{o.payClaim && ` (${o.payClaim.method === "cash" ? "ক্যাশ" : o.payClaim.method === "nagad" ? "নগদ" : "bKash"}${o.payClaim.txn ? ` · ${o.payClaim.txn}` : ""})`}</Button>}
                  {!["delivered", "cancelled", "out", "failed"].includes(o.status) && <div className="flex gap-2"><Input placeholder="বাতিলের কারণ (ভুয়া/ডুপ্লিকেট...)" value={reason} onChange={(e) => setReason(e.target.value)} /><Button variant="destructive" disabled={!reason.trim()} onClick={() => { adminCancel(o.id, reason); toast.success("বাতিল হয়েছে"); }}>বাতিল</Button></div>}
                </div>
              )}
              <details><summary className="cursor-pointer text-sm text-muted-foreground">ইতিহাস ({toBn(o.history.length)})</summary><ul className="mt-2 flex flex-col gap-1 text-sm">{o.history.map((h, i) => <li key={i}>{fmtTime(h.at)} · {h.by} — {h.text}</li>)}</ul></details>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
