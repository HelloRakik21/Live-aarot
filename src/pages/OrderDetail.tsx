import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Copy, HelpCircle, Home, MessageSquareWarning, Minus, PackageCheck, Phone, Plus, ShoppingBasket, Truck } from "lucide-react";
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
import { FeedbackPopup } from "@/components/FeedbackPopup";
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
      <DialogTrigger asChild><Button variant="outline" className="h-10 rounded-xl"><MessageSquareWarning size={16} />কোনো সমস্যা? অভিযোগ করুন</Button></DialogTrigger>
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
  const supportOnly = !editable && !edit && ["placed", "locked", "sourcing", "packing"].includes(o.status);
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
  const sub = orderSubtotal(o, !!o.finalTotal);
  const total = o.finalTotal ?? Math.max(0, Math.round(orderSubtotal(o) - (o.discount ?? 0) + o.deliveryCharge));
  // Delivered and the payment is cleared: nothing is pending any more, so the last step stops pulsing and shows as done.
  const finished = ["delivered", "partial"].includes(o.status) && o.payStatus !== "pending";
  const cur = finished ? TRACK_LABEL.length : idx;
  const paidNow = o.payStatus !== "pending" && o.payStatus !== "failed";
  const payNote = o.payClaim && !paidNow ? `${o.payClaim.method === "cash" ? "ক্যাশ" : o.payClaim.method === "nagad" ? "নগদ" : "bKash"} · নিশ্চিত হচ্ছে` : PAY_METHOD_LABEL[o.payMethod];
  const Row = ({ l, v, cls }: { l: string; v: string; cls?: string }) => <div className={cn("flex items-center justify-between border-b border-dotted py-3 last:border-0", cls)}><span>{l}</span><span>{v}</span></div>;
  return (
    <main className="mx-auto grid max-w-5xl gap-x-8 gap-y-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-3 lg:col-span-2">
        <Breadcrumbs items={[{ label: "আমার অর্ডার", to: "/orders" }, { label: `#${toBn(o.id.replace("AR-", ""))}` }]} />
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-xl font-bold text-primary sm:text-2xl">অর্ডার #{toBn(o.id.replace("AR-", ""))}</h1><StatusBadge order={o} forUser /><PayBadge status={o.payStatus} /></div>
      </div>


      <div className="flex min-w-0 flex-col gap-6">
        {o.status === "cancelled" && <Alert><AlertTitle>অর্ডার বাতিল হয়েছে</AlertTitle><AlertDescription>কারণ: {o.cancelReason}</AlertDescription></Alert>}
        {o.status === "failed" && <Alert variant="destructive"><AlertTitle>ডেলিভারি সম্ভব হয়নি</AlertTitle><AlertDescription>কারণ: {o.failReason}। আমাদের টিম আপনার সাথে যোগাযোগ করবে।</AlertDescription></Alert>}
        {missing.length > 0 && <Alert className="border-warning bg-warning-soft"><AlertTitle>কিছু সবজি বাজারে পাওয়া যায়নি</AlertTitle><AlertDescription>{missing.map((i) => i.name).join(", ")} — {s.outOfStockPolicy === "cancel" ? "অর্ডার বাতিল হতে পারে" : s.outOfStockPolicy === "ask" ? "আপনার অনুমতি নিয়ে বদল করা হবে" : s.outOfStockPolicy === "auto" ? "বিকল্প সবজি দেওয়া হবে" : "বাকি সবজি ডেলিভারি হবে, এগুলোর দাম নেওয়া হবে না"}।</AlertDescription></Alert>}


        <section className="overflow-hidden rounded-2xl border bg-card">
          <h2 className="border-b bg-muted/60 px-5 py-4 text-lg font-bold">মূল্য</h2>
          <div className="px-5 text-[15px]">
            <Row l="সবজির মোট" v={o.finalTotal ? taka(sub) : `~${taka(sub)}`} />
            {o.discount ? <Row l={`ছাড় (${o.coupon})`} v={`−${taka(o.discount)}`} cls="text-success" /> : null}
            <Row l="ডেলিভারি চার্জ" v={o.deliveryCharge ? taka(o.deliveryCharge) : "ফ্রি"} />
            <Row l={o.finalTotal ? "চূড়ান্ত মোট" : "আনুমানিক মোট"} v={o.finalTotal ? taka(total) : `~${taka(total)}`} cls="py-4 text-lg font-bold" />
          </div>
        </section>

        {["placed", "locked", "sourcing", "packing", "out", "delivered", "partial"].includes(o.status) && o.payStatus === "pending" && <ArrivalPay o={o} />}

        {complaints.length > 0 && <Card><CardContent className="flex flex-col gap-2"><CardTitle className="text-xl font-bold">আপনার অভিযোগ</CardTitle>{complaints.map((c) => <div key={c.id} className="flex items-center justify-between text-sm"><span>{c.productName} — {c.reason}</span><ComplaintBadge status={c.status}>{({ open: "গৃহীত", refund_requested: "যাচাই চলছে", approved: "অনুমোদিত", refunded: `রিফান্ড সম্পন্ন (${taka(c.amount)})`, adjusted: "পরের অর্ডারে সমন্বয়", rejected: "প্রত্যাখ্যাত" } as const)[c.status]}</ComplaintBadge></div>)}</CardContent></Card>}

        <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">অর্ডারের ইতিহাস</summary><ul className="mt-2 flex flex-col gap-1">{o.history.map((h, i) => <li key={i}>{fmtTime(h.at)} — {h.text}</li>)}</ul></details>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 text-[15px]">
          {o.status !== "cancelled" && o.status !== "failed" && (
            <div className="flex flex-col gap-4 border-b pb-4">
              <div>
                <h2 className="text-xl font-bold">{TRACK_LABEL[idx]}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel}</p>
              </div>
              <ol className="relative flex items-start justify-between" aria-label="অর্ডারের ধাপ">
                <span aria-hidden className="absolute left-5 right-5 top-5 -translate-y-px border-t-2 border-dashed border-muted-foreground/30" />
                <span aria-hidden className="absolute left-5 top-5 -translate-y-px border-t-2 border-dashed border-primary/35 transition-all" style={{ width: `calc((100% - 40px) * ${idx / (TRACK_LABEL.length - 1)})` }} />
                {TRACK_LABEL.map((l, i) => {
                  const Icon = STEP_ICONS[i];
                  return (
                    <li key={l} aria-current={i === cur ? "step" : undefined} className="relative z-10 flex w-10 flex-col items-center gap-1.5">
                      <span className={cn("grid size-10 place-items-center rounded-full", i < cur ? "bg-soft-green text-primary" : i === cur ? "step-pulse bg-amber-100 text-amber-600 ring-2 ring-amber-400/60 dark:bg-amber-500/20 dark:text-amber-400" : "bg-muted text-muted-foreground")}><Icon size={18} /></span>
                      <span className={cn("w-12 text-center text-[10px] font-semibold leading-tight", i === cur || (finished && i === idx) ? "font-bold text-foreground" : "text-muted-foreground")}>{l}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          {rider && <div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-soft-green text-lg font-bold text-primary">{rider.name.slice(0, 1)}</span><div><p className="font-bold">{rider.name}</p><a href={`tel:${rider.phone}`} className="text-sm text-muted-foreground underline">{toBn(rider.phone)}</a></div></div>}
          <div><h3 className="font-bold">ঠিকানা</h3><p className="mt-1 text-muted-foreground">{o.addr.areaName} · {o.addr.line}</p><p className="text-muted-foreground">{o.addr.landmark}{o.addr.note && ` · ${o.addr.note}`}</p></div>
          <div><h3 className="font-bold">যোগাযোগ</h3><p className="mt-1 text-muted-foreground">{toBn(o.addr.phone)}</p></div>
          {o.note && <div><h3 className="font-bold">নোট</h3><p className="mt-1 text-muted-foreground">{o.note}</p></div>}
          <div><h3 className="font-bold">সবজি</h3><p className="mt-1 text-muted-foreground">{fmtNum(o.items.length)} ধরন</p></div>
        </section>
        <Card className="py-4"><CardContent className="flex flex-col gap-3 px-4">
          <CardTitle className="text-lg font-bold">সবজির তালিকা ({fmtNum(o.items.length)})</CardTitle>
          {o.items.map((i) => {
            const q = edit ? edit[i.productId] ?? 0 : i.qty;
            const gone = i.status === "unavailable" || i.status === "cancelled" || (edit && q === 0);
            return (
              <div key={i.productId} className={cn("flex items-center gap-2.5 rounded-xl border p-2.5 text-sm", gone && "opacity-60")}>
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">{productImage(i.productId) ? <FadeImg src={productImage(i.productId)} alt="" className={cn("size-full object-cover", gone && "grayscale")} /> : null}</span>
                <div className="min-w-0 flex-1">
                  <p className={cn("font-semibold", gone && "line-through")}>{i.name}{i.status === "unavailable" && <Badge variant="muted" className="ml-2 align-middle">পাওয়া যায়নি</Badge>}</p>
                  <p className="text-xs text-muted-foreground">{edit ? i.unit : `${i.unit} × ${fmtNum(i.qty)}`}</p>
                </div>
                {edit ? <div className="flex items-center rounded-full bg-btn-soft">
                  <button type="button" aria-label="কমান" className="grid size-9 place-items-center rounded-full hover:bg-btn-soft-hover" onClick={() => setEdit({ ...edit, [i.productId]: Math.max(0, q - 1) })}><Minus size={14} /></button>
                  <span className="min-w-6 text-center font-bold">{fmtNum(q)}</span>
                  <button type="button" aria-label="বাড়ান" className="grid size-9 place-items-center rounded-full hover:bg-btn-soft-hover" onClick={() => setEdit({ ...edit, [i.productId]: q + 1 })}><Plus size={14} /></button></div>
                  : null}
                <span className="text-right font-semibold">{i.actualPrice && o.status !== "placed" ? taka(i.actualPrice * i.qty) : `~${taka(i.orderPrice * q)}`}</span>
              </div>
            );
          })}
          <div className="flex flex-col gap-2 pt-1 empty:hidden [&>a]:w-full [&>button]:w-full">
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
            {withinWindow && !edit && <ComplaintDialog orderId={o.id} />}
          </div>
        </CardContent></Card>
        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
          <div>
            <h3 className="flex items-center gap-2 font-bold"><HelpCircle size={18} />সাহায্য লাগবে?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {supportOnly
                ? `${fmtHM(s.cutoff)}-এর পর অর্ডার বদলাতে সাপোর্টে কল করুন।`
                : "অর্ডার নিয়ে কোনো প্রশ্ন বা সমস্যা হলে আমাদের কল করুন।"}{" "}
              কল করার সময় অর্ডার নম্বরটি বলবেন।
            </p>
          </div>
          <Button asChild variant="outline" className="h-auto min-h-11 w-full justify-center whitespace-normal rounded-xl px-3 py-2 text-center font-bold text-primary"><a href={`tel:${s.supportPhone}`}><Phone size={16} className="shrink-0" /><span>কল করুন · <span className="whitespace-nowrap">{toBn(s.supportPhone)}</span></span></a></Button>
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(o.id); toast.success("অর্ডার নম্বর কপি হয়েছে"); }} className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm hover:bg-accent">
            <span className="text-muted-foreground">অর্ডার নম্বর</span>
            <span className="flex items-center gap-1.5 font-bold">{o.id}<Copy size={13} className="text-muted-foreground" /></span>
          </button>
        </section>
      </aside>
      <FeedbackPopup o={o} />
    </main>
  );
}
