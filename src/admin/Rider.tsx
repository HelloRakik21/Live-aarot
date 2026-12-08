import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, DoorOpen, Loader2, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Pick } from "@/components/Pick";
import { PayBadge } from "@/components/StatusBadge";
import { Guard } from "./AdminLayout";
import { clearPayment, markArrived, markDelivered, markFailed, staffLogout } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { activeItems } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, todayISO } from "@/lib/time";
import { fmtNum, taka, toBn } from "@/lib/utils";

const FAILS = ["কেউ নেই", "ফোন ধরেননি", "ঠিকানা পাওয়া যায়নি", "গ্রাহক নিতে অস্বীকার করেছেন", "অন্যান্য"];

export function DeliverButtons({ id, label = "পৌঁছেছে" }: { id: string; label?: string }) {
  const db = useDb();
  const o = db.orders.find((x) => x.id === id)!;
  const [open, setOpen] = useState<"ok" | "fail" | null>(null);
  const [method, setMethod] = useState<"cash" | "bkash" | "nagad">(o.payMethod === "bkash" || o.payMethod === "nagad" ? o.payMethod : "cash");
  const [cleared, setCleared] = useState(false);
  const [why, setWhy] = useState(FAILS[0]);
  const total = Math.round(activeItems(o).reduce((a, i) => a + (i.packedQty ?? i.qty) * (i.actualPrice ?? i.orderPrice), 0) - (o.discount ?? 0) + o.deliveryCharge);
  return (
    <>
      <div className="flex gap-1.5"><Button size="sm" variant={label === "পৌঁছেছে" ? "default" : "outline"} onClick={() => setOpen("ok")}>{label}</Button><Button size="sm" variant="outline" onClick={() => setOpen("fail")}>ব্যর্থ</Button></div>
      <Dialog open={open === "ok"} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>পৌঁছেছে — {taka(total)} নিন</DialogTitle><DialogDescription>পেমেন্ট কীভাবে পেলেন?</DialogDescription></DialogHeader>
          <RadioGroup value={method} onValueChange={(v) => setMethod(v as "cash" | "bkash" | "nagad")} className="gap-2">
            <label className="flex items-center gap-3 rounded-xl border p-3"><RadioGroupItem value="cash" />ক্যাশ {taka(total)}</label>
            <label className="flex items-center gap-3 rounded-xl border p-3"><RadioGroupItem value="bkash" />bKash ({toBn(db.settings.bkashNumber)})</label>
            <label className="flex items-center gap-3 rounded-xl border p-3"><RadioGroupItem value="nagad" />নগদ ({toBn(db.settings.nagadNumber)})</label>
          </RadioGroup>
          {method !== "cash" && <label className="flex items-center justify-between rounded-lg bg-secondary p-3"><span>টাকা এসেছে — "পেমেন্ট ক্লিয়ার"</span><Switch checked={cleared} onCheckedChange={setCleared} /></label>}
          <Button onClick={() => { markDelivered(id, method, cleared); setOpen(null); toast.success("পৌঁছেছে চিহ্নিত"); }}>নিশ্চিত করুন</Button>
        </DialogContent>
      </Dialog>
      <Dialog open={open === "fail"} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>ডেলিভারি ব্যর্থ</DialogTitle><DialogDescription>কারণ ও কল লগে থাকবে। খরচ কোম্পানি বহন করবে।</DialogDescription></DialogHeader>
          <Pick value={why} onChange={setWhy} options={FAILS.map((x) => ({ value: x, label: x }))} />
          <Button variant="destructive" onClick={() => { markFailed(id, why); setOpen(null); toast("ব্যর্থ চিহ্নিত"); }}>ব্যর্থ চিহ্নিত করুন</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

const PAY_NAME = { cash: "ক্যাশ", bkash: "bKash", nagad: "নগদ" } as const;

/** Door flow: arrive → customer pays in the app → rider clears → "you can go". Falls back to manual collection. */
function DoorFlow({ id }: { id: string }) {
  const o = useDb().orders.find((x) => x.id === id)!;
  const total = Math.round(o.finalTotal ?? o.totalEst);
  if (o.status !== "out") return <DeliverButtons id={id} />;
  if (!o.arrivedAt) {
    return <div className="flex flex-wrap items-center gap-1.5">{o.payClaim && <p className="w-full text-sm font-semibold text-success">গ্রাহক আগেই {PAY_NAME[o.payClaim.method]}{o.payClaim.method === "cash" ? " বাছাই করেছেন" : `-এ পাঠিয়েছেন (${o.payClaim.txn})`}</p>}<Button size="sm" onClick={() => { markArrived(id); toast.success("গ্রাহককে পেমেন্টের জন্য জানানো হয়েছে"); }}><DoorOpen size={16} />দরজায় পৌঁছেছি</Button><DeliverButtons id={id} label="পেমেন্ট নিয়ে সম্পন্ন" /></div>;
  }
  const c = o.payClaim;
  if (!c) {
    return (
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm font-semibold"><Loader2 size={16} className="animate-spin text-primary [animation-duration:2s] motion-reduce:animate-none" />গ্রাহকের পেমেন্টের অপেক্ষা…</p>
        <DeliverButtons id={id} label="নিজে পেমেন্ট নিয়ে সম্পন্ন" />
      </div>
    );
  }
  const cash = c.method === "cash";
  return (
    <div className="flex flex-col gap-2 rounded-xl border-2 border-primary/40 bg-soft-green p-3">
      <p className="font-bold">{cash ? `গ্রাহক ক্যাশ দেবেন — ${taka(total)}` : `গ্রাহক ${PAY_NAME[c.method]}-এ ${taka(total)} পাঠিয়েছেন`}</p>
      {c.txn && <p className="text-sm">TrxID: <b className="tracking-wide">{c.txn}</b> — অ্যাপে টাকা এসেছে কিনা মিলিয়ে নিন</p>}
      <Button onClick={() => { markDelivered(id, c.method, !cash); toast.success("পেমেন্ট ক্লিয়ার — ডেলিভারি সম্পন্ন"); }}><CheckCircle2 size={16} />{cash ? "ক্যাশ পেয়েছি" : "পেমেন্ট ক্লিয়ার"}</Button>
    </div>
  );
}

export default function Rider() {
  const db = useDb();
  const staff = useStaff();
  const [all, setAll] = useState(false);
  const today = todayISO();
  if (!staff) return null;
  const mine = db.orders.filter((o) => o.deliveryDate === today && o.status !== "cancelled" && (all || o.riderPhone === staff.phone));
  const todo = mine.filter((o) => !["delivered", "partial", "failed"].includes(o.status));
  const done = mine.filter((o) => ["delivered", "partial", "failed"].includes(o.status));
  const cash = done.filter((o) => o.payStatus === "paid_cash").reduce((a, o) => a + (o.cashReceived ?? 0), 0);
  return (
    <Guard perm="rider">
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center gap-2"><h1 className="text-2xl font-bold text-primary">রাইডার — {fmtDate(today)}</h1><div className="ml-auto flex items-center gap-2 text-sm">{staff.role === "owner" && <label className="flex items-center gap-1.5">সব<Switch checked={all} onCheckedChange={setAll} /></label>}{staff.role === "rider" && <Button size="sm" variant="outline" onClick={staffLogout} asChild><Link to="/admin/login">লগআউট</Link></Button>}</div></div>
        <div className="mb-4 grid grid-cols-3 gap-2 text-center"><Card className="gap-0 p-3"><p className="text-2xl font-bold">{toBn(todo.length)}</p><p className="text-xs text-muted-foreground">বাকি</p></Card><Card className="gap-0 p-3"><p className="text-2xl font-bold">{toBn(done.length)}</p><p className="text-xs text-muted-foreground">শেষ</p></Card><Card className="gap-0 p-3"><p className="text-xl font-bold">{taka(cash)}</p><p className="text-xs text-muted-foreground">ক্যাশ জমা</p></Card></div>
        <div className="flex flex-col gap-3">
          {[...todo, ...done].map((o) => {
            const fin = ["delivered", "partial", "failed"].includes(o.status);
            return (
              <Card key={o.id} className={`flex flex-col gap-2 p-4 ${fin ? "opacity-70" : ""}`}>
                <div className="flex items-center gap-2"><b>#{toBn(o.id.replace("AR-", ""))}</b><span className="text-sm text-muted-foreground">{o.slotLabel}</span><span className="ml-auto"><PayBadge status={o.payStatus} /></span></div>
                <p className="flex items-start gap-1.5 text-[15px]"><MapPin size={16} className="mt-1 shrink-0 text-primary" /><span><b>{o.addr.areaName}</b> · {o.addr.line}<br /><span className="text-lg font-bold">{o.addr.landmark}</span>{o.addr.note && <><br /><span className="text-muted-foreground">নোট: {o.addr.note}</span></>}</span></p>
                {o.note && <p className="rounded-lg bg-soft-amber p-2 text-sm font-semibold text-amber-ink">গ্রাহকের নোট: {o.note}</p>}
                <p className="text-sm text-muted-foreground">{activeItems(o).map((i) => `${i.name}×${fmtNum(i.qty)}`).join(", ")}</p>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-primary">{PAY_NAME[(o.payClaim?.method ?? o.payMethod) as keyof typeof PAY_NAME] ?? o.payMethod} {taka(o.finalTotal ?? o.totalEst)}</span>
                  <Button size="sm" variant="outline" asChild className="ml-auto"><a href={`tel:${o.addr.phone}`}><Phone size={14} />{toBn(o.addr.phone)}</a></Button>
                </div>
                {!fin ? <DoorFlow id={o.id} /> : o.status === "failed" ? <Badge variant="sale" className="w-fit">ব্যর্থ — {o.failReason}</Badge> : o.payStatus === "pending" ? <div className="flex flex-wrap items-center gap-2">{o.payClaim && <p className="w-full text-sm font-semibold text-success">গ্রাহক {PAY_NAME[o.payClaim.method]} {o.payClaim.method === "cash" ? "বাছাই করেছেন" : `পাঠিয়েছেন (${o.payClaim.txn})`}</p>}<Button size="sm" onClick={() => { clearPayment(o.id); toast.success("পেমেন্ট ক্লিয়ার"); }}>পেমেন্ট ক্লিয়ার</Button></div> : <p className="flex items-center gap-2 rounded-lg bg-soft-green p-3 text-sm font-bold text-success"><CheckCircle2 size={18} />পেমেন্ট ক্লিয়ার — আপনি যেতে পারেন</p>}
              </Card>
            );
          })}
          {mine.length === 0 && <p className="py-12 text-center text-muted-foreground">আজ আপনার কোনো ডেলিভারি নেই।</p>}
        </div>
      </div>
    </Guard>
  );
}
