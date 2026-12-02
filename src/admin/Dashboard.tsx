import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Guard, PageTitle } from "./AdminLayout";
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
  return (
    <Guard perm="dashboard">
      <PageTitle>আজকের দিন — {fmtDate(today)}</PageTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardContent className="flex flex-col gap-3">
          <CardTitle>আজকের ডেলিভারি (গতকাল নেওয়া অর্ডার)</CardTitle>
          <p className="text-4xl font-bold text-primary">{toBn(done)} / {toBn(live.length)} <span className="text-base font-normal text-muted-foreground">সম্পন্ন</span></p>
          <div className="flex flex-wrap gap-2">{[...counts.entries()].map(([k, n]) => <Badge key={k} variant="default">{STATUS_LABEL[k as keyof typeof STATUS_LABEL]}: {toBn(n)}</Badge>)}</div>
          <p className="text-sm text-muted-foreground">আদায় বাকি (নগদ, আনুমানিক): {taka(cod)}</p>
          <div className="flex gap-2"><Button size="sm" asChild><Link to="/admin/packing">প্যাকিং ও ডেলিভারি</Link></Button><Button size="sm" variant="outline" asChild><Link to="/admin/procurement">ক্রয় তালিকা</Link></Button></div>
        </CardContent></Card>
        <Card><CardContent className="flex flex-col gap-3">
          <CardTitle>আগামীকালের প্রস্তুতি ({fmtDate(ord.deliveryDate)})</CardTitle>
          <p className="text-4xl font-bold text-primary">{toBn(next.length)} <span className="text-base font-normal text-muted-foreground">অর্ডার · আনুমানিক {taka(next.reduce((a, o) => a + o.totalEst, 0))}</span></p>
          <p className="text-sm text-muted-foreground">{ord.reason === "market" ? `এখন বাজার-সময় — অর্ডার বন্ধ, খুলবে ${fmtHM(s.marketEnd)}-এ` : `cut-off ${fmtHM(s.cutoff)}${ord.minutesToCutoff ? ` · বাকি ${toBn(Math.floor(ord.minutesToCutoff / 60))} ঘণ্টা ${toBn(ord.minutesToCutoff % 60)} মিনিট` : ""}`} · ক্ষমতা {toBn(next.length)}/{toBn(s.dailyCapacity)}</p>
          <div className="flex gap-2"><Button size="sm" asChild><Link to="/admin/prices">দাম আপডেট</Link></Button><Button size="sm" variant="outline" asChild><Link to="/admin/orders">অর্ডার দেখুন</Link></Button></div>
        </CardContent></Card>
      </div>

      <h2 className="mb-3 mt-8 text-xl font-bold">নজর দিন</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {[
          { n: calls.length, t: "ফোন কনফার্মেশন বাকি", icon: Phone, ids: calls.map((o) => o.id) },
          { n: openComplaints.length, t: "অভিযোগ/রিফান্ড চলমান", icon: AlertTriangle, link: "/admin/complaints" },
          { n: pendingPay.length, t: "bKash পেমেন্ট ক্লিয়ার বাকি (পৌঁছেছে)", icon: AlertTriangle, ids: pendingPay.map((o) => o.id) },
          { n: missing.length, t: "বাজারে পাওয়া যায়নি — অর্ডার প্রভাবিত", icon: AlertTriangle, ids: missing.map((o) => o.id) },
        ].map((x) => (
          <Card key={x.t} className="p-4"><div className="flex items-center gap-3">{x.n ? <x.icon className="text-destructive" size={20} /> : <CheckCircle2 className="text-success" size={20} />}<span className="flex-1">{x.t}</span><Badge variant={x.n ? "sale" : "organic"}>{toBn(x.n)}</Badge></div>
            {x.n > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{x.link ? <Button size="sm" variant="outline" asChild><Link to={x.link}>দেখুন</Link></Button> : x.ids!.slice(0, 6).map((id) => <Button key={id} size="sm" variant="outline" onClick={() => setSel(id)}>#{toBn(id.replace("AR-", ""))}</Button>)}</div>}
          </Card>
        ))}
        <Card className="p-4 md:col-span-2"><div className="flex items-center gap-3">{jumps.length ? <AlertTriangle className="text-destructive" size={20} /> : <CheckCircle2 className="text-success" size={20} />}<span className="flex-1">অস্বাভাবিক দামের লাফ ({toBn(s.priceWarnMultiple)}× বা তার বেশি)</span><Badge variant={jumps.length ? "sale" : "organic"}>{toBn(jumps.length)}</Badge></div>{jumps.map((p) => <p key={p.id} className="mt-1 text-sm">{p.bn}: {taka(p.prevPrice)} → {taka(p.price)} — <Link className="underline" to="/admin/prices">যাচাই করুন</Link></p>)}</Card>
      </div>
      <OrderSheet id={sel} onClose={() => setSel(null)} />
    </Guard>
  );
}
