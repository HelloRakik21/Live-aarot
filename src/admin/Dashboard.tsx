import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, CheckCircle2, MessageSquareWarning, PackageX, Phone, TrendingUp, Truck, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Guard, PageTitle } from "./AdminLayout";
import { T, type Tone } from "./tone";
import { OrderSheet } from "./OrderSheet";
import { useOrdering } from "@/lib/hooks";
import { STATUS_LABEL, effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtHM, todayISO } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

export default function Dashboard() {
  const db = useDb();
  const ord = useOrdering();
  const [sel, setSel] = useState<string | null>(null);
  const today = todayISO(), s = db.settings;
  const todays = db.orders.filter((o) => o.deliveryDate === today);
  const next = db.orders.filter((o) => o.deliveryDate === ord.deliveryDate && o.status !== "cancelled");
  const live = todays.filter((o) => o.status !== "cancelled");
  const done = live.filter((o) => ["delivered", "partial"].includes(o.status)).length;
  const counts = new Map<string, number>();
  todays.forEach((o) => counts.set(effStatus(o, s), (counts.get(effStatus(o, s)) ?? 0) + 1));
  const calls = db.orders.filter((o) => o.confirmCall === "pending" && o.status !== "cancelled");
  const openComplaints = db.complaints.filter((c) => ["open", "refund_requested", "approved"].includes(c.status));
  const pendingPay = db.orders.filter((o) => o.status === "delivered" && o.payStatus === "pending");
  const missing = db.orders.filter((o) => !["delivered", "cancelled"].includes(o.status) && o.items.some((i) => i.status === "unavailable"));
  const jumps = db.products.filter((p) => p.prevPrice > 0 && (p.price / p.prevPrice >= s.priceWarnMultiple || p.price / p.prevPrice <= 1 / s.priceWarnMultiple));
  const cod = live.filter((o) => o.payMethod === "cash" && !["delivered", "partial"].includes(o.status)).reduce((a, o) => a + o.totalEst, 0);
  const failed = counts.get("failed") ?? 0;
  const delPct = live.length ? (done / live.length) * 100 : 0;
  const delTone: Tone = !live.length ? "gray" : failed ? "red" : done === live.length ? "green" : "blue";
  const capPct = s.dailyCapacity ? (next.length / s.dailyCapacity) * 100 : 0;
  const capTone: Tone = capPct >= 90 ? "red" : capPct >= 70 ? "amber" : "green";
  const compTone: Tone = openComplaints.length >= 3 ? "red" : openComplaints.length ? "amber" : "green";
  const stats: { icon: typeof Truck; tone: Tone; label: string; value: string; sub: string; pct?: number; link?: string }[] = [
    { icon: Truck, tone: delTone, label: "আজকের ডেলিভারি", value: `${toBn(done)} / ${toBn(live.length)}`, sub: failed ? `${toBn(failed)}টি ব্যর্থ · সম্পন্ন (গতকাল নেওয়া অর্ডার)` : "সম্পন্ন (গতকাল নেওয়া অর্ডার)", pct: delPct },
    { icon: CalendarClock, tone: capTone, label: "আগামীকালের অর্ডার", value: toBn(next.length), sub: `${toBn(next.length)}/${toBn(s.dailyCapacity)} ক্ষমতা · আনুমানিক ${taka(next.reduce((a, o) => a + o.totalEst, 0))}`, pct: capPct },
    { icon: Wallet, tone: cod > 0 ? "amber" : "gray", label: "আদায় বাকি (নগদ)", value: taka(cod), sub: "আনুমানিক, এখনো পৌঁছায়নি" },
    { icon: compTone === "green" ? CheckCircle2 : AlertTriangle, tone: compTone, label: "অভিযোগ / রিফান্ড", value: toBn(openComplaints.length), sub: openComplaints.length ? "চলমান, দেখা দরকার" : "কিছু বাকি নেই", link: "/admin/complaints" },
  ];
  const todo: { n: number; t: string; icon: typeof Phone; sev: Tone; ids?: string[]; link?: string }[] = [
    { n: calls.length, t: "ফোন কনফার্মেশন বাকি", icon: Phone, sev: "amber", ids: calls.map((o) => o.id) },
    { n: openComplaints.length, t: "অভিযোগ/রিফান্ড চলমান", icon: MessageSquareWarning, sev: compTone, link: "/admin/complaints" },
    { n: pendingPay.length, t: "bKash পেমেন্ট ক্লিয়ার বাকি (পৌঁছেছে)", icon: Wallet, sev: "amber", ids: pendingPay.map((o) => o.id) },
    { n: missing.length, t: "বাজারে পাওয়া যায়নি — অর্ডার প্রভাবিত", icon: PackageX, sev: "red", ids: missing.map((o) => o.id) },
    { n: jumps.length, t: `অস্বাভাবিক দামের লাফ (${toBn(s.priceWarnMultiple)}× বা বেশি)`, icon: TrendingUp, sev: "red", link: "/admin/prices" },
  ];
  const STATUS_TONE: Record<string, Tone> = { delivered: "green", partial: "amber", out: "blue", packing: "blue", sourcing: "amber", placed: "gray", locked: "gray", failed: "red", cancelled: "gray", refund_processing: "amber", refunded: "gray" };
  const allClear = todo.every((x) => x.n === 0);
  return (
    <Guard perm="dashboard">
      <PageTitle sub={fmtDate(today)}>আজকের দিন</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((x) => (
          <Card key={x.label} className="flex flex-col gap-3 p-5 shadow-sm">
            <div className="flex items-center gap-3"><span className={`grid h-10 w-10 place-items-center rounded-lg ${T[x.tone].chip}`}><x.icon size={20} /></span><span className="text-sm font-semibold text-muted-foreground">{x.label}</span></div>
            <p className="text-3xl font-bold leading-none">{x.value}</p>
            {x.pct !== undefined && <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-all ${T[x.tone].bar}`} style={{ width: `${Math.min(100, x.pct)}%` }} /></div>}
            <p className="text-[13px] text-muted-foreground">{x.sub}</p>
            {x.link && <Link to={x.link} className="text-sm font-semibold text-primary hover:underline">দেখুন →</Link>}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="shadow-sm">
          <div className="flex items-center gap-2 border-b px-5 py-4"><h2 className="text-lg font-bold">করণীয়</h2>{allClear && <Badge variant="organic">সব ঠিক আছে</Badge>}</div>
          <ul className="divide-y">
            {todo.map((x) => (
              <li key={x.t} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className={`grid h-9 w-9 place-items-center rounded-full ${T[x.n ? x.sev : "green"].chip}`}>{x.n ? <x.icon size={17} /> : <CheckCircle2 size={17} />}</span>
                <span className="min-w-0 flex-1 text-[15px]">{x.t}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${T[x.n ? x.sev : "green"].chip}`}>{toBn(x.n)}</span>
                {x.n > 0 && (x.link ? <Button size="sm" variant="outline" asChild><Link to={x.link}>দেখুন</Link></Button> : <div className="flex flex-wrap gap-1.5">{x.ids!.slice(0, 4).map((id) => <Button key={id} size="sm" variant="outline" onClick={() => setSel(id)}>#{toBn(id.replace("AR-", ""))}</Button>)}</div>)}
              </li>
            ))}
          </ul>
          {jumps.length > 0 && <div className="border-t bg-muted/60 px-5 py-3 text-sm">{jumps.map((p) => <p key={p.id}>{p.bn}: {taka(p.prevPrice)} → {taka(p.price)}</p>)}</div>}
        </Card>

        <Card className="flex flex-col gap-4 p-5 shadow-sm">
          <h2 className="text-lg font-bold">আজকের স্ট্যাটাস</h2>
          <div className="flex flex-wrap gap-2">{counts.size ? [...counts.entries()].map(([k, n]) => <span key={k} className={`rounded-full px-2.5 py-1 text-xs font-bold ${T[STATUS_TONE[k] ?? "gray"].chip}`}>{STATUS_LABEL[k as keyof typeof STATUS_LABEL]}: {toBn(n)}</span>) : <span className="text-sm text-muted-foreground">আজ কোনো অর্ডার নেই</span>}</div>
          <p className="text-sm text-muted-foreground">{ord.reason === "market" ? `এখন বাজার-সময় — অর্ডার বন্ধ, খুলবে ${fmtHM(s.marketEnd)}-এ` : `Cut-off ${fmtHM(s.cutoff)}${ord.minutesToCutoff ? ` · বাকি ${toBn(Math.floor(ord.minutesToCutoff / 60))} ঘণ্টা ${toBn(ord.minutesToCutoff % 60)} মিনিট` : ""}`}</p>
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Button size="sm" asChild><Link to="/admin/packing">প্যাকিং</Link></Button>
            <Button size="sm" variant="outline" asChild><Link to="/admin/procurement">ক্রয় তালিকা</Link></Button>
            <Button size="sm" variant="outline" asChild><Link to="/admin/prices">দাম আপডেট</Link></Button>
            <Button size="sm" variant="outline" asChild><Link to="/admin/orders">অর্ডার</Link></Button>
          </div>
        </Card>
      </div>
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
