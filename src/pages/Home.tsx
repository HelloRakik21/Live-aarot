import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, MapPin, RefreshCw, ShieldCheck, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AreaPicker } from "@/components/AreaPicker";
import { cartFill } from "@/lib/actions";
import { useCustomer, useOrdering } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtDate } from "@/lib/time";
import { CATEGORIES } from "@/lib/types";

export default function Home() {
  const db = useDb();
  const user = useCustomer();
  const ord = useOrdering();
  const nav = useNavigate();
  const [areaOpen, setAreaOpen] = useState(false);
  const area = db.areas.find((a) => a.id === db.device.areaId);
  const mine = useMemo(() => db.orders.filter((o) => o.userPhone === user?.phone && o.status !== "cancelled"), [db.orders, user]);
  const last = mine[0];
  const regular = useMemo(() => {
    const m = new Map<string, number>();
    mine.forEach((o) => o.items.forEach((i) => m.set(i.productId, (m.get(i.productId) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([productId]) => ({ productId, qty: 1 }));
  }, [mine]);
  const fill = (items: { productId: string; qty: number }[], msg: string) => { const sk = cartFill(items); toast.success(msg + (sk.length ? ` (${sk.join(", ")} আজ নেই)` : "")); nav("/cart"); };
  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="grid items-center gap-8 rounded-3xl bg-primary p-6 sm:p-10 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-full bg-cta px-3.5 py-1.5 text-sm font-bold">আজ রাতে অর্ডার → কাল সকালে সবজি</span>
            <h1 className="text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">টাটকা সবজি, সকালে দরজায়</h1>
            <p className="max-w-xl text-lg text-secondary">আগের দিন অর্ডার করুন। আমরা সকালে বাজার থেকে কিনে আপনার বাসায় পৌঁছে দিই। টাকা দেবেন ডেলিভারির সময় — নগদ বা বিকাশে।</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" size="lg" className="h-12 min-w-64 justify-start" onClick={() => setAreaOpen(true)}><MapPin size={18} />{area ? area.bn : "আপনার এলাকা বাছাই করুন"}</Button>
              <Button variant="cta" size="lg" asChild><Link to="/products">সবজি দেখুন <ChevronRight size={18} /></Link></Button>
            </div>
            <p className="text-sm text-secondary">ডেলিভারি এলাকা: {db.areas.filter((a) => a.active).map((a) => a.bn).join(" · ")}</p>
          </div>
          <div className="overflow-hidden rounded-3xl bg-fresh">
            <iframe
              title="ডেলিভারি এলাকার ম্যাপ"
              className="h-72 w-full border-0 sm:h-80 lg:h-full lg:min-h-80"
              loading="lazy"
              referrerPolicy="no-referrer"
              src="https://www.openstreetmap.org/export/embed.html?bbox=90.340%2C23.725%2C90.390%2C23.785&layer=mapnik&marker=23.7560%2C90.3650"
            />
          </div>
        </div>
      </section>

      {user && db.settings.features.repeatOrder && last && (
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1"><h2 className="text-xl font-bold text-primary">স্বাগতম, {user.name}</h2><p className="text-muted-foreground">{ord.open ? `${fmtDate(ord.deliveryDate)} সকালের জন্য এক ক্লিকে অর্ডার সাজান` : "অর্ডার খুললে এক ক্লিকে সাজিয়ে নিতে পারবেন"}</p></div>
            <Button variant="cta" onClick={() => fill(last.items.map((i) => ({ productId: i.productId, qty: i.qty })), "গতবারের মতো কার্ট সাজানো হয়েছে")}><RefreshCw size={16} />গতবারের মতো অর্ডার করুন</Button>
            <Button variant="outline" onClick={() => fill(regular, "নিয়মিত তালিকার বাস্কেট কার্টে আছে")}>আমার নিয়মিত তালিকা</Button>
          </Card>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="mb-6 text-3xl font-bold text-primary">কীভাবে কাজ করে</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[["১. সবজি বাছুন", "এলাকা বাছাই করে কার্টে যোগ করুন। লগইন লাগবে না।"], ["২. অর্ডার নিশ্চিত করুন", "ঠিকানা আর সময় দিন। এখন কোনো টাকা দিতে হবে না।"], ["৩. সকালে বুঝে নিন", "বাজার থেকে কিনে আপনার দরজায়। হাতে পেয়ে নগদ বা বিকাশে দিন।"]].map(([t, d]) => (
            <Card key={t} className="flex flex-col gap-2 p-6"><h3 className="text-xl font-bold">{t}</h3><p className="text-muted-foreground">{d}</p></Card>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[[Truck, "বাজারদরে কেনা", "দাম আনুমানিক, সর্বশেষ হালনাগাদ সময়সহ দেখানো"], [Wallet, "ডেলিভারির সময় পেমেন্ট", "আগে কোনো টাকা নেই"], [ShieldCheck, "অভিযোগ ও রিফান্ড", "পৌঁছানোর পর ১ ঘণ্টার মধ্যে জানান"]].map(([Icon, t, d]) => {
            const I = Icon as typeof Truck; return <div key={t as string} className="flex items-start gap-3 rounded-xl bg-secondary p-4"><I className="mt-0.5 text-primary" size={22} /><div><p className="font-bold">{t as string}</p><p className="text-sm text-muted-foreground">{d as string}</p></div></div>;
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <h2 className="mb-4 text-2xl font-bold text-primary">ক্যাটাগরি</h2>
        <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <Button key={c.id} variant="outline" asChild><Link to={`/products?cat=${c.id}`}>{c.bn}</Link></Button>)}</div>
      </section>
      <AreaPicker open={areaOpen} onOpenChange={setAreaOpen} />
    </main>
  );
}
