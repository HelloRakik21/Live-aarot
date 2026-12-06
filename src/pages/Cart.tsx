import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FadeImg } from "@/components/FadeImg";
import { PriceChangeAlert } from "@/components/CartPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { cartAdd, cartRemove, cartSub, track } from "@/lib/actions";
import { useCart, useOrdering } from "@/lib/hooks";
import { productImage } from "@/lib/productImage";
import { useDb } from "@/lib/store";
import { fmtNum, taka } from "@/lib/utils";

export default function Cart() {
  const db = useDb();
  const { lines, subtotal, charge, total, below } = useCart();
  const ord = useOrdering();
  const s = db.settings;
  const blocked = below || !ord.open;

  if (!lines.length)
    return (
      <main className="mx-auto max-w-xl px-4 py-6 sm:px-6">
        <Breadcrumbs className="mb-4" items={[{ label: "কার্ট" }]} />
        <Card><CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="text-lg">আপনার কার্ট খালি।</p>
          <Button asChild><Link to="/products">সবজি দেখুন</Link></Button>
        </CardContent></Card>
      </main>
    );

  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_360px]">
      <Breadcrumbs className="-mb-2 lg:col-span-2" items={[{ label: "কার্ট" }]} />
      <div className="flex flex-col gap-4">
        <PriceChangeAlert />
        <Card><CardContent className="flex flex-col gap-2">
          <CardTitle className="text-xl font-bold">আপনার কার্ট · {fmtNum(lines.length)}টি সবজি</CardTitle>
          <div className="divide-y">
            {lines.map(({ p, qty, line }) => (
              <div key={p.id} className="flex items-center gap-3 py-4 sm:gap-4">
                <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-3xl sm:size-20">{productImage(p.id) ? <FadeImg src={productImage(p.id)} alt={p.bn} className="size-full object-cover" /> : p.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.bn}</p>
                  <p className="text-sm text-muted-foreground">~{taka(p.price)} / {p.unit}</p>
                  <button type="button" onClick={() => cartRemove(p.id)} className="mt-1 flex items-center gap-1 text-sm font-semibold text-destructive hover:underline"><Trash2 size={14} />মুছুন</button>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="font-bold">~{taka(line)}</span>
                  <div className="flex items-center rounded-full bg-btn-soft">
                    <button type="button" aria-label="কমান" onClick={() => cartSub(p.id)} className="grid size-9 place-items-center rounded-full hover:bg-btn-soft-hover"><Minus size={16} /></button>
                    <span className="min-w-7 text-center font-bold">{fmtNum(qty)}</span>
                    <button type="button" aria-label="বাড়ান" onClick={() => cartAdd(p.id)} className="grid size-9 place-items-center rounded-full hover:bg-btn-soft-hover"><Plus size={16} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Button variant="ghost" asChild className="w-fit"><Link to="/products"><Plus size={16} />আরও সবজি যোগ করুন</Link></Button>
        </CardContent></Card>
      </div>

      <Card className="h-fit lg:sticky lg:top-24"><CardContent className="flex flex-col gap-3">
        <CardTitle className="text-xl font-bold">সারসংক্ষেপ</CardTitle>
        <div className="flex flex-col gap-1.5 text-[15px]">
          <div className="flex justify-between"><span>সবজির {s.cartPriceLabel} দাম</span><span>~{taka(subtotal)}</span></div>
          {charge > 0 && <div className="flex justify-between"><span>ডেলিভারি চার্জ</span><span>{taka(charge)}</span></div>}
        </div>
        <hr />
        <div className="flex justify-between text-lg font-bold text-primary"><span>মোট ({s.cartPriceLabel})</span><span>~{taka(total)}</span></div>
        {below && <p className="rounded-lg bg-error-soft p-3 text-sm text-destructive">ন্যূনতম অর্ডার {taka(s.minOrder)}। আরও {taka(s.minOrder - subtotal)} টাকার সবজি যোগ করুন।</p>}
        {!ord.open && <p className="rounded-lg bg-error-soft p-3 text-sm text-destructive">{ord.reason === "market" ? "এখন বাজার-সময়, অর্ডার সাময়িক বন্ধ। কার্ট সংরক্ষিত থাকবে।" : "আজকের অর্ডার বন্ধ।"}</p>}
        <Button variant="cta" size="lg" className="max-lg:hidden" disabled={blocked} asChild={!blocked} onClick={() => track("checkout_start")}>
          {blocked ? <span>অর্ডারের ধাপে যান</span> : <Link to="/checkout">অর্ডারের ধাপে যান</Link>}
        </Button>
        <p className="text-center text-xs text-muted-foreground">দাম বাজারদরে আনুমানিক। এখন কোনো টাকা দিতে হবে না।</p>
      </CardContent></Card>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-card px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">মোট ({s.cartPriceLabel})</p><p className="text-lg font-bold text-primary">~{taka(total)}</p></div>
        <Button variant="cta" size="lg" className="h-12 flex-1 rounded-full text-base font-bold" disabled={blocked} asChild={!blocked} onClick={() => track("checkout_start")}>
          {blocked ? <span>অর্ডারের ধাপে যান</span> : <Link to="/checkout">অর্ডারের ধাপে যান</Link>}
        </Button>
      </div>
    </main>
  );
}
