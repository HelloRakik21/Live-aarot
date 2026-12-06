import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useDb } from "@/lib/store";
import { selectArea } from "@/lib/actions";
import { LeadForm } from "./LeadForm";

export function AreaPicker({ open, onOpenChange, onPicked }: { open: boolean; onOpenChange: (v: boolean) => void; onPicked?: () => void }) {
  const db = useDb();
  const [q, setQ] = useState("");
  const [lead, setLead] = useState(false);
  const s = q.trim().toLowerCase();
  const list = db.areas.filter((a) => !s || [a.bn, a.en, ...a.aliases].some((x) => x.toLowerCase().includes(s)));
  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setLead(false); setQ(""); } }}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-hidden p-4 max-sm:top-4 max-sm:translate-y-0 sm:p-6">
        <DialogHeader className="shrink-0 gap-1 text-center">
          <DialogTitle>আপনার এলাকা কোনটা?</DialogTitle>
          <DialogDescription>বাংলা বা ইংরেজি — যেকোনোভাবে লিখে খুঁজুন। বাছাই মনে থাকবে।</DialogDescription>
        </DialogHeader>
        {!lead ? (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="relative shrink-0"><Search className="absolute left-3 top-3.5 text-muted-foreground" size={18} /><Input className="pl-10" placeholder="যেমন: ধানমন্ডি / Mohammadpur" value={q} onChange={(e) => setQ(e.target.value)} autoFocus={typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches} /></div>
            <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto overscroll-contain pr-0.5 sm:grid-cols-1">
              {list.map((a) => (
                <button key={a.id} disabled={!a.active} onClick={() => { selectArea(a.id); onOpenChange(false); onPicked?.(); }}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left sm:gap-3 sm:p-3 ${db.device.areaId === a.id ? "border-primary bg-secondary" : "bg-card"} disabled:opacity-50`}>
                  <MapPin size={16} className="shrink-0 text-primary" /><span className="text-[15px] font-semibold">{a.bn}</span><span className="hidden text-sm text-muted-foreground sm:inline">{a.en}</span>
                  {!a.active && <span className="ml-auto text-xs text-muted-foreground">এখন বন্ধ</span>}
                </button>
              ))}
              {list.length === 0 && <p className="col-span-2 py-4 text-center text-muted-foreground">এই নামে কোনো এলাকা পাওয়া যায়নি।</p>}
            </div>
            {db.settings.features.leadCapture && <Button variant="outline" className="shrink-0" onClick={() => setLead(true)}>আমার এলাকা তালিকায় নেই</Button>}
          </div>
        ) : <div className="min-h-0 flex-1 overflow-y-auto"><LeadForm initialArea={q} onDone={() => setLead(false)} /></div>}
      </DialogContent>
    </Dialog>
  );
}
