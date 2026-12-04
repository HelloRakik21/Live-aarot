import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, MapPin, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import heroImg from "@/assets/hero.jpg";
import { AreaMap } from "@/components/AreaMap";
import { AreaPicker } from "@/components/AreaPicker";
import { OfferBanners } from "@/components/OfferBanners";
import { Carousel } from "@/components/Carousel";
import { ProductCard } from "@/components/ProductCard";
import { priceDelta } from "@/lib/rules";
import { cartFill, selectArea } from "@/lib/actions";
import { useCustomer, useOrdering } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtDate } from "@/lib/time";

const howImg = Object.values(import.meta.glob("/src/assets/how-it-works.*", { eager: true, query: "?url", import: "default" }))[0] as string | undefined;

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
  const shelves: [string, string, typeof db.products][] = useMemo(() => {
    const act = db.products.filter((p) => p.active);
    return [
      ["আজকের সেরা", "/products?tag=আজকের সেরা", act.filter((p) => p.tags.includes("আজকের সেরা"))],
      ["দাম কমেছে", "/products?tag=দাম কমেছে", act.filter((p) => priceDelta(p) < 0)],
      ["মৌসুমি", "/products?tag=মৌসুমি", act.filter((p) => p.tags.includes("মৌসুমি"))],
      ["নিত্যপ্রয়োজনীয়", "/products?cat=essential", act.filter((p) => p.category === "essential")],
    ];
  }, [db.products]);
  const fill = (items: { productId: string; qty: number }[], msg: string) => { const sk = cartFill(items); toast.success(msg + (sk.length ? ` (${sk.join(", ")} আজ নেই)` : "")); nav("/cart"); };
  return (
    <main>
      <section className="mx-auto max-w-[1240px] px-4 pt-6 sm:px-6">
        <div className="grid items-center gap-8 rounded-2xl bg-fresh p-6 sm:p-10 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-full bg-cta px-3.5 py-1.5 text-sm font-bold text-foreground">আজ রাতে অর্ডার → কাল সকালে সবজি</span>
            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">টাটকা সবজি, সকালে দরজায়</h1>
            <p className="max-w-xl text-lg text-white/80">আগের দিন অর্ডার করুন। আমরা সকালে বাজার থেকে কিনে আপনার বাসায় পৌঁছে দিই। টাকা দেবেন ডেলিভারির সময় — নগদ বা বিকাশে।</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" size="lg" className="h-12 min-w-64 justify-start rounded-full" onClick={() => setAreaOpen(true)}><MapPin size={18} />{area ? area.bn : "আপনার এলাকা বাছাই করুন"}</Button>
              <Button size="lg" className="rounded-full" asChild><Link to="/products">সবজি দেখুন <ChevronRight size={18} /></Link></Button>
            </div>
          </div>
          <img src={heroImg} alt="ফ্ল্যাটের দরজায় টাটকা সবজির ব্যাগ বুঝে নিচ্ছেন একজন গ্রাহক" className="order-first aspect-[16/10] w-full rounded-xl object-cover object-[50%_40%] lg:order-none lg:aspect-[4/3]" />
        </div>
      </section>

      {user && db.settings.features.repeatOrder && last && (
        <section className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6">
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex-1"><h2 className="text-xl font-bold">স্বাগতম, {user.name}</h2><p className="text-muted-foreground">{ord.open ? `${fmtDate(ord.deliveryDate)} সকালের জন্য এক ক্লিকে অর্ডার সাজান` : "অর্ডার খুললে এক ক্লিকে সাজিয়ে নিতে পারবেন"}</p></div>
            <Button variant="cta" onClick={() => fill(last.items.map((i) => ({ productId: i.productId, qty: i.qty })), "গতবারের মতো কার্ট সাজানো হয়েছে")}><RefreshCw size={16} />গতবারের মতো অর্ডার করুন</Button>
            <Button variant="outline" onClick={() => fill(regular, "নিয়মিত তালিকার বাস্কেট কার্টে আছে")}>আমার নিয়মিত তালিকা</Button>
          </Card>
        </section>
      )}

      <OfferBanners />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {shelves.map(([title, to, items]) => items.length > 0 && (
          <Carousel key={title} title={title} to={to}>{items.map((p, i) => <div key={p.id} className="w-40 shrink-0 snap-start sm:w-44"><ProductCard p={p} i={i} /></div>)}</Carousel>
        ))}
      </div>

      <section className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-6">
        <div className="grid items-center gap-6 rounded-2xl border bg-white p-6 sm:p-8 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold">আমরা কোথায় ডেলিভারি দিই</h2>
            <p className="text-lg text-muted-foreground">ম্যাপে আপনার এলাকায় ক্লিক করুন। সেই এলাকার জন্য সবজি আর ডেলিভারি সময় দেখাবে।</p>
            <div className="flex flex-wrap gap-2">
              {db.areas.filter((a) => a.active).map((a) => (
                <button key={a.id} onClick={() => selectArea(a.id)} aria-pressed={area?.id === a.id} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${area?.id === a.id ? "border-foreground bg-foreground text-white" : "bg-white hover:bg-accent"}`}>{a.bn}</button>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-xl"><AreaMap /></div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
        <h2 className="mb-6 text-2xl font-bold">কীভাবে কাজ করে</h2>
        <div className="overflow-hidden rounded-xl">
          {howImg ? <img src={howImg} alt="" className="h-56 w-full object-cover object-[50%_42%] sm:h-80" /> : (
            <div aria-hidden className="grid h-56 place-items-center bg-gradient-to-br from-[#F4A261] via-[#F6B26B] to-[#E9C46A] sm:h-80">
              <div className="flex gap-2 text-6xl sm:gap-4 sm:text-8xl">{["🍅", "🥕", "🥬", "🍆", "🥔", "🌶️"].map((e) => <span key={e} className="drop-shadow">{e}</span>)}</div>
            </div>
          )}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[["১. সবজি বাছুন", "এলাকা বাছাই করে কার্টে যোগ করুন। লগইন লাগবে না। দাম বাজারদরে আনুমানিক।"], ["২. অর্ডার নিশ্চিত করুন", "ঠিকানা আর সময় দিন। এখন কোনো টাকা দিতে হবে না।"], ["৩. সকালে বুঝে নিন", "বাজার থেকে কিনে আপনার দরজায়। হাতে পেয়ে নগদ বা বিকাশে দিন।"], ["৪. অভিযোগ ও রিফান্ড", "পৌঁছানোর পর ১ ঘণ্টার মধ্যে জানান।"]].map(([t, d]) => (
            <div key={t} className="flex flex-col gap-6 rounded-xl bg-muted p-6">
              <h3 className="text-2xl font-bold leading-snug">{t}</h3>
              <p className="text-lg leading-snug">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <AreaPicker open={areaOpen} onOpenChange={setAreaOpen} />
    </main>
  );
}
