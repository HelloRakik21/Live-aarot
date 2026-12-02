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
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>আপনার এলাকা কোনটা?</DialogTitle>
          <DialogDescription>বাংলা বা ইংরেজি — যেকোনোভাবে লিখে খুঁজুন। বাছাই মনে থাকবে।</DialogDescription>
        </DialogHeader>
        {!lead ? (
          <div className="flex flex-col gap-3">
            <div className="relative"><Search className="absolute left-3 top-3.5 text-muted-foreground" size={18} /><Input className="pl-10" placeholder="যেমন: ধানমন্ডি / Mohammadpur" value={q} onChange={(e) => setQ(e.target.value)} autoFocus /></div>
            <div className="grid gap-2">
              {list.map((a) => (
                <button key={a.id} disabled={!a.active} onClick={() => { selectArea(a.id); onOpenChange(false); onPicked?.(); }}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left ${db.device.areaId === a.id ? "border-primary bg-secondary" : "bg-card"} disabled:opacity-50`}>
                  <MapPin size={18} className="text-primary" /><span className="font-semibold">{a.bn}</span><span className="text-sm text-muted-foreground">{a.en}</span>
                  {!a.active && <span className="ml-auto text-xs text-muted-foreground">এখন বন্ধ</span>}
                </button>
              ))}
              {list.length === 0 && <p className="py-4 text-center text-muted-foreground">এই নামে কোনো এলাকা পাওয়া যায়নি।</p>}
            </div>
            {db.settings.features.leadCapture && <Button variant="outline" onClick={() => setLead(true)}>আমার এলাকা তালিকায় নেই</Button>}
          </div>
        ) : <LeadForm initialArea={q} onDone={() => setLead(false)} />}
      </DialogContent>
    </Dialog>
  );
}
