import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isNewPhone, requestOtp, verifyOtp } from "@/lib/actions";
import { isValidPhone, normalizePhone, operatorOf, toBn } from "@/lib/utils";

export function LoginForm({ onDone, staff = false }: { onDone?: () => void; staff?: boolean }) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [needName, setNeedName] = useState(false);
  const [err, setErr] = useState("");
  const [wait, setWait] = useState(0);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const p = normalizePhone(phone);
  const send = () => {
    setErr("");
    const r = requestOtp(phone);
    if (!r.ok) return setErr(r.error);
    setNeedName(!staff && isNewPhone(phone)); setStep("otp"); setWait(60);
    toast.info(`ডেমো মোড: আপনার OTP কোড ${toBn(r.data.code)}`, { duration: 15000 });
  };
  const verify = () => {
    setErr("");
    const r = verifyOtp(phone, code, name, staff);
    if (!r.ok) return setErr(r.error === "NAME_REQUIRED" ? "আপনার নাম লিখুন" : r.error);
    toast.success(`স্বাগতম, ${r.data.name}`); onDone?.();
  };
  return (
    <div className="flex flex-col gap-3">
      {step === "phone" ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Label>মোবাইল নম্বর</Label>
            <Input inputMode="tel" placeholder="01XXXXXXXXX বা +৮৮০..." value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && isValidPhone(p) && send()} />
            {phone && !isValidPhone(p) && <p className="text-sm text-destructive">সঠিক বাংলাদেশি নম্বর দিন (০১X-XXXXXXXX)</p>}
            {isValidPhone(p) && operatorOf(p) && <p className="text-sm text-muted-foreground">{operatorOf(p)} নম্বর ✓</p>}
          </div>
          <Button disabled={!isValidPhone(p)} onClick={send}>OTP কোড পাঠান</Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{toBn(p)} নম্বরে ৪ ডিজিটের কোড পাঠানো হয়েছে।</p>
          <div className="flex flex-col gap-1.5"><Label>OTP কোড</Label><Input inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus /></div>
          {needName && <div className="flex flex-col gap-1.5"><Label>আপনার নাম</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>}
          <Button disabled={code.length < 4} onClick={verify}>যাচাই করুন</Button>
          <div className="flex justify-between text-sm">
            <button className="text-muted-foreground underline" onClick={() => { setStep("phone"); setCode(""); setErr(""); }}>নম্বর বদলান</button>
            <button className="text-primary disabled:text-muted-foreground" disabled={wait > 0} onClick={send}>{wait > 0 ? `আবার পাঠান (${toBn(wait)} সে.)` : "আবার কোড পাঠান"}</button>
          </div>
        </>
      )}
      {err && <p className="text-sm text-destructive">{err}</p>}
      <p className="text-xs text-muted-foreground">ইমেইল লাগবে না। লগইন এই ডিভাইসে মনে থাকবে।</p>
    </div>
  );
}
