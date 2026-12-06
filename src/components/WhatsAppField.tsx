import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import whatsappLogo from "@/assets/whatsapp.png";
import { updateProfile } from "@/lib/actions";
import type { User } from "@/lib/types";
import { isValidPhone, normalizePhone, toBn } from "@/lib/utils";

/** User's WhatsApp number: defaults to the login number; can be changed here. Explains why we ask for it. */
export function WhatsAppField({ user }: { user: User }) {
  const num = user.whatsapp ?? user.phone;
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState("");
  const norm = normalizePhone(v);
  const save = (n: string) => { updateProfile(user.name, n); setEdit(false); toast.success("হোয়াটসঅ্যাপ নম্বর আপডেট হয়েছে"); };
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-muted p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><img src={whatsappLogo} alt="" className="size-5" />হোয়াটসঅ্যাপ নম্বর</p>
      {edit ? (
        <>
          <div className="flex items-center gap-2">
            <Input className="h-11 max-w-xs rounded-lg bg-card" inputMode="tel" placeholder="01XXXXXXXXX" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && isValidPhone(norm) && save(norm)} autoFocus aria-invalid={!!v && !isValidPhone(norm)} />
            <Button size="icon" className="size-11 rounded-lg" disabled={!isValidPhone(norm)} onClick={() => save(norm)} aria-label="সংরক্ষণ"><Check size={18} /></Button>
            <Button size="icon" variant="ghost" className="size-11 rounded-lg" onClick={() => setEdit(false)} aria-label="বাতিল"><X size={18} /></Button>
          </div>
          {v && !isValidPhone(norm) && <p className="text-sm text-destructive">সঠিক বাংলাদেশি নম্বর দিন (01X-XXXXXXXX)</p>}
          <button type="button" className="w-fit text-sm font-semibold text-primary hover:underline" onClick={() => save(user.phone)}>লগইনের নম্বরটাই ব্যবহার করুন</button>
        </>
      ) : (
        <p className="flex flex-wrap items-center gap-x-3 text-lg font-semibold">{toBn(num)}<button type="button" onClick={() => { setV(num === user.phone ? "" : num); setEdit(true); }} className="text-sm font-semibold text-primary hover:underline">{user.whatsapp ? "বদলান" : "অন্য নম্বর দিন"}</button></p>
      )}
      <p className="text-sm text-muted-foreground">অর্ডারের আপডেট, দামের পরিবর্তন ও ডেলিভারির তথ্য এই নম্বরে হোয়াটসঅ্যাপে জানানো হবে।</p>
    </div>
  );
}
