import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, HelpCircle, Home, Minus, PackageCheck, Phone, Plus, ShoppingBasket, Truck } from "lucide-react";
import { FadeImg } from "@/components/FadeImg";
import { productImage } from "@/lib/productImage";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Pick } from "@/components/Pick";
import { ArrivalPay } from "@/components/ArrivalPay";
import { ComplaintBadge, PayBadge, StatusBadge } from "@/components/StatusBadge";
import { submitComplaint, userCancelOrder, userEditOrder } from "@/lib/actions";
import { useCustomer } from "@/lib/hooks";
import { PAY_METHOD_LABEL, TRACK_LABEL, canUserEdit, effStatus, orderSubtotal, trackIndex } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtTime, fmtHM } from "@/lib/time";
import { cn, fmtNum, taka, toBn } from "@/lib/utils";

const STEP_ICONS = [Check, ShoppingBasket, PackageCheck, Truck, Home];
const CANCEL = ["ভুল অর্ডার", "পরিবর্তন করতে চাই", "বাসায় থাকব না", "অন্যান্য"];
const REASONS = ["পচা", "মান কম", "কম ওজন", "পাওয়া যায়নি", "অন্যান্য"];

function ComplaintDialog({ orderId }: { orderId: string }) {
  const db = useDb();
  const o = db.orders.find((x) => x.id === orderId)!;
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ productId: "", reason: "", note: "", hasPhoto: false });
  const [err, setErr] = useState("");
  const send = () => {
    if (!f.productId || !f.reason) return setErr("পণ্য ও সমস্যা বাছাই করুন");
    const r = submitComplaint({ orderId, ...f });
    if (!r.ok) return setErr(r.error);
    toast.success("অভিযোগ জমা হয়েছে। আমরা শীঘ্রই জানাব।"); setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline">অভিযোগ করুন</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>অভিযোগ</DialogTitle><DialogDescription>পৌঁছানোর পর {toBn(db.settings.complaintWindowMin)} মিনিটের মধ্যে জানাতে হবে।</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-3">
          <Field label="কোন পণ্য"><Pick value={f.productId} onChange={(v) => setF({ ...f, productId: v })} placeholder="পণ্য বাছাই" options={o.items.map((i) => ({ value: i.productId, label: i.name }))} /></Field>
          <Field label="কী সমস্যা"><Pick value={f.reason} onChange={(v) => setF({ ...f, reason: v })} placeholder="সমস্যা বাছাই" options={REASONS.map((x) => ({ value: x, label: x }))} /></Field>
          <Field label="বিবরণ (ঐচ্ছিক)"><Textarea rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          <Field label="ছবি (ঐচ্ছিক)"><Input type="file" accept="image/*" onChange={(e) => setF({ ...f, hasPhoto: !!e.target.files?.length })} /></Field>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <Button onClick={send}>জমা দিন</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const db = useDb();
  const user = useCustomer();
  const [edit, setEdit] = useState<Record<string, number> | null>(null);
  const [reason, setReason] = useState(CANCEL[0]);
  const o = db.orders.find((x) => x.id === id && x.userPhone === user?.phone);
  if (!o) return <main className="px-6 py-20 text-center"><p className="mb-4">অর্ডার পাওয়া যায়নি।</p><Button asChild><Link to="/orders">আমার অর্ডার</Link></Button></main>;
  const s = db.settings;
  const st = effStatus(o, s);
  const editable = canUserEdit(o, s);
  const idx = trackIndex(st);
  const rider = db.users.find((u) => u.phone === o.riderPhone);
  const missing = o.items.filter((i) => i.status === "unavailable");
  const complaints = db.complaints.filter((c) => c.orderId === o.id);
  const withinWindow = ["delivered", "partial"].includes(o.status) && (!o.deliveredAt || Date.now() - o.deliveredAt <= s.complaintWindowMin * 60000);
  const saveEdit = () => {
    const r = userEditOrder(o.id, Object.entries(edit!).map(([productId, qty]) => ({ productId, qty })));
    if (!r.ok) return toast.error(r.error);
    toast.success("অর্ডার আপডেট হয়েছে"); setEdit(null);
  };
  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[360px_1fr]">
      <div className="flex flex-col gap-3 lg:col-span-2">
        <Breadcrumbs items={[{ label: "আমার অর্ডার", to: "/orders" }, { label: `#${toBn(o.id.replace("AR-", ""))}` }]} />
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-xl font-bold text-primary sm:text-2xl">অর্ডার #{toBn(o.id.replace("AR-", ""))}</h1><StatusBadge order={o} forUser /><PayBadge status={o.payStatus} /></div>
      </div>

      {["placed", "locked", "sourcing", "packing", "out", "delivered", "partial"].includes(o.status) && o.payStatus === "pending" && <div className="lg:col-span-2"><ArrivalPay o={o} /></div>}

      <div className="lg:col-span-2">
        {o.status === "cancelled" ? (
          <Alert><AlertTitle>অর্ডার বাতিল হয়েছে</AlertTitle><AlertDescription>কারণ: {o.cancelReason}</AlertDescription></Alert>
        ) : o.status === "failed" ? (
          <Alert variant="destructive"><AlertTitle>ডেলিভারি সম্ভব হয়নি</AlertTitle><AlertDescription>কারণ: {o.failReason}। আমাদের টিম আপনার সাথে যোগাযোগ করবে।</AlertDescription></Alert>
        ) : (
          <div className="flex flex-col gap-5 px-1">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">{TRACK_LABEL[idx]}</h2>
              <p className="mt-1.5 text-base text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel}</p>
            </div>
            <ol className="relative flex items-start justify-between pb-1" aria-label="অর্ডারের ধাপ">
              <span aria-hidden className="absolute left-7 right-7 top-7 -translate-y-px border-t-2 border-dashed border-muted-foreground/30" />
              <span aria-hidden className="absolute left-7 top-7 -translate-y-px border-t-2 border-dashed border-primary/60 transition-all" style={{ width: `calc((100% - 56px) * ${idx / (TRACK_LABEL.length - 1)})` }} />
              {TRACK_LABEL.map((l, i) => {
                const Icon = STEP_ICONS[i];
                return (
                  <li key={l} aria-current={i === idx ? "step" : undefined} className="relative z-10 flex w-14 flex-col items-center gap-2.5">
                    <span className={cn("grid size-14 place-items-center rounded-full", i < idx ? "bg-primary text-white" : i === idx ? "step-pulse bg-[#BFEAC7] text-[#0B6B0B] dark:bg-[#1F4A2A] dark:text-[#7BE08A]" : "bg-btn-soft text-muted-foreground")}><Icon size={26} /></span>
                    <span className={cn("w-max whitespace-nowrap text-center text-xs font-semibold leading-tight sm:text-base", i < idx ? "font-bold text-primary" : i === idx ? "font-bold text-primary" : "text-muted-foreground")}>{l}</span>
                  </li>
                );
              })}
            </ol>
            {st === "out" && <p className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary p-3 text-sm font-semibold"><Phone size={16} />রাইডার: {rider?.name ?? "—"} · <a href={`tel:${rider?.phone ?? s.supportPhone}`} className="underline">{toBn(rider?.phone ?? s.supportPhone)}</a></p>}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <Card><CardContent className="flex flex-col gap-1 text-[15px]">
          <CardTitle className="mb-1 text-xl font-bold">ডেলিভারির বিবরণ</CardTitle>
          <p>{o.addr.areaName} · {o.addr.line}</p>
          <p className="text-muted-foreground">{o.addr.landmark}{o.addr.note && ` · ${o.addr.note}`}</p>
          <p className="text-muted-foreground">যোগাযোগ: {toBn(o.addr.phone)}</p>
          {o.note && <p className="text-muted-foreground">নোট: {o.note}</p>}
        </CardContent></Card>

        <Card><CardContent className="flex flex-col gap-1 text-[15px]">
          <CardTitle className="mb-1 text-xl font-bold">পেমেন্ট</CardTitle>
          <p>{PAY_METHOD_LABEL[o.payMethod]}{o.payStatus === "pending" && o.status !== "cancelled" && (["delivered", "partial"].includes(o.status) ? " — পেমেন্ট বাকি" : " — রাইডার পৌঁছালে পরিশোধ করবেন")}</p>
          {o.payStatus === "pending" && (o.payMethod === "bkash" || o.payMethod === "nagad") && <p className="text-muted-foreground">Send Money নম্বর: <b className="text-foreground">{toBn(o.payMethod === "nagad" ? s.nagadNumber : s.bkashNumber)}</b></p>}
          <p className="text-muted-foreground">{o.finalTotal ? "চূড়ান্ত মোট" : "আনুমানিক মোট"}: {o.finalTotal ? taka(o.finalTotal) : `~${taka(Math.round(orderSubtotal(o) + o.deliveryCharge))}`}</p>
        </CardContent></Card>

        <Card><CardContent className="flex flex-col gap-2">
          <CardTitle className="flex items-center gap-2 text-xl font-bold"><HelpCircle size={20} />সাহায্য লাগবে?</CardTitle>
          <p className="text-sm text-muted-foreground">অর্ডার নিয়ে কথা বলতে আমাদের কল করুন।</p>
          <a href={`tel:${s.supportPhone}`} className="flex w-fit items-center gap-2 font-semibold text-primary"><Phone size={16} />{toBn(s.supportPhone)}</a>
          <p className="text-sm text-muted-foreground">অর্ডার আইডি: {o.id}</p>
        </CardContent></Card>
      </div>

      <div className="flex flex-col gap-4">
        {missing.length > 0 && <Alert className="border-warning bg-warning-soft"><AlertTitle>কিছু সবজি বাজারে পাওয়া যায়নি</AlertTitle><AlertDescription>{missing.map((i) => i.name).join(", ")} — {s.outOfStockPolicy === "cancel" ? "অর্ডার বাতিল হতে পারে" : s.outOfStockPolicy === "ask" ? "আপনার অনুমতি নিয়ে বদল করা হবে" : s.outOfStockPolicy === "auto" ? "বিকল্প সবজি দেওয়া হবে" : "বাকি সবজি ডেলিভারি হবে, এগুলোর দাম নেওয়া হবে না"}।</AlertDescription></Alert>}

        <Card><CardContent className="flex flex-col gap-3">
          <CardTitle className="text-xl font-bold">সবজির তালিকা ({fmtNum(o.items.length)})</CardTitle>
          {o.items.map((i) => {
            const q = edit ? edit[i.productId] ?? 0 : i.qty;
            const gone = i.status === "unavailable" || i.status === "cancelled" || (edit && q === 0);
            return (
              <div key={i.productId} className={cn("flex items-center gap-3 rounded-xl border p-3 text-[15px] sm:gap-4", gone && "opacity-60")}>
                <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">{productImage(i.productId) ? <FadeImg src={productImage(i.productId)} alt="" className={cn("size-full object-cover", gone && "grayscale")} /> : null}</span>
                <div className="min-w-0 flex-1">
                  <p className={cn("font-semibold", gone && "line-through")}>{i.name}{i.status === "unavailable" && <Badge variant="muted" className="ml-2 align-middle">পাওয়া যায়নি</Badge>}</p>
                  <p className="text-sm text-muted-foreground">{i.unit}</p>
                </div>
                {edit ? <div className="flex items-center rounded-full bg-btn-soft">
                  <button type="button" aria-label="কমান" className="grid size-9 place-items-center rounded-full hover:bg-btn-soft-hover" onClick={() => setEdit({ ...edit, [i.productId]: Math.max(0, q - 1) })}><Minus size={14} /></button>
                  <span className="min-w-6 text-center font-bold">{fmtNum(q)}</span>
                  <button type="button" aria-label="বাড়ান" className="grid size-9 place-items-center rounded-full hover:bg-btn-soft-hover" onClick={() => setEdit({ ...edit, [i.productId]: q + 1 })}><Plus size={14} /></button></div>
                  : <span className="grid h-10 min-w-10 place-items-center rounded-lg border px-2 font-bold">{fmtNum(i.qty)}</span>}
                <span className="w-20 text-right font-semibold">{i.actualPrice && o.status !== "placed" ? taka(i.actualPrice * i.qty) : `~${taka(i.orderPrice * q)}`}</span>
              </div>
            );
          })}
          <hr />
          {o.discount ? <div className="flex justify-between text-success"><span>ছাড় ({o.coupon})</span><span>−{taka(o.discount)}</span></div> : null}
          <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{taka(o.deliveryCharge)}</span></div>
          <div className="flex justify-between text-lg font-bold text-primary"><span>{o.finalTotal ? "চূড়ান্ত মোট" : "আনুমানিক মোট"}</span><span>{o.finalTotal ? taka(o.finalTotal) : `~${taka(Math.round(orderSubtotal(o) + o.deliveryCharge))}`}</span></div>
          <div className="flex flex-wrap gap-2 pt-1">
            {editable && !edit && <Button variant="outline" onClick={() => setEdit(Object.fromEntries(o.items.map((i) => [i.productId, i.qty])))}>পরিমাণ বদলান</Button>}
            {edit && <><Button onClick={saveEdit}>সংরক্ষণ</Button><Button variant="ghost" onClick={() => setEdit(null)}>বাতিল</Button></>}
            {editable && !edit && (
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="destructive">অর্ডার বাতিল</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>অর্ডার বাতিল করবেন?</AlertDialogTitle><AlertDialogDescription>বাতিলের কারণ বাছাই করুন।</AlertDialogDescription></AlertDialogHeader>
                  <Pick value={reason} onChange={setReason} options={CANCEL.map((x) => ({ value: x, label: x }))} />
                  <AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={() => { const r = userCancelOrder(o.id, reason); r.ok ? toast.success("অর্ডার বাতিল হয়েছে") : toast.error(r.error); }}>হ্যাঁ, বাতিল</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {!editable && !edit && ["placed", "locked", "sourcing", "packing"].includes(o.status) && <Button variant="outline" asChild><a href={`tel:${s.supportPhone}`}><Phone size={16} />সাপোর্টে যোগাযোগ ({fmtHM(s.cutoff)}-এর পর বদল শুধু সাপোর্টে)</a></Button>}
            {withinWindow && !edit && <ComplaintDialog orderId={o.id} />}
          </div>
        </CardContent></Card>

        {complaints.length > 0 && <Card><CardContent className="flex flex-col gap-2"><CardTitle>আপনার অভিযোগ</CardTitle>{complaints.map((c) => <div key={c.id} className="flex items-center justify-between text-sm"><span>{c.productName} — {c.reason}</span><ComplaintBadge status={c.status}>{({ open: "গৃহীত", refund_requested: "যাচাই চলছে", approved: "অনুমোদিত", refunded: `রিফান্ড সম্পন্ন (${taka(c.amount)})`, adjusted: "পরের অর্ডারে সমন্বয়", rejected: "প্রত্যাখ্যাত" } as const)[c.status]}</ComplaintBadge></div>)}</CardContent></Card>}

        <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">অর্ডারের ইতিহাস</summary><ul className="mt-2 flex flex-col gap-1">{o.history.map((h, i) => <li key={i}>{fmtTime(h.at)} — {h.text}</li>)}</ul></details>
      </div>
    </main>
  );
}
