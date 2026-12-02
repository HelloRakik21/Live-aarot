import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Guard, PageTitle } from "./AdminLayout";
import { useDb } from "@/lib/store";
import { addDays, fmtShort, todayISO } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

const pct = (a: number, b: number) => (b ? `${toBn(Math.round((a / b) * 100))}%` : "—");
function Stat({ t, v, s }: { t: string; v: string; s?: string }) { return <Card className="p-4"><p className="text-sm text-muted-foreground">{t}</p><p className="text-3xl font-bold text-primary">{v}</p>{s && <p className="text-xs text-muted-foreground">{s}</p>}</Card>; }
function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <div className="flex flex-col gap-1.5">{rows.map(([l, n]) => <div key={l} className="flex items-center gap-2 text-sm"><span className="w-28 shrink-0 truncate">{l}</span><div className="h-5 flex-1 rounded bg-muted"><div className="h-5 rounded bg-primary" style={{ width: `${(n / max) * 100}%` }} /></div><span className="w-8 text-right font-semibold">{toBn(n)}</span></div>)}</div>;
}

export default function Reports() {
  const db = useDb();
  const r = useMemo(() => {
    const today = todayISO();
    const valid = db.orders.filter((o) => o.status !== "cancelled");
    const days: [string, number][] = [];
    for (let i = 13; i >= 0; i--) { const d = addDays(today, i - 12); days.push([fmtShort(d), valid.filter((o) => o.deliveryDate === d).length]); }
    const byUser = new Map<string, number>();
    valid.forEach((o) => byUser.set(o.userPhone, (byUser.get(o.userPhone) ?? 0) + 1));
    const users = byUser.size, repeaters = [...byUser.values()].filter((n) => n >= 2).length;
    const byArea = new Map<string, number>(); valid.forEach((o) => byArea.set(o.addr.areaName, (byArea.get(o.addr.areaName) ?? 0) + 1));
    const cancelled = db.orders.filter((o) => o.status === "cancelled");
    const reasons = new Map<string, number>(); cancelled.forEach((o) => reasons.set(o.cancelReason ?? "—", (reasons.get(o.cancelReason ?? "—") ?? 0) + 1));
    const delivered = db.orders.filter((o) => ["delivered", "partial", "refunded"].includes(o.status));
    const refunded = db.complaints.filter((c) => c.status === "refunded");
    const ev = (n: string) => db.events.filter((e) => e.name === n).length;
    let buy = 0, sell = 0;
    delivered.forEach((o) => o.items.forEach((i) => { if (i.actualPrice && i.status === "ok") { buy += i.actualPrice * i.qty * 0.92; sell += i.actualPrice * i.qty; } }));
    return { days, users, repeaters, byArea: [...byArea.entries()].sort((a, b) => b[1] - a[1]), cancelled, reasons: [...reasons.entries()], delivered, refunded, ev, total: valid.length, buy, sell, secondOrder: users ? [...byUser.values()].filter((n) => n >= 2).length : 0 };
  }, [db]);
  const cplRate = pct(db.complaints.length, r.delivered.length);
  return (
    <Guard perm="reports">
      <PageTitle>রিপোর্ট ও সফলতার মাপকাঠি</PageTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat t="মোট অর্ডার (বাতিল বাদে)" v={toBn(r.total)} />
        <Stat t="রিপিট অর্ডার হার" v={pct(r.repeaters, r.users)} s={`${toBn(r.repeaters)}/${toBn(r.users)} ইউজার ২+ অর্ডার করেছেন`} />
        <Stat t="বাতিলের হার" v={pct(r.cancelled.length, db.orders.length)} s={`${toBn(r.cancelled.length)}টি বাতিল`} />
        <Stat t="অভিযোগ/রিফান্ড হার" v={cplRate} s={`${toBn(db.complaints.length)} অভিযোগ · ${toBn(r.refunded.length)} রিফান্ড`} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-4"><h3 className="mb-3 font-bold">দৈনিক অর্ডার (শেষ ১৪ দিন)</h3><Bars rows={r.days} /></Card>
        <Card className="p-4"><h3 className="mb-3 font-bold">এলাকা অনুযায়ী অর্ডার</h3><Bars rows={r.byArea} /></Card>
        <Card className="p-4"><h3 className="mb-3 font-bold">বাতিলের কারণ</h3>{r.reasons.length ? <Bars rows={r.reasons} /> : <p className="text-sm text-muted-foreground">কোনো বাতিল নেই</p>}</Card>
        <Card className="p-4"><h3 className="mb-3 font-bold">ফানেল (ইভেন্ট)</h3><Bars rows={[["এলাকা বাছাই", r.ev("area_select")], ["কার্টে যোগ", r.ev("add_to_cart")], ["চেকআউট শুরু", r.ev("checkout_start")], ["অর্ডার সফল", r.ev("order_success")], ["রিপিট অর্ডার", r.ev("repeat_order")], ["রিমাইন্ডার ক্লিক", r.ev("reminder_click")]]} /><p className="mt-3 text-sm text-muted-foreground">প্রথম → দ্বিতীয় অর্ডার রূপান্তর: <b>{pct(r.secondOrder, r.users)}</b></p></Card>
      </div>
      {db.settings.features.profitReport && <Card className="mt-4 p-4"><h3 className="mb-2 font-bold">লাভ-লস (V2, আনুমানিক)</h3><p>ক্রয়মূল্য {taka(Math.round(r.buy))} · বিক্রয়মূল্য {taka(Math.round(r.sell))} · লাভ <b>{taka(Math.round(r.sell - r.buy))}</b></p><p className="text-xs text-muted-foreground">ক্রয় তালিকায় আসল দাম ও ডেলিভারির চূড়ান্ত দাম মিলিয়ে হিসাব। এখানে ডেমো অনুমান ব্যবহার হয়েছে।</p></Card>}
    </Guard>
  );
}
