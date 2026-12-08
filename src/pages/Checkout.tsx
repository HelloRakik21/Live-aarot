import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FadeImg } from "@/components/FadeImg";
import payBkash from "@/assets/pay-bkash.png";
import payNagad from "@/assets/pay-nagad.png";
import { productImage } from "@/lib/productImage";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DistortionWave, type DistortionWaveHandle } from "distortion-waves";
import { Banknote, BadgePercent, Check, ChevronDown, ChevronRight, Copy, Plus, Truck, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CouponCard } from "@/components/CouponCard";
import { Textarea } from "@/components/ui/textarea";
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
import { PAY_METHOD_LABEL, applyOffers } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtHM } from "@/lib/time";
import { cn, fmtNum, taka, toBn, uid } from "@/lib/utils";

const PAY_LOGO: Record<string, string> = { bkash: payBkash, nagad: payNagad };

function Opt({ value, children, active }: { value: string; children: React.ReactNode; active: boolean }) {
  return (
    <label className={cn("group flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors", active ? "border-foreground/25 bg-muted font-bold ring-1 ring-foreground/15" : "bg-card hover:bg-accent")}>
      <RadioGroupItem value={value} />{children}
      <ChevronRight size={16} className={cn("ml-auto shrink-0 transition-transform group-hover:translate-x-0.5", "text-muted-foreground")} />
    </label>
  );
}

const PAY_HINT: Record<string, string> = { cash: "রাইডারকে হাতে দিন", bkash: "সেন্ড মানি করে পেমেন্ট", nagad: "সেন্ড মানি করে পেমেন্ট", card: "কার্ড দিয়ে" };

function StepHead({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-black text-white">{fmtNum(n)}</span>
      <h3 className="text-base font-black tracking-tight">{title}</h3>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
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
  const slideRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<DistortionWaveHandle>(null);
  const [midY, setMidY] = useState(300);
  const mine = useMemo(() => db.addresses.filter((a) => a.phone === user?.phone), [db.addresses, user]);
  const [addrId, setAddrId] = useState("");
  const [adding, setAdding] = useState(false);
  const [slotId, setSlotId] = useState("");
  const [pay, setPay] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [codeIn, setCodeIn] = useState("");
  const [coupon, setCoupon] = useState("");
  const [codeErr, setCodeErr] = useState("");
  const [showItems, setShowItems] = useState(true);
  const addr = mine.find((a) => a.id === (addrId || mine[0]?.id));
  const area = db.areas.find((a) => a.id === addr?.areaId);
  const slots = s.slots.filter((x) => x.active && (!s.areaSlots || !x.areaIds.length || (addr && x.areaIds.includes(addr.areaId))));
  const slot = slots.find((x) => x.id === slotId) ?? slots[0];
  const payOpts = (Object.keys(s.payments) as (keyof typeof s.payments)[]).filter((k) => s.payments[k]);
  const payM = pay || payOpts[0];
  const baseCharge = area ? area.charge || s.defaultDeliveryCharge : cart.baseCharge;
  const off = applyOffers(s, cart.subtotal, baseCharge, coupon);
  const { charge, total, discount } = off;
  const toFree = s.freeDeliveryOver > 0 && baseCharge > 0 ? Math.max(0, s.freeDeliveryOver - cart.subtotal) : 0;
  const applyCode = (code: string) => {
    const r = applyOffers(s, cart.subtotal, baseCharge, code);
    if (r.error) { setCodeErr(r.error); setCoupon(""); return; }
    setCodeErr(""); setCoupon(r.coupon!.code); setCodeIn("");
  };
  const offers = s.coupons.filter((c) => c.active);
  const ranked = offers.map((c) => ({ c, o: applyOffers(s, cart.subtotal, baseCharge, c.code) })).sort((x, y) => Number(!x.o.error) === Number(!y.o.error) ? y.o.saved - x.o.saved : Number(!y.o.error) - Number(!x.o.error));
  const couponLabel = (c: (typeof offers)[number]) => (c.kind === "percent" ? `${fmtNum(c.value)}% ছাড়` : c.kind === "amount" ? `${taka(c.value)} ছাড়` : "ডেলিভারি ফ্রি");
  const blocked = !ord.open || cart.below;
  const ready = !!user && !!addr && !!area?.active && !!slot && !!payM && !blocked;

  if (!cart.count && !placed)
    return <main className="mx-auto max-w-xl px-6 py-20 text-center"><p className="mb-6 text-lg">আপনার কার্ট খালি।</p><Button asChild><Link to="/products">সবজি দেখুন</Link></Button></main>;

  // Runs when the slider is committed. Throws on failure so the slider springs back; the success animation plays before we leave.
  const submit = () => {
    if (!ready || busy) throw new Error("not ready");
    setBusy(true); setErr("");
    const r = placeOrder({ addressId: addr!.id, slotId: slot!.id, payMethod: payM, idem: idem.current, coupon: coupon || undefined, note });
    if (!r.ok) { setErr(r.error); setBusy(false); toast.error(r.error); throw new Error(r.error); }
    const top = waveRef.current?.element?.getBoundingClientRect().top ?? 0;
    setMidY(Math.max(120, window.innerHeight / 2 - top));
    setPlaced(r.data.id);
  };
  const SLIDE = <SlideCommit label="স্লাইড করে অর্ডার করুন" doneLabel="অর্ডার হয়েছে" disabled={!placed && (!ready || busy)} onCommit={submit} doneDelay={60000} />;

  const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  const success = (
    <div className="h-full min-h-[70vh] bg-background px-6 text-center">
      <div className="flex flex-col items-center gap-4" style={{ paddingTop: midY - 80 }}>
        <span className="grid size-20 place-items-center rounded-full bg-soft-green text-success ring-8 ring-soft-green/50"><Check size={40} strokeWidth={3} /></span>
        <div>
          <h2 className="text-2xl font-black tracking-tight">অর্ডার কনফার্ম হয়েছে</h2>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">আপনার অর্ডারের বিবরণ খুলছে…</p>
        </div>
      </div>
    </div>
  );

  const locked = !user && "pointer-events-none opacity-50";
  const threshold = s.freeDeliveryOver;
  const freeEarned = off.freeByThreshold || off.freeByCoupon;
  return (
    <main className="mx-auto w-full max-w-7xl px-3 py-5 pb-28 sm:px-6 sm:py-8 lg:px-8 lg:pb-8">
      <DistortionWave
        ref={waveRef}
        revealed={!!placed}
        type="vertical"
        palette="green"
        source={wide ? slideRef : undefined}
        revealedContent={success}
        onFinish={(r) => { if (r && placed) nav(`/confirmation/${placed}`, { replace: true }); }}
        style={{ borderRadius: 24, overflow: "hidden" }}
      >
      <div className="bg-background">
      <Breadcrumbs className="mb-3" items={[{ label: "কার্ট", to: "/cart" }, { label: "চেকআউট" }]} />
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-primary">Checkout</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">অর্ডার কনফার্ম করুন</h1>
        </div>
        <Link to="/products" onClick={() => track("checkout_back")} className="inline-flex w-fit rounded-full border bg-card px-4 py-2 text-xs font-black hover:bg-accent">বাজারে ফিরুন</Link>
      </div>

      {(
        <section className="mb-5 rounded-[2rem] border border-white/70 bg-card/95 p-4 shadow-[0_24px_60px_-28px_rgba(80,60,20,0.35)] sm:mb-8 sm:p-5 md:p-6 dark:border-border" aria-labelledby="offers-h">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="offers-h" className="flex items-center gap-2 text-base font-black sm:text-lg"><BadgePercent size={22} className="text-primary" />আপনার জন্য অফার</h2>
            {coupon && <button type="button" onClick={() => { setCoupon(""); setCodeErr(""); }} className="flex items-center gap-1 text-xs font-bold text-muted-foreground underline underline-offset-2"><X size={12} />কুপন সরান</button>}
          </div>
          {coupon ? (
            <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-soft-green px-4 py-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white"><Check size={16} /></span>
              <div><p className="text-sm font-black text-success">{coupon} প্রয়োগ করা হয়েছে</p><p className="text-xs font-bold text-success/80">{off.freeByCoupon && baseCharge > 0 ? "ডেলিভারি চার্জ ফ্রি হয়ে গেছে" : off.saved > 0 ? `${taka(off.saved)} বাঁচলো` : ""}</p></div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {offers.length > 0 && (
                <div className="flex flex-col gap-2">
                  {ranked[0]?.o.saved > 0 && <p className="text-sm font-black">সেরা কুপন</p>}
                  <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    {ranked.map(({ c, o }) => <CouponCard key={c.code} c={c} offer={o} to={cart.subtotal} onApply={() => applyCode(c.code)} />)}
                  </div>
                </div>
              )}
              <form className="grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={(e) => { e.preventDefault(); if (codeIn.trim()) applyCode(codeIn); }}>
                <Input value={codeIn} onChange={(e) => { setCodeIn(e.target.value.toUpperCase()); setCodeErr(""); }} placeholder="কুপন কোড লিখুন" aria-label="কুপন কোড" className="h-12 font-bold uppercase" />
                <Button type="submit" className="h-12 rounded-xl bg-foreground px-6 text-background hover:bg-foreground/90">প্রয়োগ করুন</Button>
              </form>
              {codeErr && <p className="rounded-2xl border border-destructive/30 bg-error-soft px-4 py-3 text-sm font-semibold text-destructive">{codeErr}</p>}
            </div>
          )}
        </section>
      )}

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)] lg:items-start lg:gap-8">
        {/* left: one form card with numbered steps */}
        <div className="flex flex-col gap-4">
          <PriceChangeAlert />
          <section className="rounded-[2rem] border border-white/70 bg-card/95 p-4 pb-6 shadow-[0_24px_60px_-28px_rgba(80,60,20,0.35)] sm:p-5 sm:pb-6 md:p-6 dark:border-border">
            <div className="flex flex-col gap-6 sm:gap-7">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">চেকআউট</h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">আপনার তথ্য সঠিকভাবে দিন। অর্ডার দ্রুত প্রসেস করা হবে।</p>
              </div>

              <div className="flex flex-col gap-4">
                <StepHead n={1} title="ডেলিভারি তথ্য" />
                {user ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block space-y-2"><span className="text-sm font-semibold">নাম</span><Input readOnly value={user.name} className="h-12 rounded-xl" /></label>
                      <label className="block space-y-2"><span className="text-sm font-semibold">ফোন</span><Input readOnly value={toBn(user.phone)} className="h-12 rounded-xl" /></label>
                    </div>
                    <WhatsAppField user={user} />
                  </>
                ) : <LoginForm />}

                <div className={cn("flex flex-col gap-3", locked)}>
                  <span className="text-sm font-semibold">সম্পূর্ণ ঠিকানা</span>
                  {!adding && mine.length > 0 && (
                    <RadioGroup value={addr?.id ?? ""} onValueChange={setAddrId} className="gap-2">
                      {mine.map((a) => (
                        <Opt key={a.id} value={a.id} active={addr?.id === a.id}>
                          <div className="min-w-0 font-normal"><p className="font-bold">{a.label} · {db.areas.find((x) => x.id === a.areaId)?.bn}</p><p className="text-sm">{a.line}</p><p className="text-sm text-muted-foreground">{a.landmark}</p></div>
                          <span className="ml-auto flex shrink-0 items-center"><AddressActions a={a} onDeleted={() => addrId === a.id && setAddrId("")} /></span>
                        </Opt>
                      ))}
                    </RadioGroup>
                  )}
                  {area && !area.active && <Alert variant="destructive"><AlertDescription>এই এলাকায় এখন ডেলিভারি নেই। অন্য ঠিকানা বাছুন।</AlertDescription></Alert>}
                  <Button variant="outline" className="w-fit rounded-full" onClick={() => setAdding(true)}><Plus size={16} />{mine.length ? "নতুন ঠিকানা" : "ঠিকানা যোগ করুন"}</Button>
                  <AddressDialog open={adding} onOpenChange={setAdding} onSaved={(a) => { setAddrId(a.id); setAdding(false); }} />
                </div>

                <label className={cn("block space-y-2", locked)}><span className="text-sm font-semibold">অর্ডার নোট <span className="font-normal text-muted-foreground">(ঐচ্ছিক)</span></span><Textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="যেমন: সবজি আলাদা করে প্যাক করবেন" className="resize-none rounded-xl" /></label>

                <div className={cn("space-y-2", locked)}>
                  <span className="text-sm font-semibold">ডেলিভারি এরিয়া</span>
                  <div className="flex h-12 items-center justify-between rounded-xl border bg-background px-4 text-sm">
                    <span className={cn(!area && "text-muted-foreground")}>{area?.bn ?? "ঠিকানা বাছাই করলে এরিয়া দেখাবে"}</span>
                    {area && <span className="text-xs font-black text-orange-600 dark:text-orange-400">{baseCharge > 0 ? `+ ${taka(baseCharge)} টাকা` : "ডেলিভারি ফ্রি"}</span>}
                  </div>
                </div>
              </div>

              <div className={cn("flex flex-col gap-3 border-t pt-6", locked)}>
                <StepHead n={2} title="ডেলিভারি সময়" hint={fmtDate(ord.deliveryDate)} />
                <RadioGroup value={slot?.id ?? ""} onValueChange={setSlotId} className="grid gap-2 sm:grid-cols-2">{slots.map((x) => <Opt key={x.id} value={x.id} active={slot?.id === x.id}>{x.label}</Opt>)}</RadioGroup>
              </div>

              <div className={cn("flex flex-col gap-3 border-t pt-6", locked)}>
                <StepHead n={3} title="পেমেন্ট মেথড" />
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="পেমেন্ট মেথড">
                  {payOpts.map((k) => {
                    const on = payM === k;
                    return (
                      <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setPay(k)} className={cn("group flex min-h-[3.75rem] items-center gap-3 rounded-2xl border px-4 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-foreground/25 bg-muted ring-1 ring-foreground/15" : "bg-card hover:bg-accent")}>
                        {PAY_LOGO[k] ? <img src={PAY_LOGO[k]} alt="" className="h-9 w-14 shrink-0 rounded-lg bg-white object-contain px-1.5 py-1" /> : <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg transition-colors", on ? "bg-card" : "bg-muted group-hover:bg-card")}><Banknote size={20} /></span>}
                        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{PAY_METHOD_LABEL[k].split(" (")[0]}</span><span className={cn("block text-[11px] font-semibold", "text-muted-foreground")}>{PAY_HINT[k]}</span></span>
                        <ChevronRight size={16} className={cn("shrink-0 transition-transform group-hover:translate-x-0.5", "text-muted-foreground")} />
                      </button>
                    );
                  })}
                </div>
                {(payM === "bkash" || payM === "nagad") && (
                  <div className="flex flex-col gap-3 rounded-3xl border bg-muted p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold">{payM === "nagad" ? "নগদ" : "বিকাশ"} নাম্বার (Send Money)</p>
                      <button type="button" onClick={() => { void navigator.clipboard?.writeText(payM === "nagad" ? s.nagadNumber : s.bkashNumber); toast.success("নম্বর কপি হয়েছে"); }} className="flex items-center gap-1 text-xs font-bold hover:underline"><Copy size={12} />কপি</button>
                    </div>
                    <p className="break-words text-lg font-extrabold tracking-wider">{toBn(payM === "nagad" ? s.nagadNumber : s.bkashNumber)}</p>
                    <p className="text-sm text-muted-foreground">রাইডার পৌঁছালে (বা তার আগেই) এই নম্বরে পাঠিয়ে অর্ডার পেজে TrxID দিন।{s.roundTotal && " মোট পুরো টাকায় রাউন্ড করা হয়, ভাংতি লাগবে না।"}</p>
                  </div>
                )}
                {payM === "cash" && <p className="rounded-2xl bg-muted p-4 text-sm">এখন কোনো টাকা দিতে হবে না। রাইডার পৌঁছালে তাঁকে ক্যাশ দিন, রাইডার নিশ্চিত করলেই পেমেন্ট ক্লিয়ার হবে।</p>}
              </div>

              {err && <p className="rounded-2xl border border-destructive/30 bg-error-soft px-4 py-3 text-sm font-semibold text-destructive">{err}</p>}
              <div ref={slideRef} className="max-lg:hidden">{SLIDE}</div>
            </div>
          </section>
        </div>

        {/* right: summary */}
        <aside className="rounded-[2rem] border border-white/70 bg-card/95 p-4 shadow-[0_24px_60px_-28px_rgba(80,60,20,0.35)] sm:p-5 md:p-6 lg:sticky lg:top-24 dark:border-border">
          <div className="flex flex-col gap-5">
            <div>
              <h3 className="text-xl font-black tracking-tight">অর্ডার সারাংশ</h3>
              <p className="mt-1 text-sm font-bold text-muted-foreground">মোট {fmtNum(cart.count)} ধরনের পণ্য</p>
            </div>

            {(threshold > 0 && baseCharge > 0) || off.freeByCoupon ? (
              <div className="flex flex-col gap-3 rounded-3xl border bg-muted p-4 sm:p-5" role="status">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 text-sm font-black"><Truck size={16} className="text-primary" />ফ্রি ডেলিভারি অফার</p>
                  {freeEarned ? <span className="rounded-lg bg-soft-green px-3 py-1 text-xs font-black text-success">অর্জিত ✓</span> : <span className="text-xs font-bold text-muted-foreground">আরও কিনুন</span>}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-border"><div className={cn("h-full transition-all duration-500", freeEarned ? "bg-success" : "bg-primary")} style={{ width: `${freeEarned ? 100 : Math.min(100, (cart.subtotal / threshold) * 100)}%` }} /></div>
                <p className={cn("text-xs font-semibold", freeEarned ? "text-success" : "text-muted-foreground")}>
                  {off.freeByCoupon ? "কুপন দ্বারা ডেলিভারি ফ্রি হয়ে গেছে" : off.freeByThreshold ? "আপনি ফ্রি ডেলিভারি পেয়েছেন" : <>আরও <b className="font-black text-foreground">{taka(toFree)}</b> কিনলে ফ্রি ডেলিভারি পাবেন</>}
                </p>
              </div>
            ) : null}

            <div>
              <button type="button" onClick={() => setShowItems((v) => !v)} aria-expanded={showItems} className="flex w-full items-center justify-between py-1 sm:pointer-events-none">
                <span className="text-sm font-black">পণ্যসমূহ দেখুন</span>
                <ChevronDown size={16} className={cn("text-muted-foreground transition-transform sm:hidden", showItems && "rotate-180")} />
              </button>
              <div className={cn("mt-2 max-h-[360px] flex-col gap-3 overflow-y-auto pr-1 sm:flex sm:max-h-[400px]", showItems ? "flex" : "hidden")}>
                {cart.lines.map(({ p, qty, line }) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-2xl border bg-background/60 px-3 py-3">
                    <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white sm:size-16">{productImage(p.id) ? <FadeImg src={productImage(p.id)} alt="" className="size-full object-cover" /> : p.emoji}</span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-bold leading-tight">{p.bn}</span><span className="mt-1 block text-xs font-bold text-muted-foreground">{fmtNum(qty)} × {taka(p.price)} · {p.unit}</span></span>
                    <span className="text-sm font-black">~{taka(line)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-3xl border border-success/25 bg-soft-green p-5 text-foreground sm:p-6">
              <div className="flex items-center justify-between text-sm font-medium"><span>পণ্যের মূল্য</span><span className="font-bold">~{taka(cart.subtotal)}</span></div>
              <div className="flex items-center justify-between text-sm font-medium"><span>ডেলিভারি চার্জ</span><span className="font-bold">{charge === 0 && baseCharge > 0 ? <span className="text-success">ফ্রি{off.freeByCoupon ? " (কুপন)" : ""}</span> : taka(charge)}</span></div>
              {discount > 0 && <div className="flex items-center justify-between text-sm font-black text-success"><span>ডিসকাউন্ট ({coupon})</span><span>− {taka(discount)}</span></div>}
              <div className="mt-2 flex items-center justify-between gap-4 border-t border-success/25 pt-4 text-lg font-black sm:text-xl"><span>আনুমানিক মোট</span><span className="text-primary">~{taka(total)}</span></div>
            </div>

            <div className="space-y-2 rounded-2xl border bg-card p-3 text-sm">
              {slot && addr && <p className="font-semibold">{fmtDate(ord.deliveryDate)}, {slot.label} · {area?.bn}</p>}
              <p className={cn(slot && addr && "border-t pt-2", "text-muted-foreground")}>দাম বাজারদরে সামান্য বদলাতে পারে। বদলালে আপনাকে জানানো হবে। cut-off: আজ {fmtHM(s.cutoff)}।</p>
            </div>
            {cart.below && <p className="text-sm text-destructive">ন্যূনতম অর্ডার {taka(s.minOrder)}</p>}
            {!ord.open && <p className="text-sm text-destructive">এখন অর্ডার নেওয়া বন্ধ।</p>}
          </div>
        </aside>
      </div>
      </div>
      </DistortionWave>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-card px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="min-w-0 leading-tight"><p className="text-[11px] font-bold text-muted-foreground">সর্বমোট</p><p className="text-lg font-black text-primary">~{taka(total)}</p></div>
        <div className="min-w-0 flex-1">{SLIDE}</div>
      </div>
    </main>
  );
}
