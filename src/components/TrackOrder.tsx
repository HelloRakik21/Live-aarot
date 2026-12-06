import { LoginLink } from "@/components/LoginLink";
import { Link } from "react-router-dom";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCustomer } from "@/lib/hooks";
import { TRACK_LABEL, STATUS_LABEL, USER_STATUS_LABEL, effStatus, trackIndex } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { fmtDate } from "@/lib/time";
import { toBn } from "@/lib/utils";

const DONE = ["delivered", "partial", "refunded", "refund_processing", "cancelled", "failed"];

/** Header entry: shows the customer's running orders with a progress bar and links to the full tracking page. */
export function TrackOrder() {
  const db = useDb();
  const user = useCustomer();
  const active = user ? db.orders.filter((o) => o.userPhone === user.phone && !DONE.includes(o.status)).slice(0, 3) : [];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="relative h-auto shrink-0 flex-col gap-0.5 rounded-full px-2 py-1 font-semibold sm:h-9 sm:flex-row sm:gap-2 sm:px-3 sm:py-0" aria-label="অর্ডার ট্র্যাক করুন">
          <PackageSearch size={20} /><span className="text-[10px] leading-none sm:text-sm">অর্ডার ট্র্যাক</span>
          {active.length > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white sm:static sm:h-5 sm:min-w-5 sm:text-[11px]">{toBn(active.length)}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <p className="border-b p-3 font-bold">অর্ডার ট্র্যাক করুন</p>
        {!user ? (
          <div className="flex flex-col items-start gap-3 p-4 text-sm">
            <p className="text-muted-foreground">অর্ডারের অবস্থা দেখতে লগইন করুন।</p>
            <Button size="sm" className="rounded-full" asChild><LoginLink>লগইন</LoginLink></Button>
          </div>
        ) : active.length === 0 ? (
          <div className="flex flex-col items-start gap-3 p-4 text-sm">
            <p className="text-muted-foreground">এখন কোনো চলমান অর্ডার নেই।</p>
            <Link to="/orders" className="font-semibold text-primary">সব অর্ডার দেখুন →</Link>
          </div>
        ) : (
          <div>
            {active.map((o) => {
              const st = effStatus(o, db.settings);
              const idx = trackIndex(st);
              return (
                <Link key={o.id} to={`/orders/${o.id}`} className="block border-b p-4 hover:bg-accent">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">#{toBn(o.id.replace("AR-", ""))}</span>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-primary">{USER_STATUS_LABEL[st] ?? STATUS_LABEL[st]}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel}</p>
                  <div className="mt-3 flex gap-1" aria-hidden>{TRACK_LABEL.map((l, i) => <span key={l} className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-primary" : "bg-muted"}`} />)}</div>
                  <p className="mt-1.5 text-xs font-semibold">{TRACK_LABEL[idx]}</p>
                </Link>
              );
            })}
            <Link to="/orders" className="block p-3 text-center text-sm font-semibold text-primary">সব অর্ডার দেখুন</Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
