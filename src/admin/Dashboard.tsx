import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, ClipboardList, Clock, MessageSquareWarning, PackageX, Phone, ShoppingBag, Tag, TrendingUp, Truck, Wallet } from "lucide-react";
import { can } from "@/lib/perms";
import { OrderChip } from "@/components/StatusBadge";
import type { OrderStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Guard, NAV, PageTitle } from "./AdminLayout";
import { StatCard, type StatCardProps } from "./StatCard";
import { T, type Tone } from "./tone";
import { OrderSheet } from "./OrderSheet";
import { useOrdering, useStaff } from "@/lib/hooks";
import { STATUS_LABEL, effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate, fmtShort, fmtHM, todayISO } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

export default function Dashboard() {
  const db = useDb();
  const ord = useOrdering();
  const role = useStaff()?.role;
  const accessible = (to?: string) => NAV.some(n => n.to === to && can(role, n.perm));
  const [expanded, setExpanded] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const today = todayISO(), s = db.settings;
  const todays = db.orders.filter((o) => o.deliveryDate === today);
  const next = db.orders.filter((o) => o.deliveryDate === ord.deliveryDate && o.status !== "cancelled");
  const live = todays.filter((o) => o.status !== "cancelled");
  const done = live.filter((o) => ["delivered", "partial"].includes(o.status)).length;
  const counts = new Map<string, number>();
  todays.forEach((o) => counts.set(effStatus(o, s), (counts.get(effStatus(o, s)) ?? 0) + 1));
  const placed = db.orders.filter(o => effStatus(o, s) === "placed");
  const calls = db.orders.filter((o) => o.confirmCall === "pending" && o.status !== "cancelled");
  const openComplaints = db.complaints.filter((c) => ["open", "refund_requested", "approved"].includes(c.status));
  const pendingPay = db.orders.filter((o) => ["delivered", "partial"].includes(o.status) && o.payStatus === "pending");
  const missing = db.orders.filter((o) => !["delivered", "cancelled"].includes(o.status) && o.items.some((i) => i.status === "unavailable"));
  const jumps = db.products.filter((p) => p.prevPrice > 0 && (p.price / p.prevPrice >= s.priceWarnMultiple || p.price / p.prevPrice <= 1 / s.priceWarnMultiple));
  const cod = live.filter((o) => o.payMethod === "cash" && !["delivered", "partial"].includes(o.status)).reduce((a, o) => a + o.totalEst, 0);
  const failed = counts.get("failed") ?? 0;
  const delPct = live.length ? (done / live.length) * 100 : 0;
  const delTone: Tone = !live.length ? "gray" : failed ? "red" : done === live.length ? "green" : "blue";
  const capPct = s.dailyCapacity ? (next.length / s.dailyCapacity) * 100 : 0;
  const capTone: Tone = capPct >= 90 ? "red" : capPct >= 70 ? "amber" : "green";
  const compTone: Tone = openComplaints.length >= 3 ? "red" : openComplaints.length ? "amber" : "green";
  type Stat = StatCardProps;
  const nextEst = next.reduce((a, o) => a + o.totalEst, 0);
  const stats: Stat[] = [
    { icon: Truck, tone: delTone, label: "আজকের ডেলিভারি", ...(live.length ? { value: `${toBn(done)} / ${toBn(live.length)}`, unit: "সম্পন্ন", sub: failed ? `${toBn(failed)}টি ব্যর্থ হয়েছে` : done === live.length ? "আজকের সব ডেলিভারি শেষ" : `বাকি ${toBn(live.length - done)}টি`, bar: { pct: delPct, caption: `${toBn(Math.round(delPct))}% সম্পন্ন` } } : { value: "০", unit: "অর্ডার", sub: "আজ ডেলিভারির কোনো অর্ডার নেই" }), to: "/admin/packing" },
    { icon: CalendarClock, tone: capTone, label: `অর্ডার · ${fmtShort(ord.deliveryDate)}`, value: toBn(next.length), unit: "অর্ডার", sub: `আনুমানিক ${taka(nextEst)}`, bar: s.dailyCapacity ? { pct: capPct, caption: `সীমা ${toBn(s.dailyCapacity)}` } : undefined, to: "/admin/orders" },
    { icon: Wallet, tone: cod > 0 ? "amber" : "gray", label: "ক্যাশ আদায় বাকি", value: taka(cod), sub: cod > 0 ? "আনুমানিক বাকি" : "কিছু বাকি নেই", to: "/admin/orders" },
    { icon: compTone === "green" ? CheckCircle2 : AlertTriangle, tone: compTone, label: "অভিযোগ/রিফান্ড", value: toBn(openComplaints.length), unit: "চলমান", sub: openComplaints.length ? "দেখা দরকার" : "কিছু বাকি নেই", to: "/admin/complaints" },
  ];
  const todo: { n: number; t: string; icon: typeof Phone; sev: Tone; ids?: string[]; link?: string }[] = [
    { n: placed.length, t: "নতুন অর্ডার", icon: ClipboardList, sev: "blue", ids: placed.map(o => o.id) },
    { n: calls.length, t: "ফোন কনফার্মেশন বাকি", icon: Phone, sev: "amber", ids: calls.map((o) => o.id) },
    { n: openComplaints.length, t: "অভিযোগ/রিফান্ড চলমান", icon: MessageSquareWarning, sev: compTone, link: "/admin/complaints" },
    { n: pendingPay.length, t: "পেমেন্ট ক্লিয়ার বাকি (পৌঁছেছে)", icon: Wallet, sev: "amber", ids: pendingPay.map((o) => o.id) },
    { n: missing.length, t: "বাজারে পাওয়া যায়নি — অর্ডার প্রভাবিত", icon: PackageX, sev: "red", ids: missing.map((o) => o.id) },
    { n: jumps.length, t: `অস্বাভাবিক দামের লাফ (${toBn(s.priceWarnMultiple)}× বা বেশি)`, icon: TrendingUp, sev: "red", link: "/admin/prices" },
  ];
  const pending = todo.filter(x => x.n > 0 && accessible(x.link ?? "/admin/orders"));
  const allClear = !pending.length;
  const shortcuts = [
    { to: "/admin/procurement", l: "ক্রয় তালিকা", I: ShoppingBag },
    { to: "/admin/prices", l: "দাম আপডেট", I: Tag },
    { to: "/admin/orders", l: "সব অর্ডার", I: ClipboardList },
    { to: "/admin/complaints", l: "অভিযোগ ও রিফান্ড", I: MessageSquareWarning },
  ].filter(x => accessible(x.to));
  return (
    <Guard perm="dashboard">
      <PageTitle sub={fmtDate(today)}>আজকের দিন</PageTitle>
      <div className="admin-stats">
        {stats.map((x) => <StatCard key={x.label} {...x} to={accessible(x.to) ? x.to : undefined} />)}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(17rem,1fr)] lg:items-start">
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b py-3.5">
            <CardTitle className="text-base font-semibold leading-tight">করণীয়</CardTitle>
            <CardDescription>আজ যেসব বিষয়ে আপনার নজর দরকার</CardDescription>
            <CardAction><span className={`text-[13px] ${allClear ? "text-success" : "text-muted-foreground"}`}>{allClear ? "সব ঠিক আছে" : `${toBn(pending.length)}টি বিষয় বাকি`}</span></CardAction>
          </CardHeader>
          {allClear && <div className="flex flex-col items-center gap-2 bg-linear-to-b from-card to-accent/40 px-5 py-6 text-center sm:py-10"><span className={`grid size-12 place-items-center rounded-full ${T.green.chip}`}><CheckCircle2 size={24} /></span><p className="font-bold">এখন কোনো জরুরি কাজ নেই</p><p className="text-sm text-muted-foreground">নতুন কোনো বিষয় নজরে এলে এখানে দেখাবে।</p></div>}
          <ul className="divide-y">
            {pending.map((x) => (
              <li key={x.t} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${T[x.sev].chip}`}><x.icon size={16} /></span>
                <span className="min-w-0 flex-[1_1_9rem] text-[15px] font-semibold">{x.t}</span>
                <span className="text-sm tabular-nums text-muted-foreground">{toBn(x.n)}টি</span>
                {x.link ? (
                  <Button size="sm" variant="outline" asChild><Link to={x.link}>দেখুন</Link></Button>
                ) : (
                  <div className="flex w-full flex-wrap items-center gap-2">
                    {x.ids?.slice(0, expanded.includes(x.t) ? undefined : 4).map((id) => (
                      <Button key={id} size="sm" variant="outline" className="tabular-nums" onClick={() => setSel(id)}>#{toBn(id.replace("AR-", ""))}</Button>
                    ))}
                    {x.n > 4 && (
                      <Button variant="ghost" size="sm" className="text-primary" aria-expanded={expanded.includes(x.t)}
                        onClick={() => setExpanded(keys => keys.includes(x.t) ? keys.filter(key => key !== x.t) : [...keys, x.t])}>
                        {expanded.includes(x.t) ? "কম দেখুন" : `আরও ${toBn(x.n - 4)}টি`}
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {accessible("/admin/prices") && jumps.length > 0 && <CardFooter className="flex-col items-start gap-1 border-t bg-muted/60 px-5 py-3 text-sm">{jumps.map((p) => <p key={p.id}>{p.bn}: {taka(p.prevPrice)} → {taka(p.price)}</p>)}</CardFooter>}
        </Card>

        <Card className="gap-0 self-start overflow-hidden py-0">
          <div className="flex flex-col gap-0.5 border-b px-5 py-3">
            <h2 className="text-base font-semibold leading-6">আজকের স্ট্যাটাস</h2>
            <p className="flex items-center gap-1.5 text-sm leading-5 text-muted-foreground"><Clock size={15} className="shrink-0" />{ord.reason === "market" ? `এখন বাজার-সময় — অর্ডার বন্ধ, খুলবে ${fmtHM(s.marketEnd)}-এ` : `অর্ডার শেষ ${fmtHM(s.cutoff)}${ord.minutesToCutoff ? ` · বাকি ${toBn(Math.floor(ord.minutesToCutoff / 60))} ঘণ্টা ${toBn(ord.minutesToCutoff % 60)} মিনিট` : ""}`}</p>
          </div>
          <div className="px-5 py-3">
            {counts.size ? <ul className="flex flex-col gap-2">{[...counts.entries()].map(([k, n]) => <li key={k} className="flex items-center justify-between gap-3"><OrderChip status={k as OrderStatus}>{STATUS_LABEL[k as keyof typeof STATUS_LABEL]}</OrderChip><span className="text-base font-semibold tabular-nums">{toBn(n)}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">আজ কোনো অর্ডার নেই</p>}
          </div>
          <div className="flex flex-col gap-2 border-t px-5 py-3">
            {can(role, "packing") && <Button asChild><Link to="/admin/packing"><Truck size={16} />প্যাকিং খুলুন</Link></Button>}
            <nav aria-label="দ্রুত লিঙ্ক" className="-mx-2 flex flex-col">
              {shortcuts.map(({ to, l, I }) => <Link key={to} to={to} className="group flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><I size={16} className="text-muted-foreground" /><span className="flex-1">{l}</span><ChevronRight size={16} className="text-muted-foreground transition-transform group-hover:translate-x-0.5" /></Link>)}
            </nav>
          </div>
        </Card>
      </div>
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
