import { useMemo } from "react";
import { useDb } from "@/lib/store";
import { toBn } from "@/lib/utils";

/** Slim scrolling bar below the hero. Every line comes from real store data / site rules. */
export function TickerBar() {
  const db = useDb();
  const items = useMemo(() => {
    const areas = db.areas.filter((a) => a.active).map((a) => a.bn);
    const free = areas.length > 0 && db.areas.filter((a) => a.active).every((a) => (a.charge || db.settings.defaultDeliveryCharge) === 0);
    const list = ["আজ রাতে অর্ডার, কাল সকালে দরজায় টাটকা সবজি", "বাজারের আজকের দামে কেনা সবজি"];
    if (areas.length) list.push(`ডেলিভারি এলাকা: ${areas.join(" · ")}`);
    if (free) list.push("সব এলাকায় ডেলিভারি চার্জ ফ্রি");
    list.push("আগে কোনো টাকা নেই, ডেলিভারির সময় পেমেন্ট");
    list.push(`সবজি ঠিক না হলে পৌঁছানোর ${toBn(db.settings.complaintWindowMin)} মিনিটের মধ্যে জানান`);
    return list;
  }, [db.areas, db.settings.defaultDeliveryCharge, db.settings.complaintWindowMin]);
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <li key={i} className="flex items-center whitespace-nowrap">
          <span className="px-6 text-sm font-medium text-foreground sm:text-[15px]">{t}</span>
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[#D32F2F]" />
        </li>
      ))}
    </ul>
  );
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-4 sm:px-6" aria-label="তথ্য">
      <div className="ticker flex items-stretch overflow-hidden rounded-xl border border-ticker-border bg-ticker">
        <span className="relative z-10 flex shrink-0 items-center gap-2 bg-ticker px-4 py-3 text-sm font-extrabold text-[color:var(--ticker-live,#ff939b)] shadow-[8px_0_8px_-4px_var(--ticker)] sm:text-[15px]"><span aria-hidden className="size-2 rounded-full bg-[#D32F2F]" />লাইভ আড়ৎ</span>
        <div className="flex min-w-0 flex-1 items-center overflow-hidden">
          <div className="ticker-track flex w-max items-center">{row(false)}{row(true)}</div>
        </div>
      </div>
    </section>
  );
}
