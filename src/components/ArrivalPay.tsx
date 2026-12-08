import { useState } from "react";
import { Banknote, Check, CheckCircle2, Copy, Loader2, MapPin, Wallet } from "lucide-react";
import { toast } from "sonner";
import payBkash from "@/assets/pay-bkash.png";
import payNagad from "@/assets/pay-nagad.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitPayClaim } from "@/lib/actions";
import { PAY_METHOD_LABEL } from "@/lib/rules";
import { useDb } from "@/lib/store";
import type { Order } from "@/lib/types";
import { cn, taka, toBn } from "@/lib/utils";

type M = "cash" | "bkash" | "nagad";
const LOGO: Partial<Record<M, string>> = { bkash: payBkash, nagad: payNagad };
const NAME: Record<M, string> = { cash: "ক্যাশ", bkash: "bKash", nagad: "নগদ" };

/** Shown on the order page once the rider is at the door: pick how to pay; the rider clears it and leaves. */
export function ArrivalPay({ o }: { o: Order }) {
  const s = useDb().settings;
  const options = (["bkash", "nagad", "cash"] as M[]).filter((k) => s.payments[k]);
  const [m, setM] = useState<M>(options.includes(o.payMethod as M) ? (o.payMethod as M) : options[0]);
  const [txn, setTxn] = useState("");
  const [err, setErr] = useState("");
  const total = Math.round(o.finalTotal ?? o.totalEst);
  const number = m === "nagad" ? s.nagadNumber : s.bkashNumber;
  const claim = o.payClaim;
  const done = o.status === "delivered" || o.status === "partial";
  const here = !!o.arrivedAt || done;

  if (claim) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-soft-green p-4" role="status">
        <Loader2 size={22} className="mt-0.5 shrink-0 animate-spin text-primary [animation-duration:2s] motion-reduce:animate-none" />
        <div>
          <p className="font-bold">{!here ? "পেমেন্টের তথ্য জমা হয়েছে" : done ? "পেমেন্ট নিশ্চিত করা হচ্ছে…" : claim.method === "cash" ? "রাইডারকে ক্যাশ দিন" : "রাইডার পেমেন্ট নিশ্চিত করছেন…"}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{NAME[claim.method]} · {taka(total)}{claim.txn && ` · TrxID ${claim.txn}`}। {done ? "নিশ্চিত হলে পেমেন্ট ‘পরিশোধিত’ হয়ে যাবে।" : here ? "নিশ্চিত হলেই রাইডার চলে যাবেন।" : claim.method === "cash" ? "রাইডার এলে ক্যাশ দিন।" : "রাইডার এলে নিশ্চিত করবেন।"}</p>
        </div>
      </div>
    );
  }

  const send = () => {
    const r = submitPayClaim(o.id, m, txn);
    if (!r.ok) { setErr(r.error); return; }
    setErr(""); toast.success(m === "cash" ? "রাইডারকে ক্যাশ দিন" : "পেমেন্টের তথ্য রাইডারের কাছে গেছে");
  };

  return (
    <section className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:p-4", here ? "border-primary/50" : "border-border")} aria-labelledby="arrive-h">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft-green text-primary">{here ? <MapPin size={18} /> : <Wallet size={18} />}</span>
        <div>
          <h2 id="arrive-h" className="text-base font-bold">{done ? "পেমেন্ট বাকি আছে" : here ? "রাইডার আপনার দরজায় পৌঁছেছেন" : "পেমেন্ট করুন"}</h2>
          <p className="text-sm text-muted-foreground">{done ? "আপনার সবজি পৌঁছে গেছে। এখনই পেমেন্ট করে দিন।" : here ? "পেমেন্ট করুন। রাইডার নিশ্চিত করার পর চলে যাবেন।" : "রাইডার সবজি নিয়ে পৌঁছালে এখান থেকে পেমেন্ট করতে পারবেন।"}</p>
        </div>
        <p className="ml-auto text-right"><span className="block text-xs text-muted-foreground">পরিশোধ্য</span><span className="text-lg font-bold text-primary">{taka(total)}</span></p>
      </div>

      <fieldset disabled={!here} className={cn("flex flex-col gap-3 border-0 p-0 transition-opacity", !here && "pointer-events-none select-none opacity-50")}>
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="পেমেন্ট পদ্ধতি">
        {options.map((k) => {
          const on = m === k;
          return (
            <button key={k} type="button" role="radio" aria-checked={on} onClick={() => { setM(k); setErr(""); }}
              className={cn("relative flex h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-soft-green" : "bg-card hover:bg-accent")}>
              {LOGO[k] ? <img src={LOGO[k]} alt={NAME[k]} className="h-7 w-auto rounded-md bg-white px-2 py-0.5" /> : <><Banknote size={18} />{NAME[k]}</>}
              {on && <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground"><Check size={10} strokeWidth={3} /></span>}
            </button>
          );
        })}
      </div>

      {m !== "cash" ? (
        <div className="flex flex-col gap-2 rounded-xl bg-muted p-3">
          <p className="text-sm">১. {NAME[m]} অ্যাপে এই নম্বরে <b>Send Money</b> করুন · ২. TrxID নিচে লিখুন</p>
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-lg tracking-wide">{toBn(number)}</b>
            <Button type="button" size="sm" variant="outline" onClick={() => { void navigator.clipboard?.writeText(number); toast.success("নম্বর কপি হয়েছে"); }}><Copy size={14} />কপি</Button>
            <span className="ml-auto text-sm font-bold text-primary">{taka(total)}</span>
          </div>
          <Input value={txn} onChange={(e) => { setTxn(e.target.value.toUpperCase()); setErr(""); }} placeholder="TrxID লিখুন (অ্যাপের মেসেজে পাবেন)" aria-label="ট্রানজেকশন আইডি" className="h-10 bg-card" autoCapitalize="characters" />
        </div>
      ) : <p className="rounded-xl bg-muted p-3 text-sm">রাইডারের হাতে <b>{taka(total)}</b> ক্যাশ দিন। সম্ভব হলে খুচরা টাকা রাখুন।</p>}

      {err && <p className="text-sm text-destructive">{err}</p>}
      <Button variant="cta" size="lg" className="h-11 rounded-full text-base font-bold" onClick={send} disabled={!here || (m !== "cash" && txn.trim().length < 6)}>
        <CheckCircle2 size={18} />{m === "cash" ? "ক্যাশ দিচ্ছি" : "পেমেন্ট করেছি"}
      </Button>
      <p className="-mt-1 text-center text-xs text-muted-foreground">{m === "cash" ? "চাপলে রাইডার জানবেন। ক্যাশ নেওয়ার পর তিনি পেমেন্ট নিশ্চিত করবেন।" : "TrxID দিয়ে চাপলে রাইডার জানবেন। তিনি মিলিয়ে নিশ্চিত করবেন।"}</p>
      </fieldset>
      {!here && <p className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm font-semibold text-muted-foreground"><MapPin size={16} className="shrink-0" />রাইডার পৌঁছালে এই অংশ চালু হবে।</p>}
    </section>
  );
}
