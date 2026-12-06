import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitLead } from "@/lib/actions";

export function LeadForm({ initialArea = "", onDone }: { initialArea?: string; onDone?: () => void }) {
  const [f, setF] = useState({ contact: "", areaName: initialArea, consent: false });
  const [err, setErr] = useState("");
  const send = () => {
    const r = submitLead(f);
    if (!r.ok) return setErr(r.error);
    toast.success("ধন্যবাদ! আপনার এলাকায় ডেলিভারি শুরু হলে জানাব।");
    onDone?.();
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">আপনার এলাকায় এখনো ডেলিভারি শুরু হয়নি। নম্বর বা ইমেইল দিন, শুরু হলে জানাব।</p>
      <div className="flex flex-col gap-1.5"><Label>এলাকার নাম</Label><Input value={f.areaName} onChange={(e) => setF({ ...f, areaName: e.target.value })} placeholder="যেমন: মিরপুর 10" /></div>
      <div className="flex flex-col gap-1.5"><Label>ফোন নম্বর বা ইমেইল</Label><Input value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder="01XXXXXXXXX" /></div>
      <label className="flex items-start gap-2 text-sm"><Checkbox checked={f.consent} onCheckedChange={(v) => setF({ ...f, consent: v === true })} className="mt-0.5" />
        <span>ডেলিভারি শুরু হলে আমাকে একটি বার্তা পাঠানো হোক (শুধু এই কাজে ব্যবহার হবে, অন্য মেসেজ পাঠানো হবে না)।</span></label>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <Button onClick={send}>আমাকে জানান</Button>
    </div>
  );
}
