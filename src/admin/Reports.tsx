import { useMemo } from "react";
import { CircleX, MessageSquareWarning, Repeat, ShoppingBag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Guard, PageTitle } from "./AdminLayout";
import { T, lowIsGood, type Tone } from "./tone";
import { useDb } from "@/lib/store";
import { addDays, fmtShort, todayISO } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

const ratio = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const pct = (a: number, b: number) => (b ? `${toBn(Math.round((a / b) * 100))}%` : "—");

function Stat({ icon: Icon, tone, t, v, s }: { icon: typeof ShoppingBag; tone: Tone; t: string; v: string; s?: string }) {
  return (
    <Card className="flex flex-col gap-3 p-5 shadow-sm">
      <div className="flex items-center gap-3"><span className={`grid h-10 w-10 place-items-center rounded-lg ${T[tone].chip}`}><Icon size={20} /></span><span className="text-sm font-semibold text-muted-foreground">{t}</span></div>
      <p className="text-3xl font-bold leading-none">{v}</p>
      {s && <p className="text-[13px] text-muted-foreground">{s}</p>}
    </Card>
  );
}
function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return <Card className="p-5 shadow-sm"><h3 className="text-lg font-bold">{title}</h3>{sub && <p className="mb-4 text-sm text-muted-foreground">{sub}</p>}<div className={sub ? "" : "mt-4"}>{children}</div></Card>;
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
  const r = useMemo(() => {
    const today = todayISO();
    const valid = db.orders.filter((o) => o.status !== "cancelled");
    const days: { d: string; n: number }[] = [];
    for (let i = 13; i >= 0; i--) { const d = addDays(today, i - 12); days.push({ d, n: valid.filter((o) => o.deliveryDate === d).length }); }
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
  }, [db]);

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
  return (
    <Guard perm="reports">
      <PageTitle sub="অর্ডার, গ্রাহক আর সফলতার মাপকাঠি">রিপোর্ট</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={ShoppingBag} tone={r.total ? "blue" : "gray"} t="মোট অর্ডার (বাতিল বাদে)" v={toBn(r.total)} s={`${toBn(r.delivered.length)}টি ডেলিভারি হয়েছে`} />
        <Stat icon={Repeat} tone={repeatTone} t="রিপিট অর্ডার হার" v={pct(r.repeaters, r.users)} s={`${toBn(r.repeaters)}/${toBn(r.users)} ইউজার 2+ অর্ডার করেছেন`} />
        <Stat icon={CircleX} tone={lowIsGood(cancelPct, 5, 10)} t="বাতিলের হার" v={pct(r.cancelled.length, db.orders.length)} s={`${toBn(r.cancelled.length)}টি বাতিল`} />
        <Stat icon={MessageSquareWarning} tone={lowIsGood(complPct, 5, 10)} t="অভিযোগ/রিফান্ড হার" v={pct(db.complaints.length, r.delivered.length)} s={`${toBn(db.complaints.length)} অভিযোগ · ${toBn(r.refunded.length)} রিফান্ড`} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="দৈনিক অর্ডার" sub={`শেষ 14 দিন${cap ? ` · রং ক্ষমতা (${toBn(cap)}) অনুযায়ী: শতকরা 70-এর নিচে সবুজ, 90-এর ওপরে লাল` : ""}`}>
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
        <Panel title="বাতিলের কারণ">{r.reasons.length ? <Bars rows={r.reasons.map(([l, n]) => ({ l, n, tone: "amber" as Tone }))} /> : <p className="text-sm text-muted-foreground">কোনো বাতিল নেই</p>}</Panel>
        <Panel title="ফানেল (ইভেন্ট)" sub="ডানের শতাংশ: আগের ধাপ থেকে কতজন এসেছে (60%+ সবুজ, 30%+ হলুদ, নিচে লাল)">
          <Bars rows={funnel} />
          <p className="mt-4 text-sm text-muted-foreground">প্রথম → দ্বিতীয় অর্ডার রূপান্তর: <b className="text-foreground">{pct(r.repeaters, r.users)}</b></p>
        </Panel>
      </div>
      {db.settings.features.profitReport && (
        <Card className="mt-4 p-5 shadow-sm">
          <h3 className="mb-3 text-lg font-bold">লাভ-লস <span className="text-sm font-normal text-muted-foreground">(V2, আনুমানিক)</span></h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {[["ক্রয়মূল্য", taka(Math.round(r.buy)), "blue"], ["বিক্রয়মূল্য", taka(Math.round(r.sell)), "blue"], [profit >= 0 ? "লাভ" : "লস", taka(Math.round(Math.abs(profit))), profit > 0 ? "green" : profit < 0 ? "red" : "gray"]].map(([l, v, tn]) => (
              <div key={l} className={`rounded-xl p-4 ${T[tn as Tone].chip}`}><p className="text-sm font-semibold opacity-80">{l}</p><p className="text-2xl font-bold">{v}</p></div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">ক্রয় তালিকায় আসল দাম ও ডেলিভারির চূড়ান্ত দাম মিলিয়ে হিসাব। এখানে ডেমো অনুমান ব্যবহার হয়েছে।</p>
        </Card>
      )}
    </Guard>
  );
}
