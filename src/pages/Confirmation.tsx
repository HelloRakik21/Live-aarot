import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, MapPin, Phone, ShoppingBasket, Truck, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FadeImg } from "@/components/FadeImg";
import { productImage } from "@/lib/productImage";
import { useCustomer } from "@/lib/hooks";
import { PAY_METHOD_LABEL } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { addDays, fmtDate, fmtHM } from "@/lib/time";
import { fmtNum, taka, toBn } from "@/lib/utils";

export default function Confirmation() {
  const { id } = useParams();
  const db = useDb();
  const user = useCustomer();
  const o = db.orders.find((x) => x.id === id && x.userPhone === user?.phone);
  if (!o || !user) return <main className="px-6 py-20 text-center"><Button asChild><Link to="/">হোমে যান</Link></Button></main>;
  const s = db.settings;
  const Row = ({ k, icon: Icon, children }: { k: string; icon: typeof Phone; children: React.ReactNode }) => (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon size={18} /></span>
      <div className="min-w-0"><p className="text-sm font-semibold text-muted-foreground">{k}</p><div className="mt-0.5 text-[15px] leading-6 text-foreground">{children}</div></div>
    </div>
  );
  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_360px]">
    <div className="flex items-center gap-4 lg:col-span-2">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-foreground"><Check size={28} /></motion.div>
      <div>
        <p className="text-sm text-muted-foreground">অর্ডার #{toBn(o.id.replace("AR-", ""))}</p>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">ধন্যবাদ, {o.userName}</h1>
      </div>
    </div>

      <div className="flex flex-col gap-5">
        <Card><CardContent className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">আপনার অর্ডার নিশ্চিত হয়েছে</h2>
          <p><b>{fmtDate(o.deliveryDate)}</b>, {o.slotLabel} পাবেন</p>
          <p className="text-sm text-muted-foreground">পরিবর্তন/বাতিল: {fmtDate(addDays(o.deliveryDate, -1))} {fmtHM(s.cutoff)} পর্যন্ত।</p>
          {o.confirmCall && <p className="rounded-lg bg-warning-soft p-3 text-sm">আগের ডেলিভারি সমস্যার কারণে আমাদের টিম ফোন করে অর্ডারটি নিশ্চিত করবে।</p>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="cta" size="lg" asChild className="group h-12 sm:flex-1 rounded-full text-base font-bold shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"><Link to="/products"><ShoppingBasket size={20} />আরও কিনুন<ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></Link></Button>
            <Button variant="outline" size="lg" asChild className="h-12 sm:flex-1 rounded-full text-base font-semibold"><Link to={`/orders/${o.id}`}>অর্ডার ট্র্যাক করুন</Link></Button>
          </div>
        </CardContent></Card>

        <Card><CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">অর্ডারের বিবরণ</h2><Link to="/account" className="inline-flex h-9 items-center rounded-lg border px-3 text-sm font-semibold transition-colors hover:bg-accent">অ্যাকাউন্ট দেখুন</Link></div>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <Row k="যোগাযোগ" icon={Phone}><span className="font-semibold">{user.name}</span><br /><span className="tabular-nums">{toBn(user.phone)}</span></Row>
            <Row k="পেমেন্ট" icon={Wallet}><span className="font-semibold">{PAY_METHOD_LABEL[o.payMethod]}</span><br /><span className="tabular-nums text-muted-foreground">আনুমানিক ~{taka(o.totalEst)}</span></Row>
            <Row k="ডেলিভারির ঠিকানা" icon={MapPin}><span className="font-semibold">{o.addr.line}</span>{o.addr.landmark && <><br />{o.addr.landmark}</>}<br /><span className="text-muted-foreground">{o.addr.areaName}</span></Row>
            <Row k="ডেলিভারির সময়" icon={Truck}><span className="font-semibold">{fmtDate(o.deliveryDate)}</span><br />{o.slotLabel}</Row>
            {o.note && <div className="rounded-lg bg-muted px-3 py-2.5 text-[15px] sm:col-span-2"><span className="font-semibold">আপনার নোট: </span>{o.note}</div>}
          </div>
        </CardContent></Card>

      </div>

      <Card className="h-fit lg:sticky lg:top-24"><CardContent className="flex flex-col gap-3">
        {o.items.map((i) => (
          <div key={i.productId} className="flex items-center gap-3">
            <span className="relative shrink-0">
              <span className="grid size-14 place-items-center overflow-hidden rounded-xl border bg-muted">{productImage(i.productId) ? <FadeImg src={productImage(i.productId)} alt="" className="size-full object-cover" /> : null}</span>
              <span className="absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full bg-foreground px-1 text-xs font-bold text-background">{fmtNum(i.qty)}</span>
            </span>
            <div className="min-w-0 flex-1"><p className="font-semibold">{i.name}</p><p className="text-sm text-muted-foreground">{i.unit}</p></div>
            <span className="text-[15px]">~{taka(i.orderPrice * i.qty)}</span>
          </div>
        ))}
        <hr />
        <div className="flex justify-between text-[15px]"><span>সবজির আনুমানিক দাম</span><span>~{taka(o.subtotalEst)}</span></div>
        {o.discount ? <div className="flex justify-between text-[15px] text-success"><span>ছাড় ({o.coupon})</span><span>−{taka(o.discount)}</span></div> : null}
        <div className="flex justify-between text-[15px]"><span>ডেলিভারি চার্জ</span><span>{taka(o.deliveryCharge)}</span></div>
        <div className="flex items-baseline justify-between text-lg font-bold"><span>আনুমানিক মোট</span><span className="text-primary">~{taka(o.totalEst)}</span></div>
      </CardContent></Card>
    </main>
  );
}
