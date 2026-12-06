import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LoginLink } from "@/components/LoginLink";
import { Link, useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { repeatOrder } from "@/lib/actions";
import { useCustomer } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtDate } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

export default function Orders() {
  const db = useDb();
  const user = useCustomer();
  const nav = useNavigate();
  if (!user) return <main className="mx-auto max-w-md px-4 py-16 text-center"><p className="mb-4 text-lg">অর্ডার দেখতে লগইন করুন।</p><Button asChild><LoginLink next="/orders">লগইন</LoginLink></Button></main>;
  const list = db.orders.filter((o) => o.userPhone === user.phone);
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs className="mb-4" items={[{ label: "আমার অর্ডার" }]} />
      <h1 className="mb-6 text-xl font-bold text-primary sm:text-2xl">আমার অর্ডার</h1>
      {list.length === 0 && <Card className="p-8 text-center"><p className="mb-4">এখনো কোনো অর্ডার নেই।</p><Button asChild><Link to="/products">সবজি দেখুন</Link></Button></Card>}
      <div className="flex flex-col gap-3">
        {list.map((o) => (
          <Card key={o.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <Link to={`/orders/${o.id}`} className="flex-1">
              <div className="flex items-center gap-2"><span className="font-bold">#{toBn(o.id.replace("AR-", ""))}</span><StatusBadge order={o} forUser /></div>
              <p className="text-sm text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel} · {o.addr.areaName}</p>
              <p className="text-sm">{o.items.slice(0, 4).map((i) => i.name).join(", ")}{o.items.length > 4 && ` +${toBn(o.items.length - 4)}`}</p>
            </Link>
            <span className="font-bold text-primary">{o.finalTotal ? taka(o.finalTotal) : `~${taka(o.totalEst)}`}</span>
            {db.settings.features.repeatOrder && <Button variant="outline" size="sm" onClick={() => { const { skipped } = repeatOrder(o.id); toast.success("কার্ট সাজানো হয়েছে (আজকের দামে)"); if (skipped.length) toast.info(`${skipped.join(", ")} আজ নেই`); nav("/cart"); }}><RefreshCw size={14} />আবার অর্ডার</Button>}
          </Card>
        ))}
      </div>
    </main>
  );
}
