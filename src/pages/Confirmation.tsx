import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { Bell, CalendarPlus, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { setNotifPref, track } from "@/lib/actions";
import { askPush, downloadIcs } from "@/lib/notify";
import { useCustomer, useOrdering } from "@/lib/hooks";
import { PAY_METHOD_LABEL } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { addDays, dhaka, fmtDate, fmtHM, parseHM } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

export default function Confirmation() {
  const { id } = useParams();
  const db = useDb();
  const user = useCustomer();
  const ord = useOrdering();
  const [pushAsked, setPushAsked] = useState(false);
  const o = db.orders.find((x) => x.id === id && x.userPhone === user?.phone);
  if (!o || !user) return <main className="px-6 py-20 text-center"><Button asChild><Link to="/">হোমে যান</Link></Button></main>;
  const s = db.settings;
  const supported = typeof Notification !== "undefined";
  const askNow = async () => { const r = await askPush(); setPushAsked(true); setNotifPref({ push: r === "granted" }); toast[r === "granted" ? "success" : "info"](r === "granted" ? "ধন্যবাদ! দাম বদলালে জানাব।" : "ঠিক আছে, অর্ডার ঠিকই যাবে। নোটিফিকেশন বেল আইকনে দেখতে পাবেন।"); };
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-12 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="grid h-20 w-20 place-items-center rounded-full bg-primary text-white"><Check size={38} /></motion.div>
      <h1 className="text-4xl font-bold text-primary">অর্ডার নিশ্চিত হয়েছে</h1>
      <p className="text-lg"><b>{fmtDate(o.deliveryDate)}</b>, {o.slotLabel} পাবেন</p>
      <Card className="w-full text-left"><CardContent className="flex flex-col gap-1">
        <p className="text-lg font-bold">অর্ডার নম্বর #{toBn(o.id.replace("AR-", ""))} · {o.addr.areaName}</p>
        <p className="text-muted-foreground">{PAY_METHOD_LABEL[o.payMethod]} · আনুমানিক ~{taka(o.totalEst)}</p>
        <p className="text-sm text-muted-foreground">পরিবর্তন/বাতিল: {fmtDate(addDays(o.deliveryDate, -1))} {fmtHM(s.cutoff)} পর্যন্ত।</p>
        {o.confirmCall && <p className="mt-1 rounded-lg bg-warning-soft p-2 text-sm">আগের ডেলিভারি সমস্যার কারণে আমাদের টিম ফোন করে অর্ডারটি নিশ্চিত করবে।</p>}
      </CardContent></Card>

      <Card className="w-full border-fresh/40 bg-secondary text-left"><CardContent className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-lg font-bold text-primary"><Bell size={18} /> পরের অর্ডার ভুলবেন না</p>
        <label className="flex items-center justify-between gap-3"><span>রিমাইন্ডার চালু করুন ({fmtHM(s.cutoff)}-এর ১ ঘণ্টা আগে ও রান্নার সময় {fmtHM(s.cookTime)})</span><Switch checked={user.notif.reminder} onCheckedChange={(v) => { setNotifPref({ reminder: v }); }} /></label>
        {s.features.calendarButton && s.channels.calendar && <Button variant="outline" onClick={() => { downloadIcs("আড়তে কালকের সবজি অর্ডার করুন", parseHM(s.cutoff) - 60, dhaka().date); track("calendar_click"); }}><CalendarPlus size={16} />ক্যালেন্ডারে যোগ করুন</Button>}
        {s.channels.push && supported && !user.notif.push && (
          <div className="rounded-lg bg-card p-3">
            <p className="font-bold">দাম বদলালে জানাতে নোটিফিকেশনের অনুমতি দিন</p>
            <p className="mt-1 text-sm text-muted-foreground">বাজারে দাম বদলালে এবং cut-off-এর আগে আপনাকে জানাতে পারব। অনুমতি না দিলে ব্রাউজারে কোনো নোটিফিকেশন যাবে না — তবে অর্ডার ঠিকই যাবে, আর সাইটে ঢুকলে কার্টে বদলের বার্তা দেখতে পাবেন।</p>
            <Button variant="cta" className="mt-3" disabled={pushAsked} onClick={askNow}>অনুমতি দিন</Button>
          </div>
        )}
        {!ord.open && <p className="text-xs text-muted-foreground">পরের অর্ডার খুলবে {fmtHM(s.marketEnd)}-এ।</p>}
      </CardContent></Card>
      <div className="flex gap-3"><Button asChild><Link to={`/orders/${o.id}`}>অর্ডার ট্র্যাক করুন</Link></Button><Button variant="outline" asChild><Link to="/products">আরও কিনুন</Link></Button></div>
    </main>
  );
}
