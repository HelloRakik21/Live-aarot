import { useEffect, useState } from "react";
import { CalendarOff, Clock, CloudRain } from "lucide-react";
import { useOrdering } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtDate, fmtHM } from "@/lib/time";
import { toBn } from "@/lib/utils";

export function useTick(ms = 30000) { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]); }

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
      <div className={`flex flex-wrap items-center justify-center gap-2 px-4 text-center ${topBar ? "py-2 text-[13px]" : "py-2.5 text-[15px]"} ${o.open ? (topBar ? "bg-primary text-primary-foreground" : "bg-warning-soft") : "bg-error-soft text-destructive"}`}>
        <Clock size={17} />
        {o.open ? <span>আজ <b>{fmtHM(s.cutoff)}</b>-এর মধ্যে অর্ডার করলে <b>{fmtDate(o.deliveryDate)}</b> সকালে পাবেন{o.minutesToCutoff > 0 && ` · বাকি ${cd(o.minutesToCutoff)}`}</span>
          : o.reason === "market" ? <span>এখন বাজার-সময় ({fmtHM(s.marketStart)}–{fmtHM(s.marketEnd)})। অর্ডার আবার খুলবে {fmtHM(s.marketEnd)}-এ · বাকি {cd(o.minutesToReopen)}</span>
          : <span>আজকের অর্ডার বন্ধ (সীমা পূর্ণ)। কাল আবার খুলবে।</span>}
        {!compact && !topBar && <span className="ml-auto text-sm text-muted-foreground">দাম আনুমানিক, বাজারদরে সামান্য বদলাতে পারে</span>}
      </div>
    </div>
  );
}
