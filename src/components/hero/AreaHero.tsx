import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, ChevronDown, MapPin, Pause, Play, ShoppingBag, Truck } from "lucide-react";
import city from "@/assets/aarot-city.jpg";
import mobileCity from "@/assets/aarot-city-mobile.jpg";
import { AreaPicker } from "@/components/AreaPicker";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtHM } from "@/lib/time";
import type { Order, OrderStatus } from "@/lib/types";
import { taka } from "@/lib/utils";
import { CityMotion } from "./CityMotion";
import "./city.css";

const states: Partial<Record<OrderStatus, string>> = {
  placed: "অর্ডার গৃহীত",
  locked: "অর্ডার গৃহীত",
  sourcing: "বাজার চলছে",
  packing: "প্যাক হচ্ছে",
  out: "ডেলিভারি পথে",
  delivered: "পৌঁছে গেছে",
};

function OrderBubbles({ paused }: { paused: boolean }) {
  const { areas, orders } = useDb();
  // One update per neighborhood. Never expose addresses, names or order IDs.
  const updates = useMemo(() => {
    const latest = new Map<string, Order>();
    for (const order of orders) {
      if (!states[order.status]) continue;
      const id = order.addr.areaId;
      const previous = latest.get(id);
      if (!previous || previous.createdAt < order.createdAt) latest.set(id, order);
    }
    return areas.filter((area) => area.active && latest.has(area.id))
      .map((area) => ({ area, order: latest.get(area.id)! }))
      .sort((a, b) => b.order.createdAt - a.order.createdAt);
  }, [areas, orders]);

  const [offset, setOffset] = useState(0);
  const newest = updates[0]?.order.createdAt;
  useEffect(() => setOffset(0), [newest]);
  useEffect(() => {
    if (paused || updates.length <= 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setOffset((i) => (i + 2) % updates.length);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [newest, updates.length, paused]);
  const visible = [...updates.slice(offset), ...updates.slice(0, offset)].slice(0, 4);

  return (
    <ul aria-label="এলাকাভিত্তিক অর্ডারের খবর" className="pointer-events-none absolute inset-0">
      {visible.map(({ area, order }, i) => {
        const Icon = order.status === "out" ? Truck : ShoppingBag;
        return (
          <li key={i + area.id + order.createdAt} className="city-bubble" style={{ animationDelay: `${i * 240}ms` }}>
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-[#dcf8b4] text-[#205528] sm:size-10">
              <Icon size={19} aria-hidden />
              <Check aria-hidden strokeWidth={3.5} className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full border-2 border-white bg-primary p-px text-white" />
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm sm:text-base">{area.bn}</strong>
              <span className="block truncate text-xs font-medium text-[#374352]">{states[order.status]}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function AreaHero() {
  const { areas, device, settings } = useDb();
  const { charge } = useCart();
  const reduce = useReducedMotion();
  const [pauseOverride, setPauseOverride] = useState<boolean | null>(null);
  const paused = pauseOverride ?? !!reduce;
  const [pickerOpen, setPickerOpen] = useState(false);
  const area = areas.find((a) => a.active && a.id === device.areaId);
  return (
    <section aria-labelledby="hero-h" data-paused={paused} className="city-hero relative isolate overflow-hidden bg-[#f7f7f9] text-[#13181c]">
      <picture>
        <source media="(max-width: 639px)" srcSet={mobileCity} />
        <img src={city} alt="" fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover object-bottom" />
      </picture>
      <CityMotion paused={paused} />
      <div className="city-intro relative mx-auto flex flex-col items-center px-3 text-center">
        <p className="text-base font-semibold text-[#374352] sm:text-xl lg:text-2xl">{fmtHM(settings.cutoff).replace(/টা$/, "টার").replace(/(\d|[০-৯])$/, "$1-এর")} মধ্যে অর্ডার দিন</p>
        <h1 id="hero-h" className="mt-2 font-extrabold leading-[1.32]">সকালে <span className="text-[#095738]">টাটকা বাজার</span></h1>
        <div className="city-actions mt-5 flex max-w-full items-center gap-2 sm:gap-3">
          <Button asChild variant="cta" className="h-12 shrink-0 px-5 text-base font-bold focus-visible:ring-primary-hover sm:h-14 sm:px-7 sm:text-lg">
            <Link to="/products">
              বাজার করুন <ArrowUpRight size={20} aria-hidden />
            </Link>
          </Button>
          <button type="button" onClick={() => setPickerOpen(true)} className="flex h-12 min-w-0 items-center gap-1.5 rounded-full border border-white/70 bg-white/75 px-3 text-sm font-semibold text-[#182028] shadow-md backdrop-blur-md transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-hover sm:h-14 sm:px-5 sm:text-base">
            <MapPin size={17} className="shrink-0" aria-hidden />
            <span className="truncate">{area ? area.bn : "এলাকা বাছুন"}</span>
            <ChevronDown size={16} className="shrink-0" aria-hidden />
          </button>
        </div>
        {area && <p role="status" className="mt-2 text-sm font-semibold text-[#334338]">{charge ? `ডেলিভারি চার্জ ${taka(charge)}` : "ফ্রি ডেলিভারি"}</p>}
      </div>
      <OrderBubbles paused={paused} />
      <button type="button" className="absolute right-2 top-2 grid size-10 place-items-center rounded-full bg-white/70 text-[#344957] shadow-sm hover:bg-white focus-visible:ring-2 sm:right-4 sm:top-4"
        aria-label={paused ? "অ্যানিমেশন চালু করুন" : "অ্যানিমেশন থামান"} onClick={() => setPauseOverride(!paused)}>
        {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
      </button>
      <AreaPicker open={pickerOpen} onOpenChange={setPickerOpen} />
    </section>
  );
}
