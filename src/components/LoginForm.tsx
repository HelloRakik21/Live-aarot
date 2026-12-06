import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DialogClose, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { isNewPhone, requestOtp, verifyOtp } from "@/lib/actions";
import { isValidPhone, normalizePhone, operatorOf, toBn } from "@/lib/utils";

export function LoginForm({ onDone, staff = false, big = false, onClose }: { onDone?: () => void; staff?: boolean; big?: boolean; onClose?: () => void }) {
  const inp = big ? "h-14 rounded-lg border-2 border-[#C9CCCF] px-4 text-base focus-visible:border-foreground focus-visible:ring-0" : "";
  const btn = big ? "h-14 rounded-full text-base font-bold" : "";
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [needName, setNeedName] = useState(false);
  const [err, setErr] = useState("");
  const [wait, setWait] = useState(0);
  const [demo, setDemo] = useState("");
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const p = normalizePhone(phone);
  const send = () => {
    setErr("");
    const r = requestOtp(phone);
    if (!r.ok) return setErr(r.error);
    setNeedName(!staff && isNewPhone(phone)); setStep("otp"); setWait(60);
    setDemo(String(r.data.code));
    toast.info(`ডেমো মোড: আপনার OTP কোড ${toBn(r.data.code)}`, { duration: 15000 });
  };
  const verify = () => {
    setErr("");
    const r = verifyOtp(phone, code, name, staff);
    if (!r.ok) { setErr(r.error === "NAME_REQUIRED" ? "আপনার নাম লিখুন" : r.error); return false; }
    toast.success(`স্বাগতম, ${r.data.name}`); onDone?.();
    return true;
  };
  if (big) return <PopupFlow {...{ onClose, demo, step, phone, setPhone, p, code, setCode, name, setName, needName, err, wait, send, verify, back: () => { setStep("phone"); setCode(""); setErr(""); } }} />;
  return (
    <div className="flex flex-col gap-3">
      {step === "phone" ? (
        <>
          <div className="flex flex-col gap-1.5">
            {!big && <Label>মোবাইল নম্বর</Label>}
            <Input className={inp} inputMode="tel" placeholder={big ? "মোবাইল নম্বর (01XXXXXXXXX)" : "01XXXXXXXXX বা +880..."} autoFocus={big} value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && isValidPhone(p) && send()} />
            {phone && !isValidPhone(p) && <p className="text-sm text-destructive">সঠিক বাংলাদেশি নম্বর দিন (01X-XXXXXXXX)</p>}
            {isValidPhone(p) && operatorOf(p) && <p className="text-sm text-muted-foreground">{operatorOf(p)} নম্বর ✓</p>}
          </div>
          <Button className={btn} disabled={!isValidPhone(p)} onClick={send}>{big ? "চালিয়ে যান" : "OTP কোড পাঠান"}</Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{toBn(p)} নম্বরে 4 ডিজিটের কোড পাঠানো হয়েছে।</p>
          <div className="flex flex-col gap-1.5"><Label>OTP কোড</Label><Input className={inp} inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus /></div>
          {needName && <div className="flex flex-col gap-1.5"><Label>আপনার নাম</Label><Input className={inp} value={name} onChange={(e) => setName(e.target.value)} /></div>}
          <Button className={btn} disabled={code.length < 4} onClick={verify}>যাচাই করুন</Button>
          <div className="flex justify-between text-sm">
            <button className="text-muted-foreground underline" onClick={() => { setStep("phone"); setCode(""); setErr(""); }}>নম্বর বদলান</button>
            <button className="text-primary disabled:text-muted-foreground" disabled={wait > 0} onClick={send}>{wait > 0 ? `আবার পাঠান (${toBn(wait)} সে.)` : "আবার কোড পাঠান"}</button>
          </div>
        </>
      )}
      {err && <p className="text-sm text-destructive">{err}</p>}
      {!big && <p className="text-xs text-muted-foreground">ইমেইল লাগবে না। লগইন এই ডিভাইসে মনে থাকবে।</p>}
    </div>
  );
}

const mmss = (n: number) => `${toBn(Math.floor(n / 60))}:${toBn(String(n % 60).padStart(2, "0"))}`;

function OtpBoxes({ value, onChange, disabled, shake }: { value: string; onChange: (v: string) => void; disabled: boolean; shake: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, d: string) => { const a = value.padEnd(4, " ").split(""); a[i] = d || " "; onChange(a.join("").replace(/ +$/, "")); };
  return (
    <div className={`flex justify-center gap-3 ${shake ? "animate-[shake_.4s]" : ""}`} onPaste={(e) => { const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 3)]?.focus(); } }}>
      {[0, 1, 2, 3].map((i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1} disabled={disabled} aria-label={`কোডের ${toBn(i + 1)} নম্বর অঙ্ক`} autoFocus={i === 0}
          value={(value[i] ?? "").trim()}
          onChange={(e) => { const d = e.target.value.replace(/\D/g, "").slice(-1); set(i, d); if (d && i < 3) refs.current[i + 1]?.focus(); }}
          onKeyDown={(e) => { if (e.key === "Backspace" && !value[i]?.trim() && i > 0) { refs.current[i - 1]?.focus(); } if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus(); if (e.key === "ArrowRight" && i < 3) refs.current[i + 1]?.focus(); }}
          className="size-16 rounded-lg border-2 border-[#E1E3E5] bg-white text-center text-2xl font-bold outline-none focus:border-foreground disabled:bg-[#EEF0F1]" />
      ))}
    </div>
  );
}

type FlowProps = { onClose?: () => void; demo: string; step: "phone" | "otp"; phone: string; setPhone: (v: string) => void; p: string; code: string; setCode: (v: string) => void; name: string; setName: (v: string) => void; needName: boolean; err: string; wait: number; send: () => void; verify: () => boolean; back: () => void };

/** The big login popup (Instacart-style): phone step, then 4-box code step with auto-submit. */
function PopupFlow({ onClose, demo, step, phone, setPhone, p, code, setCode, name, setName, needName, err, wait, send, verify, back }: FlowProps) {
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  useEffect(() => {
    if (step !== "otp" || code.length < 4 || needName) return;
    setBusy(true);
    const t = setTimeout(() => { const ok = verify(); setBusy(false); if (!ok) { setShake(true); setCode(""); setTimeout(() => setShake(false), 450); } }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, step, needName]);
  // In the desktop popup these are Radix Dialog parts; on the /login page (no Dialog) they are plain elements.
  const inDialog = !onClose;
  const Title = inDialog ? DialogTitle : "h1";
  const Desc = inDialog ? DialogDescription : "p";
  const top = step === "otp"
    ? <button type="button" onClick={back} aria-label="পেছনে" className="grid size-10 place-items-center rounded-full hover:bg-accent"><ArrowLeft size={22} /></button>
    : inDialog
      ? <DialogClose className="grid size-10 place-items-center rounded-full hover:bg-accent" aria-label="বন্ধ করুন"><X size={22} /></DialogClose>
      : <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-accent" aria-label="বন্ধ করুন"><X size={22} /></button>;
  const inp = "h-14 rounded-lg border-2 border-[#C9CCCF] px-4 text-base focus-visible:border-foreground focus-visible:ring-0";
  return (
    <>
      {top}
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6 pt-2">
        {step === "phone" ? (
          <>
            <div className="text-center">
              <Title className="text-2xl font-bold leading-snug sm:text-[26px]">লগইন বা নিবন্ধন করুন</Title>
              <Desc className="mt-2 text-[15px] text-foreground/80">ফোন নম্বর দিন। ইমেইল লাগবে না, লগইন এই ডিভাইসে মনে থাকবে।</Desc>
            </div>
            <div className="flex flex-col gap-1.5">
              <Input className={inp} inputMode="tel" autoFocus placeholder="মোবাইল নম্বর (01XXXXXXXXX)" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && isValidPhone(p) && send()} />
              {phone && !isValidPhone(p) && <p className="text-sm text-destructive">সঠিক বাংলাদেশি নম্বর দিন (01X-XXXXXXXX)</p>}
              {isValidPhone(p) && operatorOf(p) && <p className="text-sm text-muted-foreground">{operatorOf(p)} নম্বর ✓</p>}
            </div>
            <Button className="h-14 rounded-full text-base font-bold" disabled={!isValidPhone(p)} onClick={send}>চালিয়ে যান</Button>
            {err && <p className="text-center text-sm text-destructive">{err}</p>}
          </>
        ) : (
          <>
            <div className="text-center">
              <Title className="text-2xl font-bold sm:text-[26px]">ফোন যাচাই করুন</Title>
              <Desc className="mt-3 text-[15px] leading-relaxed text-foreground">আমরা <b>{toBn(p)}</b> নম্বরে 4 ডিজিটের কোড পাঠিয়েছি।<br />কোডটির মেয়াদ কিছুক্ষণ।</Desc>
            </div>
            {demo && <p className="rounded-lg bg-[#FFF4CC] px-3 py-2 text-center text-sm">ডেমো মোড: আপনার কোড <b className="text-base tracking-widest">{toBn(demo)}</b></p>}
            <OtpBoxes value={code} onChange={setCode} disabled={busy} shake={shake} />
            {needName && (
              <>
                <Input className={inp} placeholder="আপনার নাম" value={name} onChange={(e) => setName(e.target.value)} />
                <Button className="h-14 rounded-full text-base font-bold" disabled={code.length < 4 || !name.trim()} onClick={() => verify()}>যাচাই করুন</Button>
              </>
            )}
            {err && <p className="text-center text-sm text-destructive">{err}</p>}
            <div className="flex h-8 items-center justify-center text-sm" aria-live="polite">
              {busy ? <Loader2 className="animate-spin text-muted-foreground" size={26} aria-label="যাচাই হচ্ছে" /> : wait > 0 ? <span>কোড পাননি? {mmss(wait)} সেকেন্ড পরে নতুন কোড চাইতে পারবেন</span> : <span>কোড পাননি? <button type="button" onClick={send} className="font-bold underline">নতুন কোড চান</button></span>}
            </div>
          </>
        )}
      </div>
    </>
  );
}
