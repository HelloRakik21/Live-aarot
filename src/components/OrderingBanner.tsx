import { useEffect, useState } from "react";
import { CalendarOff, Clock, CloudRain } from "lucide-react";
import { useCustomer, useOrdering } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { orderingState } from "@/lib/rules";
import { addDays, dhaka, fmtDate, fmtHM, parseHM } from "@/lib/time";
import { toBn } from "@/lib/utils";

export function useTick(ms = 30000) { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]); }

const unit = (n: number, u: string) => `${String(n).padStart(2, "0")}${u}`; // countdown stays in English digits/units

/** Slim promo-style bar: countdown box, headline + sub line, CTA, close. Colour gets more urgent as the cutoff nears. */
function ScheduleBar() {
  useTick(1000);
  const db = useDb();
  const user = useCustomer();
  const o = orderingState(db); // recomputed every second so the bar flips the moment a countdown ends
  const s = db.settings;
  const today = dhaka().date;
  const isoAt = (hm: string) => new Date(`${today}T${hm.padStart(5, "0")}:00+06:00`).getTime();
  const when = o.deliveryDate === addDays(today, 1) ? "কাল সকালে" : `${fmtDate(o.deliveryDate)} সকালে`;
  const name = user?.name ? `, ${user.name}` : "";
  let target = 0, title = "", sub = "", box = "bg-white text-foreground"; // bar is always light green; urgency shows on the countdown box
  if (o.open && o.minutesToCutoff > 0) {
    target = isoAt(s.cutoff);
    const left = Math.floor((target - Date.now()) / 1000);
    if (left <= 3600) { box = "bg-[#E5383B] text-white"; title = `শেষ সুযোগ${name}! অর্ডার প্রায় বন্ধ`; }
    else if (left <= 3 * 3600) { box = "bg-[#FFB020] text-foreground"; title = `সময় কমছে: আজ ${fmtHM(s.cutoff)}-এর মধ্যে অর্ডার করুন`; }
    else title = `আজ ${fmtHM(s.cutoff)}-এর মধ্যে অর্ডার করুন`;
    sub = `${when} ডেলিভারি পাবেন। টাকা দেবেন ডেলিভারির সময়।`;
  } else if (o.open) {
    // After cutoff / early morning: count down to when this ordering slot ends (market time starts).
    target = isoAt(s.marketStart) + (dhaka().minutes < parseHM(s.marketStart) ? 0 : 864e5);
    title = `এখন অর্ডার করুন${name}`; sub = `${when} ডেলিভারি পাবেন। টাকা দেবেন ডেলিভারির সময়।`;
  } else if (o.reason === "market") {
    target = isoAt(s.marketEnd); title = "বাজার-সময় চলছে"; sub = `অর্ডার আবার খুলবে ${fmtHM(s.marketEnd)}-এ।`;
  } else { title = "আজকের অর্ডার বন্ধ"; sub = "সীমা পূর্ণ, কাল আবার খুলবে।"; }
  const left = target ? Math.max(0, Math.floor((target - Date.now()) / 1000)) : 0;
  const clock = `${unit(Math.floor(left / 3600), "h")} : ${unit(Math.floor((left % 3600) / 60), "m")} : ${unit(left % 60, "s")}`;
  return (
    <div className="px-3 pt-2 sm:px-6">
      <div className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-lg bg-[#DDF3E3] px-4 py-2.5 text-center text-foreground sm:text-left`}>
        {target > 0 && <span className={`rounded-md ${box} px-3 py-1.5 font-mono text-lg font-bold tabular-nums leading-none shadow-sm sm:text-xl`} aria-label={`${clock} left`}>{clock}</span>}
        <div className="min-w-0">
          <p className="text-[15px] font-bold leading-snug sm:text-base">{title}</p>
          <p className="text-[13px] leading-snug text-foreground/75">{sub}</p>
        </div>
      </div>
    </div>
  );
}

export function OrderingBanner({ compact = false, topBar = false }: { compact?: boolean; topBar?: boolean }) {
  useTick();
  const db = useDb();
  const o = useOrdering();
  const s = db.settings;
  const cd = (m: number) => { const h = Math.floor(m / 60), mm = m % 60; return `${h ? toBn(h) + " ঘণ্টা " : ""}${toBn(mm)} মিনিট`; };
  return (
    <div className="flex flex-col">
      {s.delayBanner.on && <div className="flex items-center gap-2 bg-secondary px-4 py-2.5 text-[15px]"><CloudRain size={17} /> {s.delayBanner.text}</div>}
      {o.tomorrowOff && <div className="flex items-center gap-2 bg-error-soft px-4 py-2.5 text-[15px] text-destructive"><CalendarOff size={17} /> কাল ডেলিভারি বন্ধ ({o.tomorrowLabel})। এখন অর্ডার করলে {fmtDate(o.deliveryDate)} সকালে পাবেন।</div>}
      {topBar ? <ScheduleBar /> : <div className={`flex flex-wrap items-center justify-center gap-2 px-4 text-center ${topBar ? "py-2 text-[13px]" : "py-2.5 text-[15px]"} ${o.open ? (topBar ? "bg-primary text-primary-foreground" : "bg-warning-soft") : "bg-error-soft text-destructive"}`}>
        <Clock size={17} />
        {o.open ? <span>আজ <b>{fmtHM(s.cutoff)}</b>-এর মধ্যে অর্ডার করলে <b>{fmtDate(o.deliveryDate)}</b> সকালে পাবেন{o.minutesToCutoff > 0 && ` · বাকি ${cd(o.minutesToCutoff)}`}</span>
          : o.reason === "market" ? <span>এখন বাজার-সময় ({fmtHM(s.marketStart)}–{fmtHM(s.marketEnd)})। অর্ডার আবার খুলবে {fmtHM(s.marketEnd)}-এ · বাকি {cd(o.minutesToReopen)}</span>
          : <span>আজকের অর্ডার বন্ধ (সীমা পূর্ণ)। কাল আবার খুলবে।</span>}
        {!compact && !topBar && <span className="ml-auto text-sm text-muted-foreground">দাম আনুমানিক, বাজারদরে সামান্য বদলাতে পারে</span>}
      </div>}
    </div>
  );
}
