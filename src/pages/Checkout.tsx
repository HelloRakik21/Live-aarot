import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FadeImg } from "@/components/FadeImg";
import payBkash from "@/assets/pay-bkash.png";
import payNagad from "@/assets/pay-nagad.png";
import { productImage } from "@/lib/productImage";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SlideCommit } from "@/components/slide-commit";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AddressActions } from "@/components/AddressActions";
import { AddressDialog } from "@/components/AddressDialog";
import { WhatsAppField } from "@/components/WhatsAppField";
import { LoginForm } from "@/components/LoginForm";
import { PriceChangeAlert } from "@/components/CartPanel";
import { placeOrder, track } from "@/lib/actions";
import { useCart, useCustomer, useOrdering } from "@/lib/hooks";
import { PAY_METHOD_LABEL } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtHM } from "@/lib/time";
import { cn, fmtNum, taka, toBn, uid } from "@/lib/utils";

const PAY_LOGO: Record<string, string> = { bkash: payBkash, nagad: payNagad };

function Opt({ value, children, active }: { value: string; children: React.ReactNode; active: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-4", active ? "border-foreground bg-card font-bold ring-1 ring-foreground" : "bg-card hover:bg-accent")}>
      <RadioGroupItem value={value} />{children}
    </label>
  );
}

export default function Checkout() {
  const db = useDb();
  const user = useCustomer();
  const cart = useCart();
  const ord = useOrdering();
  const nav = useNavigate();
  const s = db.settings;
  const idem = useRef(uid("o"));
  const mine = useMemo(() => db.addresses.filter((a) => a.phone === user?.phone), [db.addresses, user]);
  const [addrId, setAddrId] = useState("");
  const [adding, setAdding] = useState(false);
  const [slotId, setSlotId] = useState("");
  const [pay, setPay] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState("");
  const [err, setErr] = useState("");
  const addr = mine.find((a) => a.id === (addrId || mine[0]?.id));
  const area = db.areas.find((a) => a.id === addr?.areaId);
  const slots = s.slots.filter((x) => x.active && (!s.areaSlots || !x.areaIds.length || (addr && x.areaIds.includes(addr.areaId))));
  const slot = slots.find((x) => x.id === slotId) ?? slots[0];
  const payOpts = (Object.keys(s.payments) as (keyof typeof s.payments)[]).filter((k) => s.payments[k]);
  const payM = pay || payOpts[0];
  const charge = area ? area.charge || s.defaultDeliveryCharge : cart.charge;
  const total = s.roundTotal ? Math.round(cart.subtotal + charge) : cart.subtotal + charge;
  const blocked = !ord.open || cart.below;
  const ready = !!user && !!addr && !!area?.active && !!slot && !!payM && !blocked;

  if (!cart.count && !placed)
    return <main className="mx-auto max-w-xl px-6 py-20 text-center"><p className="mb-6 text-lg">আপনার কার্ট খালি।</p><Button asChild><Link to="/products">সবজি দেখুন</Link></Button></main>;

  // Runs when the slider is committed. Throws on failure so the slider springs back; the success animation plays before we leave.
  const submit = () => {
    if (!ready || busy) throw new Error("not ready");
    setBusy(true); setErr("");
    const r = placeOrder({ addressId: addr!.id, slotId: slot!.id, payMethod: payM, idem: idem.current });
    if (!r.ok) { setErr(r.error); setBusy(false); toast.error(r.error); throw new Error(r.error); }
    setPlaced(r.data.id);
  };
  const SLIDE = <SlideCommit label="স্লাইড করে অর্ডার করুন" doneLabel="অর্ডার হয়েছে" disabled={!placed && (!ready || busy)} onCommit={submit} onDone={() => nav(`/confirmation/${placed}`, { replace: true })} />;

  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_360px]">
      <Breadcrumbs className="lg:col-span-2 -mb-2" items={[{ label: "কার্ট", to: "/cart" }, { label: "চেকআউট" }]} />
      <div className="flex flex-col gap-4">
        <PriceChangeAlert />
        <Card><CardContent className="flex flex-col gap-4">
          <CardTitle className="text-xl font-bold">1. ফোন নম্বর ও OTP</CardTitle>
          {user ? <><p>{toBn(user.phone)} · {user.name} ✓</p><WhatsAppField user={user} /></> : <LoginForm />}
        </CardContent></Card>

        <Card className={cn(!user && "pointer-events-none opacity-50")}><CardContent className="flex flex-col gap-4">
          <CardTitle className="text-xl font-bold">2. ডেলিভারি ঠিকানা</CardTitle>
          {!adding && mine.length > 0 && (
            <RadioGroup value={addr?.id ?? ""} onValueChange={setAddrId} className="gap-2">
              {mine.map((a) => (
                <Opt key={a.id} value={a.id} active={addr?.id === a.id}>
                  <div className="font-normal text-foreground"><p className="font-bold">{a.label} · {db.areas.find((x) => x.id === a.areaId)?.bn}</p><p className="text-sm">{a.line}</p><p className="text-sm text-muted-foreground">{a.landmark}</p></div>
                  <span className="ml-auto flex shrink-0 items-center"><AddressActions a={a} onDeleted={() => addrId === a.id && setAddrId("")} /></span>
                </Opt>
              ))}
            </RadioGroup>
          )}
          {area && !area.active && <Alert variant="destructive"><AlertDescription>এই এলাকায় এখন ডেলিভারি নেই। অন্য ঠিকানা বাছুন।</AlertDescription></Alert>}
          <Button variant="outline" className="w-fit rounded-full" onClick={() => setAdding(true)}><Plus size={16} />{mine.length ? "নতুন ঠিকানা" : "ঠিকানা যোগ করুন"}</Button>
          <AddressDialog open={adding} onOpenChange={setAdding} onSaved={(a) => { setAddrId(a.id); setAdding(false); }} />
        </CardContent></Card>

        <Card className={cn(!user && "pointer-events-none opacity-50")}><CardContent className="flex flex-col gap-3">
          <CardTitle className="text-xl font-bold">3. ডেলিভারি সময়</CardTitle>
          <p className="text-sm text-muted-foreground">ডেলিভারি তারিখ: <b>{fmtDate(ord.deliveryDate)}</b></p>
          <RadioGroup value={slot?.id ?? ""} onValueChange={setSlotId} className="gap-2">{slots.map((x) => <Opt key={x.id} value={x.id} active={slot?.id === x.id}>{x.label}</Opt>)}</RadioGroup>
        </CardContent></Card>

        <Card className={cn(!user && "pointer-events-none opacity-50")}><CardContent className="flex flex-col gap-3">
          <CardTitle className="text-xl font-bold">4. পেমেন্ট</CardTitle>
          <p className="rounded-lg bg-warning-soft p-3 text-sm">এখন কোনো টাকা দিতে হবে না। সবজি হাতে পেয়ে পেমেন্ট করবেন।</p>
          <RadioGroup value={payM} onValueChange={setPay} className="gap-2">{payOpts.map((k) => <Opt key={k} value={k} active={payM === k}>{PAY_LOGO[k] ? <img src={PAY_LOGO[k]} alt={PAY_METHOD_LABEL[k]} className="h-8 w-auto rounded-md bg-white px-2 py-1" /> : PAY_METHOD_LABEL[k]}</Opt>)}</RadioGroup>
          {(payM === "bkash" || payM === "nagad") && (
            <p className="rounded-lg bg-muted p-3 text-sm">
              {PAY_METHOD_LABEL[payM].split(" (")[0]} Send Money নম্বর: <b className="text-base tracking-wide">{toBn(payM === "nagad" ? s.nagadNumber : s.bkashNumber)}</b>
              <span className="mt-1 block text-muted-foreground">রাইডার পৌঁছালে অ্যাপে এই নম্বরে পেমেন্ট করে TrxID দেবেন।{s.roundTotal && " মোট পুরো টাকায় রাউন্ড করা হয়, ভাংতি লাগবে না।"}</span>
            </p>
          )}
          {payM === "cash" && <p className="rounded-lg bg-muted p-3 text-sm">রাইডার পৌঁছালে তাঁকে ক্যাশ দিন। রাইডার নিশ্চিত করলেই পেমেন্ট ক্লিয়ার হবে।</p>}
        </CardContent></Card>
      </div>

      <Card className="h-fit lg:sticky lg:top-24"><CardContent className="flex flex-col gap-3">
        <CardTitle className="text-xl font-bold">অর্ডার সারসংক্ষেপ</CardTitle>
        {cart.lines.map(({ p, qty, line }) => <div key={p.id} className="flex justify-between text-[15px]"><span className="flex items-center gap-2.5"><span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">{productImage(p.id) ? <FadeImg src={productImage(p.id)} alt="" className="size-full object-cover" /> : p.emoji}</span>{p.bn} × {fmtNum(qty)}</span><span>~{taka(line)}</span></div>)}
        <hr />
        <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{taka(charge)}</span></div>
        <div className="flex justify-between text-lg font-bold text-primary"><span>আনুমানিক মোট</span><span>~{taka(total)}</span></div>
        {slot && addr && <p className="rounded-lg bg-secondary p-3 text-sm">{fmtDate(ord.deliveryDate)}, {slot.label} · {area?.bn}</p>}
        <p className="text-sm text-muted-foreground">দাম বাজারদরে সামান্য বদলাতে পারে। বদলালে আপনাকে জানানো হবে। cut-off: আজ {fmtHM(s.cutoff)}।</p>
        {cart.below && <p className="text-sm text-destructive">ন্যূনতম অর্ডার {taka(s.minOrder)}</p>}
        {!ord.open && <p className="text-sm text-destructive">এখন অর্ডার নেওয়া বন্ধ।</p>}
        {err && <p className="text-sm text-destructive">{err}</p>}
        <div className="max-lg:hidden">{SLIDE}</div>
        <Button variant="ghost" asChild onClick={() => track("checkout_back")}><Link to="/products">আরও সবজি যোগ করুন</Link></Button>
      </CardContent></Card>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-card px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">আনুমানিক মোট</p><p className="text-lg font-bold text-primary">~{taka(total)}</p></div>
        <div className="min-w-0 flex-1">{SLIDE}</div>
      </div>
    </main>
  );
}
