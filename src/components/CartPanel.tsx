import { FadeImg } from "@/components/FadeImg";
import { productImage } from "@/lib/productImage";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ackPrices, cartAdd, cartRemove, cartSub, track } from "@/lib/actions";
import { useCart, useOrdering } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtNum, taka } from "@/lib/utils";

export function PriceChangeAlert() {
  const { changes } = useCart();
  if (!changes.length) return null;
  const diff = changes.reduce((a, l) => a + (l.p.price - l.snap) * l.qty, 0);
  return (
    <Alert className="border-warning bg-warning-soft">
      <AlertTitle>দাম বদলেছে</AlertTitle>
      <AlertDescription className="flex flex-col gap-1.5 text-foreground">
        {changes.map((l) => (
          <span key={l.p.id} className="flex items-center gap-1.5">
            {l.p.price > l.snap ? <TrendingUp size={15} className="text-destructive" /> : <TrendingDown size={15} className="text-success" />}
            {l.p.bn}: {taka(l.snap)} → <b>{taka(l.p.price)}</b>
          </span>
        ))}
        <span className="font-semibold">মোট {diff >= 0 ? `${taka(diff)} বেড়েছে` : `${taka(-diff)} কমেছে`}। কার্ট নতুন দামে আপডেট হয়েছে।</span>
        <Button size="sm" variant="outline" className="mt-1 w-fit" onClick={ackPrices}>বুঝেছি</Button>
      </AlertDescription>
    </Alert>
  );
}

export function CartPanel({ onNavigate }: { onNavigate?: () => void }) {
  const db = useDb();
  const { lines, subtotal, charge, total, below } = useCart();
  const ord = useOrdering();
  if (!lines.length)
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="text-lg">আপনার কার্ট খালি।</p>
        <Button asChild onClick={onNavigate}><Link to="/products">সবজি দেখুন</Link></Button>
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      <PriceChangeAlert />
      <div className="flex flex-col gap-3">
        {lines.map(({ p, qty, line }) => (
          <div key={p.id} className="flex items-center gap-3">
            <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary text-2xl">{productImage(p.id) ? <FadeImg src={productImage(p.id)} alt={p.bn} className="h-full w-full object-cover" /> : p.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.bn}</p>
              <p className="text-sm text-muted-foreground">~{taka(p.price)} / {p.unit}</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-secondary p-0.5">
              <Button size="sm" variant="ghost" className="h-8 w-8 px-0" aria-label="কমান" onClick={() => cartSub(p.id)}><Minus size={16} /></Button>
              <span className="min-w-6 text-center font-bold">{fmtNum(qty)}</span>
              <Button size="sm" variant="ghost" className="h-8 w-8 px-0" aria-label="বাড়ান" onClick={() => cartAdd(p.id)}><Plus size={16} /></Button>
            </div>
            <span className="w-16 text-right font-semibold">~{taka(line)}</span>
            <Button size="sm" variant="ghost" className="h-8 w-8 px-0 text-muted-foreground" aria-label="মুছুন" onClick={() => cartRemove(p.id)}><Trash2 size={16} /></Button>
          </div>
        ))}
      </div>
      <Separator />
      <div className="flex flex-col gap-1 text-[15px]">
        <div className="flex justify-between"><span>সবজির {db.settings.cartPriceLabel} দাম</span><span>~{taka(subtotal)}</span></div>
        {charge > 0 && <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{taka(charge)}</span></div>}
        <div className="flex justify-between text-lg font-bold text-primary"><span>মোট ({db.settings.cartPriceLabel})</span><span>~{taka(total)}</span></div>
      </div>
      {below && <p className="rounded-lg bg-error-soft p-3 text-sm text-destructive">ন্যূনতম অর্ডার {taka(db.settings.minOrder)}। আরও {taka(db.settings.minOrder - subtotal)} টাকার সবজি যোগ করুন।</p>}
      {!ord.open && <p className="rounded-lg bg-error-soft p-3 text-sm text-destructive">{ord.reason === "market" ? "এখন বাজার-সময়, অর্ডার সাময়িক বন্ধ। কার্ট সংরক্ষিত থাকবে।" : "আজকের অর্ডার বন্ধ।"}</p>}
      <Button variant="cta" size="lg" disabled={below || !ord.open} asChild={!(below || !ord.open)} onClick={() => { track("checkout_start"); onNavigate?.(); }}>
        {below || !ord.open ? <span>অর্ডারের ধাপে যান</span> : <Link to="/checkout">অর্ডারের ধাপে যান</Link>}
      </Button>
      <p className="text-center text-xs text-muted-foreground">দাম বাজারদরে আনুমানিক। এখন কোনো টাকা দিতে হবে না।</p>
    </div>
  );
}
