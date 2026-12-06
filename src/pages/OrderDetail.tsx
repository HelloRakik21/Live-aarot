import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Minus, Phone, Plus } from "lucide-react";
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
import { PayBadge, StatusBadge } from "@/components/StatusBadge";
import { submitComplaint, userCancelOrder, userEditOrder } from "@/lib/actions";
import { useCustomer } from "@/lib/hooks";
import { PAY_METHOD_LABEL, TRACK_LABEL, canUserEdit, effStatus, orderSubtotal, trackIndex } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtTime, fmtHM } from "@/lib/time";
import { cn, fmtNum, taka, toBn } from "@/lib/utils";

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
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
      <Breadcrumbs items={[{ label: "আমার অর্ডার", to: "/orders" }, { label: `#${toBn(o.id.replace("AR-", ""))}` }]} />
      <div className="flex flex-wrap items-center gap-2"><h1 className="text-xl font-bold text-primary sm:text-2xl">অর্ডার #{toBn(o.id.replace("AR-", ""))}</h1><StatusBadge order={o} forUser /><PayBadge status={o.payStatus} /></div>

      {o.status === "cancelled" ? (
        <Alert><AlertTitle>অর্ডার বাতিল হয়েছে</AlertTitle><AlertDescription>কারণ: {o.cancelReason}</AlertDescription></Alert>
      ) : o.status === "failed" ? (
        <Alert variant="destructive"><AlertTitle>ডেলিভারি সম্ভব হয়নি</AlertTitle><AlertDescription>কারণ: {o.failReason}। আমাদের টিম আপনার সাথে যোগাযোগ করবে।</AlertDescription></Alert>
      ) : (
        <Card><CardContent>
          <ol className="grid grid-cols-5 gap-1 text-center text-xs sm:text-sm">
            {TRACK_LABEL.map((l, i) => (
              <li key={l} className={cn("flex flex-col items-center gap-1.5", i <= idx ? "font-bold text-primary" : "text-muted-foreground")}>
                <span className={cn("grid h-8 w-8 place-items-center rounded-full border-2", i <= idx ? "border-primary bg-primary text-white" : "bg-card")}>{i <= idx ? <Check size={16} /> : toBn(i + 1)}</span>{l}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-center text-sm text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel}</p>
          {st === "out" && <p className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-secondary p-3 font-semibold"><Phone size={16} />রাইডার: {rider?.name ?? "—"} · <a href={`tel:${rider?.phone ?? s.supportPhone}`} className="underline">{toBn(rider?.phone ?? s.supportPhone)}</a></p>}
        </CardContent></Card>
      )}

      {missing.length > 0 && <Alert className="border-warning bg-warning-soft"><AlertTitle>কিছু সবজি বাজারে পাওয়া যায়নি</AlertTitle><AlertDescription>{missing.map((i) => i.name).join(", ")} — {s.outOfStockPolicy === "cancel" ? "অর্ডার বাতিল হতে পারে" : s.outOfStockPolicy === "ask" ? "আপনার অনুমতি নিয়ে বদল করা হবে" : s.outOfStockPolicy === "auto" ? "বিকল্প সবজি দেওয়া হবে" : "বাকি সবজি ডেলিভারি হবে, এগুলোর দাম নেওয়া হবে না"}।</AlertDescription></Alert>}

      <Card><CardContent className="flex flex-col gap-3">
        <CardTitle>সবজির তালিকা</CardTitle>
        {o.items.map((i) => {
          const q = edit ? edit[i.productId] ?? 0 : i.qty;
          return (
            <div key={i.productId} className={cn("flex items-center gap-3 text-[15px]", (i.status === "unavailable" || i.status === "cancelled" || (edit && q === 0)) && "text-muted-foreground line-through")}>
              <span className="flex-1">{i.name} <span className="text-xs text-muted-foreground">({i.unit})</span>{i.status === "unavailable" && <Badge variant="muted" className="ml-2 no-underline">পাওয়া যায়নি</Badge>}</span>
              {edit ? <div className="flex items-center gap-1 rounded-lg bg-secondary p-0.5">
                <Button size="sm" variant="ghost" className="h-8 w-8 px-0" onClick={() => setEdit({ ...edit, [i.productId]: Math.max(0, q - 1) })}><Minus size={14} /></Button>
                <span className="min-w-6 text-center font-bold">{fmtNum(q)}</span>
                <Button size="sm" variant="ghost" className="h-8 w-8 px-0" onClick={() => setEdit({ ...edit, [i.productId]: q + 1 })}><Plus size={14} /></Button></div> : <span>× {fmtNum(i.qty)}</span>}
              <span className="w-24 text-right">{i.actualPrice && o.status !== "placed" ? taka(i.actualPrice * i.qty) : `~${taka(i.orderPrice * q)}`}</span>
            </div>
          );
        })}
        <hr />
        <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{taka(o.deliveryCharge)}</span></div>
        <div className="flex justify-between text-lg font-bold text-primary"><span>{o.finalTotal ? "চূড়ান্ত মোট" : "আনুমানিক মোট"}</span><span>{o.finalTotal ? taka(o.finalTotal) : `~${taka(Math.round(orderSubtotal(o) + o.deliveryCharge))}`}</span></div>
        <p className="text-sm text-muted-foreground">{PAY_METHOD_LABEL[o.payMethod]}{o.payStatus === "pending" && o.status !== "cancelled" && " — হাতে পেয়ে পরিশোধ করবেন"}</p>
      </CardContent></Card>

      <Card><CardContent className="flex flex-col gap-1 text-[15px]">
        <CardTitle className="mb-1">ঠিকানা</CardTitle>
        <p>{o.addr.areaName} · {o.addr.line}</p><p className="text-muted-foreground">{o.addr.landmark}{o.addr.note && ` · ${o.addr.note}`}</p><p className="text-muted-foreground">যোগাযোগ: {toBn(o.addr.phone)}</p>
      </CardContent></Card>

      <div className="flex flex-wrap gap-2">
        {editable && !edit && <Button variant="outline" onClick={() => setEdit(Object.fromEntries(o.items.map((i) => [i.productId, i.qty])))}>পরিমাণ বদলান</Button>}
        {edit && <><Button onClick={saveEdit}>সংরক্ষণ</Button><Button variant="ghost" onClick={() => setEdit(null)}>বাতিল</Button></>}
        {editable && (
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="destructive">অর্ডার বাতিল</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>অর্ডার বাতিল করবেন?</AlertDialogTitle><AlertDialogDescription>বাতিলের কারণ বাছাই করুন।</AlertDialogDescription></AlertDialogHeader>
              <Pick value={reason} onChange={setReason} options={CANCEL.map((x) => ({ value: x, label: x }))} />
              <AlertDialogFooter><AlertDialogCancel>না</AlertDialogCancel><AlertDialogAction onClick={() => { const r = userCancelOrder(o.id, reason); r.ok ? toast.success("অর্ডার বাতিল হয়েছে") : toast.error(r.error); }}>হ্যাঁ, বাতিল</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        {!editable && ["placed", "locked", "sourcing", "packing"].includes(o.status) && <Button variant="outline" asChild><a href={`tel:${s.supportPhone}`}><Phone size={16} />সাপোর্টে যোগাযোগ ({fmtHM(s.cutoff)}-এর পর বদল শুধু সাপোর্টে)</a></Button>}
        {withinWindow && <ComplaintDialog orderId={o.id} />}
      </div>

      {complaints.length > 0 && <Card><CardContent className="flex flex-col gap-2"><CardTitle>আপনার অভিযোগ</CardTitle>{complaints.map((c) => <div key={c.id} className="flex items-center justify-between text-sm"><span>{c.productName} — {c.reason}</span><Badge variant={c.status === "refunded" || c.status === "adjusted" ? "organic" : c.status === "rejected" ? "muted" : "warning"}>{({ open: "গৃহীত", refund_requested: "যাচাই চলছে", approved: "অনুমোদিত", refunded: `রিফান্ড সম্পন্ন (${taka(c.amount)})`, adjusted: "পরের অর্ডারে সমন্বয়", rejected: "প্রত্যাখ্যাত" } as const)[c.status]}</Badge></div>)}</CardContent></Card>}

      <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">অর্ডারের ইতিহাস</summary><ul className="mt-2 flex flex-col gap-1">{o.history.map((h, i) => <li key={i}>{fmtTime(h.at)} — {h.text}</li>)}</ul></details>
    </main>
  );
}
