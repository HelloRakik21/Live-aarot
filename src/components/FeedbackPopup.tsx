import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import love from "@/assets/emoji/love.png";
import smile from "@/assets/emoji/smile.png";
import frown from "@/assets/emoji/frown.png";
import angry from "@/assets/emoji/angry.png";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { skipFeedback, submitFeedback } from "@/lib/actions";
import type { Order } from "@/lib/types";
import { cn, toBn } from "@/lib/utils";

type R = 1 | 2 | 3 | 4;
const FACES: { rating: R; img: string; label: string; reply: string }[] = [
  { rating: 4, img: love, label: "চমৎকার", reply: "কোনটা সবচেয়ে ভালো লেগেছে?" },
  { rating: 3, img: smile, label: "ভালো", reply: "আরও ভালো করতে কী করতে পারি?" },
  { rating: 2, img: frown, label: "মোটামুটি", reply: "কোথায় আরও ভালো হতে পারত?" },
  { rating: 1, img: angry, label: "ভালো লাগেনি", reply: "কী হয়েছিল বলবেন? আমরা দেখব।" },
];

/** Centred dialog that opens once an order is delivered and its payment is cleared: one rating, optional comment, never twice. */
export function FeedbackPopup({ o }: { o: Order }) {
  const eligible = ["delivered", "partial"].includes(o.status) && o.payStatus !== "pending" && o.payStatus !== "failed" && !o.feedback && !o.feedbackSkipped;
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<R | null>(null);
  const [sent, setSent] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);
  const face = FACES.find((f) => f.rating === rating);

  // A short pause so it does not jump over the page the instant the payment is cleared.
  useEffect(() => {
    if (!eligible || sent) return;
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [eligible, sent]);

  const onOpenChange = (v: boolean) => { setOpen(v); if (!v && !sent) skipFeedback(o.id); };
  const send = () => {
    if (!rating) return;
    const r = submitFeedback(o.id, rating, text.current?.value);
    if (!r.ok) { toast.error(r.error); return; }
    setSent(true);
    setTimeout(() => setOpen(false), 2200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} onOpenAutoFocus={(e) => e.preventDefault()} className="w-[calc(100%-2rem)] max-w-sm gap-5 rounded-2xl p-6">
        <button type="button" onClick={() => onOpenChange(false)} aria-label="এখন না, বন্ধ করুন" className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"><X size={16} /></button>

        {sent ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center" role="status">
            <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"><Check size={20} strokeWidth={2.5} /></span>
            <DialogTitle className="text-lg font-bold">ধন্যবাদ, আপনার কথা পেয়েছি</DialogTitle>
            <DialogDescription>আমরা আরও ভালো করার চেষ্টা করব।</DialogDescription>
          </div>
        ) : (
          <>
            <div className="pr-6">
              <DialogTitle className="text-lg font-bold">আজকের সবজি কেমন লাগল?</DialogTitle>
              <DialogDescription className="mt-1">অর্ডার #{toBn(o.id.replace("AR-", ""))} · পেমেন্ট হয়ে গেছে</DialogDescription>
            </div>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="আজকের সবজি কেমন লাগল">
              {FACES.map((f) => {
                const on = rating === f.rating;
                return (
                  <button key={f.rating} type="button" role="radio" aria-checked={on} onClick={() => { setRating(on ? null : f.rating); if (!on) setTimeout(() => text.current?.focus(), 50); }}
                    className={cn("flex flex-col items-center gap-1.5 rounded-xl border px-1 py-3 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-foreground/30 bg-muted ring-1 ring-foreground/15" : "hover:bg-accent", rating !== null && !on && "opacity-60")}>
                    <img src={f.img} alt="" draggable={false} className={cn("size-9 transition-transform", on && "scale-110")} />
                    {f.label}
                  </button>
                );
              })}
            </div>
            {face && (
              <label className="flex flex-col gap-2 text-sm font-semibold">
                <span>{face.reply} <span className="font-normal text-muted-foreground">(ঐচ্ছিক)</span></span>
                <textarea ref={text} rows={3} maxLength={500} placeholder="এখানে লিখুন…" className="w-full resize-none rounded-xl border bg-background p-3 text-sm font-normal outline-none focus:border-foreground/40" />
              </label>
            )}
            <Button className="w-full" disabled={!rating} onClick={send}>{rating ? "পাঠিয়ে দিন" : "একটি মুখ বেছে নিন"}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
