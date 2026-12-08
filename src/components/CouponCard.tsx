import { useState } from "react";
import type { Coupon } from "@/lib/settings";
import { cn, fmtNum, taka } from "@/lib/utils";

type Offer = { error: string; saved: number };

const strip = (c: Coupon) => (c.kind === "percent" ? `${fmtNum(c.value)}% ছাড়` : c.kind === "amount" ? `${taka(c.value)} ছাড়` : "ফ্রি ডেলিভারি");
const about = (c: Coupon) => {
  const min = c.minOrder > 0 ? ` ${taka(c.minOrder)}-এর বেশি অর্ডারে` : "";
  const what = c.kind === "percent" ? `${fmtNum(c.value)}% ছাড়` : c.kind === "amount" ? `${taka(c.value)} ছাড়` : "ফ্রি ডেলিভারি";
  return `কোড ${c.code} ব্যবহার করে${min} ${what} পান।`;
};

/** Ticket-style coupon: vertical colour strip with notches, code, savings line, terms. */
export function CouponCard({ c, offer, to, onApply }: { c: Coupon; offer: Offer; to: number; onApply: () => void }) {
  const [more, setMore] = useState(false);
  const ok = !offer.error;
  return (
    <div className={cn("relative flex min-h-[8.5rem] min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm transition", !ok && "cursor-not-allowed select-none bg-muted/60 shadow-none")} aria-disabled={!ok || undefined}>
      <div className={cn("relative grid w-9 shrink-0 place-items-center bg-gradient-to-b sm:w-12", ok ? "from-orange-500 to-orange-600" : "from-neutral-400 to-neutral-500 dark:from-neutral-600 dark:to-neutral-700")}>
        <span className="whitespace-nowrap text-[13px] font-black tracking-wide text-white sm:text-[15px] [writing-mode:vertical-rl] rotate-180">{strip(c)}</span>
        {[18, 50, 82].map((t) => <span key={t} aria-hidden className="absolute -left-1.5 size-3 rounded-full bg-card shadow-[inset_0_0_0_1px_var(--border)]" style={{ top: `${t}%` }} />)}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5">
          <p className={cn("min-w-0 truncate text-base font-black tracking-wide sm:text-lg", !ok && "text-muted-foreground")}>{c.code}</p>
          <button type="button" onClick={onApply} disabled={!ok} className={cn("shrink-0 text-xs font-black tracking-wide sm:text-sm", ok ? "text-orange-600 hover:underline dark:text-orange-400" : "cursor-not-allowed text-muted-foreground")}>প্রয়োগ করুন</button>
        </div>
        {ok ? (
          offer.saved > 0 && <p className="text-xs font-bold text-success sm:text-sm">এই অর্ডারে {taka(offer.saved)} বাঁচবে!</p>
        ) : (
          <p className="text-xs font-bold text-amber-700 sm:text-sm dark:text-amber-300">{c.minOrder > to ? `আরও ${taka(c.minOrder - to)} কিনলে প্রযোজ্য` : offer.error}</p>
        )}
        <p className={cn("text-xs leading-relaxed text-muted-foreground sm:text-[13px]", !ok && "opacity-70")}>{about(c)}</p>
        {more && <p className="text-[13px] leading-relaxed text-muted-foreground">একটি অর্ডারে একটি কুপনই ব্যবহার করা যাবে। পণ্যের দাম বদলালে ছাড়ের পরিমাণ সামান্য বদলাতে পারে।</p>}
        <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="mt-auto w-fit text-xs font-black tracking-wide text-foreground/80 hover:underline">{more ? "− কম দেখুন" : "+ আরও"}</button>
      </div>
    </div>
  );
}
