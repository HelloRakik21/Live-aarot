import { useMemo, useState } from "react";
import { Banknote, CircleX, MessageSquareWarning, PackageCheck, PackageSearch, Receipt, Repeat, ShoppingBag, TriangleAlert } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Guard, PageTitle } from "./AdminLayout";
import { StatCard } from "./StatCard";
import { T, lowIsGood, type Tone } from "./tone";
import { useDb } from "@/lib/store";
import { addDays, fmtShort, todayISO } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

const ratio = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const pct = (a: number, b: number) => (b ? `${toBn(Math.round((a / b) * 100))}%` : "—");

function Panel({ title, sub, action, children }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="gap-4 py-5">
      <CardHeader className="px-5"><CardTitle className="text-lg font-bold leading-tight">{title}</CardTitle>{sub && <CardDescription>{sub}</CardDescription>}{action && <CardAction>{action}</CardAction>}</CardHeader>
      <CardContent className="px-5">{children}</CardContent>
    </Card>
  );
}
/** Horizontal bars. `tone` per row lets colour follow the data. */
function Bars({ rows }: { rows: { l: string; n: number; tone?: Tone; note?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <div key={r.l} className="flex items-center gap-3 text-sm">
          <span className="w-28 shrink-0 truncate">{r.l}</span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${T[r.tone ?? "blue"].bar}`} style={{ width: `${(r.n / max) * 100}%` }} /></div>
          <span className="w-9 text-right font-semibold">{toBn(r.n)}</span>
          {r.note !== undefined && <span className={`w-12 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold ${T[r.tone ?? "gray"].chip}`}>{r.note}</span>}
        </div>
      ))}
    </div>
  );
}

export default function Reports() {
  const db = useDb();
  const cap = db.settings.dailyCapacity;
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [from, setFrom] = useState(() => addDays(todayISO(), -29));
  const [to, setTo] = useState(() => todayISO());
  const r = useMemo(() => {
    const today = todayISO();
    const valid = db.orders.filter((o) => o.status !== "cancelled");
    const days: { d: string; n: number }[] = [];
    for (let i = range - 1; i >= 0; i--) { const d = addDays(today, i - (range - 2)); days.push({ d, n: valid.filter((o) => o.deliveryDate === d).length }); }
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
    return { days, users, repeaters, byArea: [...byArea.entries()].sort((a, b) => b[1] - a[1]), cancelled, reasons: [...reasons.entries()], delivered, refunded, ev, total: valid.length, buy, sell };
  }, [db, range]);

  const repeatPct = ratio(r.repeaters, r.users), cancelPct = ratio(r.cancelled.length, db.orders.length), complPct = ratio(db.complaints.length, r.delivered.length);
  const repeatTone: Tone = !r.users ? "gray" : repeatPct >= 40 ? "green" : repeatPct >= 20 ? "amber" : "red"; // higher is better
  const maxDay = Math.max(1, ...r.days.map((x) => x.n));
  const dayTone = (n: number): Tone => (!cap ? "blue" : n / cap >= 0.9 ? "red" : n / cap >= 0.7 ? "amber" : "green");
  const today = todayISO();
  // Funnel: colour each step by how much of the previous step reached it.
  const steps: [string, number][] = [["এলাকা বাছাই", r.ev("area_select")], ["কার্টে যোগ", r.ev("add_to_cart")], ["চেকআউট শুরু", r.ev("checkout_start")], ["অর্ডার সফল", r.ev("order_success")], ["রিপিট অর্ডার", r.ev("repeat_order")], ["রিমাইন্ডার ক্লিক", r.ev("reminder_click")]];
  const funnel = steps.map(([l, n], i) => {
    const prev = i === 0 ? 0 : steps[i - 1][1];
    const c = i === 0 || !prev ? null : (n / prev) * 100;
    return { l, n, tone: (c === null ? "blue" : c >= 60 ? "green" : c >= 30 ? "amber" : "red") as Tone, note: c === null ? "" : `${toBn(Math.round(c))}%` };
  });
  const profit = r.sell - r.buy;
  const inRange = db.orders.filter((o) => o.deliveryDate >= from && o.deliveryDate <= to && o.status !== "cancelled");
  const done = inRange.filter((o) => ["delivered", "partial"].includes(o.status));
  const revenue = done.reduce((a, o) => a + o.totalEst, 0);
  const demand = (() => {
    const m = new Map<string, { name: string; unit: string; qty: number; sales: number }>();
    for (const o of inRange) for (const i of o.items) { if (i.status === "cancelled" || i.status === "unavailable") continue; const x = m.get(i.productId) ?? { name: i.name, unit: i.unit, qty: 0, sales: 0 }; x.qty += i.qty; x.sales += i.qty * i.orderPrice; m.set(i.productId, x); }
    return [...m.values()].sort((a, b) => b.sales - a.sales);
  })();
  const stockMode = db.settings.orderMode === "stock";
  const lowStock = db.products.filter((p) => p.active && (p.stock ?? 0) <= 5).length;
  const hidden = db.products.filter((p) => !p.active).length;
  const fb = db.orders.filter((o) => o.feedback).sort((a, b) => b.feedback!.at - a.feedback!.at);
  return (
    <Guard perm="reports">
      <PageTitle sub="অর্ডার, গ্রাহক আর সফলতার মাপকাঠি">রিপোর্ট</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShoppingBag} tone={r.total ? "blue" : "gray"} hero label="মোট অর্ডার" value={toBn(r.total)} unit="বাতিল বাদে" sub={`${toBn(r.delivered.length)}টি ডেলিভারি হয়েছে`} />
        <StatCard icon={Repeat} tone={repeatTone} label="রিপিট অর্ডার হার" value={pct(r.repeaters, r.users)} sub={`${toBn(r.repeaters)}/${toBn(r.users)} ইউজার 2+ অর্ডার করেছেন`} />
        <StatCard icon={CircleX} tone={lowIsGood(cancelPct, 5, 10)} label="বাতিলের হার" value={pct(r.cancelled.length, db.orders.length)} sub={`${toBn(r.cancelled.length)}টি বাতিল`} />
        <StatCard icon={MessageSquareWarning} tone={lowIsGood(complPct, 5, 10)} label="অভিযোগ/রিফান্ড হার" value={pct(db.complaints.length, r.delivered.length)} sub={`${toBn(db.complaints.length)} অভিযোগ · ${toBn(r.refunded.length)} রিফান্ড`} />
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-xs font-bold text-muted-foreground">শুরুর তারিখ<Input type="date" className="h-10 w-44" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="flex flex-col gap-1 text-xs font-bold text-muted-foreground">শেষ তারিখ<Input type="date" className="h-10 w-44" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
        <p className="pb-2 text-xs text-muted-foreground">ডেলিভারির তারিখ ধরে। নিচের চারটি কার্ড ও চাহিদা টেবিল এই সময়ের।</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Banknote} tone={revenue ? "green" : "gray"} hero label="মোট রেভিনিউ" value={taka(revenue)} sub={`${toBn(done.length)}টি ডেলিভারি হওয়া অর্ডার`} />
        <StatCard icon={Receipt} tone={done.length ? "blue" : "gray"} label="গড় অর্ডার" value={taka(done.length ? Math.round(revenue / done.length) : 0)} sub="প্রতি অর্ডারে গড়" />
        <StatCard icon={PackageCheck} tone="gray" label="চালু পণ্য" value={toBn(db.products.filter((p) => p.active).length)} sub={`${toBn(hidden)}টি বন্ধ আছে`} />
        <StatCard icon={TriangleAlert} tone={stockMode ? lowIsGood(lowStock, 1, 5) : "gray"} label={stockMode ? "লো স্টক" : "স্টক মোড বন্ধ"} value={stockMode ? toBn(lowStock) : "—"} sub={stockMode ? "৫ বা কমে নেমেছে" : "প্রি-অর্ডার মোডে স্টক হিসাব হয় না"} />
      </div>
      <div className="mt-4">
        <Panel title="পণ্যভিত্তিক সংগ্রহের চাহিদা" sub={`${fmtShort(from)} – ${fmtShort(to)} · কোন পণ্য কত কিনতে হবে`}>
          {demand.length ? (
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs font-bold text-muted-foreground"><th className="py-2 pr-3">পণ্য</th><th className="py-2 pr-3">পরিমাণ</th><th className="py-2 text-right">বিক্রি</th></tr></thead>
              <tbody>{demand.slice(0, 20).map((x) => <tr key={x.name} className="border-b last:border-0"><td className="py-2 pr-3 font-semibold">{x.name}</td><td className="py-2 pr-3">{toBn(Math.round(x.qty * 100) / 100)} × {x.unit}</td><td className="py-2 text-right font-bold">{taka(x.sales)}</td></tr>)}</tbody></table></div>
          ) : <div className="grid place-items-center gap-2 py-8 text-center text-muted-foreground"><PackageSearch /><p className="text-sm">এই সময়ে চাহিদার ডেটা নেই</p></div>}
        </Panel>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="দৈনিক অর্ডার" sub="ডেলিভারির তারিখ অনুযায়ী" action={
          <div className="flex rounded-full border bg-muted/50 p-0.5" role="radiogroup" aria-label="সময়কাল">
            {([7, 14, 30] as const).map((n) => <button key={n} type="button" role="radio" aria-checked={range === n} onClick={() => setRange(n)} className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${range === n ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{toBn(n)} দিন</button>)}
          </div>}>
          {cap > 0 && <div className="mb-3 flex flex-wrap gap-1.5 text-[11px] font-semibold"><span className={`rounded-full px-2 py-0.5 ${T.green.chip}`}>৭০%-এর নিচে</span><span className={`rounded-full px-2 py-0.5 ${T.amber.chip}`}>৭০–৯০%</span><span className={`rounded-full px-2 py-0.5 ${T.red.chip}`}>৯০%-এর ওপরে</span><span className="py-0.5 text-muted-foreground">ক্ষমতা {toBn(cap)}</span></div>}
          <div className="flex h-44 items-end gap-1.5">
            {r.days.map((x) => (
              <div key={x.d} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${fmtShort(x.d)}: ${x.n}`}>
                <span className="text-[11px] font-semibold">{x.n ? toBn(x.n) : ""}</span>
                <div className={`w-full rounded-t ${x.n ? T[dayTone(x.n)].bar : "bg-muted"} ${x.d === today ? "ring-2 ring-foreground/70 ring-offset-1" : ""}`} style={{ height: `${Math.max(x.n ? 6 : 3, (x.n / maxDay) * 100)}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-1.5">{r.days.map((x) => <span key={x.d} className={`flex-1 text-center text-[10px] leading-tight text-muted-foreground ${x.d === today ? "font-bold text-foreground" : ""}`}>{fmtShort(x.d).split(" ")[0]}</span>)}</div>
        </Panel>
        <Panel title="এলাকা অনুযায়ী অর্ডার">{r.byArea.length ? <Bars rows={r.byArea.map(([l, n]) => ({ l, n }))} /> : <p className="text-sm text-muted-foreground">এখনো কোনো অর্ডার নেই</p>}</Panel>
        <Panel title="গ্রাহকের ফিডব্যাক" sub={fb.length ? `${toBn(fb.length)}টি মতামত · গড় ${toBn((fb.reduce((a, o) => a + o.feedback!.rating, 0) / fb.length).toFixed(1))}/৪` : "পেমেন্ট শেষ হলে গ্রাহক রেটিং দেন"}>
          {fb.length ? (
            <div className="flex flex-col gap-4">
              <Bars rows={([4, 3, 2, 1] as const).map((v) => ({ l: ({ 4: "😄 দারুণ", 3: "🙂 ভালো", 2: "😕 মোটামুটি", 1: "😠 খারাপ" } as const)[v], n: fb.filter((o) => o.feedback!.rating === v).length, tone: (v >= 3 ? "green" : v === 2 ? "amber" : "red") as Tone }))} />
              {fb.filter((o) => o.feedback!.text).slice(0, 3).map((o) => <p key={o.id} className="rounded-xl bg-muted p-3 text-sm">“{o.feedback!.text}” <span className="text-xs text-muted-foreground">— {o.userName}, #{toBn(o.id.replace("AR-", ""))}</span></p>)}
            </div>
          ) : <p className="text-sm text-muted-foreground">এখনো কোনো ফিডব্যাক আসেনি</p>}
        </Panel>
        <Panel title="বাতিলের কারণ">{r.reasons.length ? <Bars rows={r.reasons.map(([l, n]) => ({ l, n, tone: "amber" as Tone }))} /> : <p className="text-sm text-muted-foreground">কোনো বাতিল নেই</p>}</Panel>
        <Panel title="ফানেল (ইভেন্ট)" sub="ডানের শতাংশ: আগের ধাপ থেকে কতজন এসেছে (60%+ সবুজ, 30%+ হলুদ, নিচে লাল)">
          {steps.some(([, n]) => n > 0) ? <Bars rows={funnel} /> : <p className="text-sm text-muted-foreground">এখনো কোনো ইভেন্ট রেকর্ড হয়নি। গ্রাহক সাইট ব্যবহার শুরু করলে এখানে দেখা যাবে।</p>}
          <p className="mt-4 text-sm text-muted-foreground">প্রথম → দ্বিতীয় অর্ডার রূপান্তর: <b className="text-foreground">{pct(r.repeaters, r.users)}</b></p>
        </Panel>
      </div>
      {db.settings.features.profitReport && (
        <Card className="mt-4 gap-4 py-5">
          <CardHeader className="px-5"><CardTitle className="text-lg font-bold leading-tight">লাভ-লস</CardTitle><CardDescription>V2, আনুমানিক</CardDescription></CardHeader>
          <CardContent className="grid gap-3 px-5 sm:grid-cols-3">
            {[["ক্রয়মূল্য", taka(Math.round(r.buy)), "blue"], ["বিক্রয়মূল্য", taka(Math.round(r.sell)), "blue"], [profit >= 0 ? "লাভ" : "লস", taka(Math.round(Math.abs(profit))), profit > 0 ? "green" : profit < 0 ? "red" : "gray"]].map(([l, v, tn]) => (
              <div key={l} className={`rounded-xl p-4 ${T[tn as Tone].chip}`}><p className="text-sm font-semibold opacity-80">{l}</p><p className="text-2xl font-bold">{v}</p></div>
            ))}
          </CardContent>
          <CardFooter className="px-5"><p className="text-xs text-muted-foreground">ক্রয় তালিকায় আসল দাম ও ডেলিভারির চূড়ান্ত দাম মিলিয়ে হিসাব। এখানে ডেমো অনুমান ব্যবহার হয়েছে।</p></CardFooter>
        </Card>
      )}
    </Guard>
  );
}
