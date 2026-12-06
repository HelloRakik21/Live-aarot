import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Pick } from "./Pick";
import { saveAddress } from "@/lib/actions";
import { useCustomer } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import type { Address } from "@/lib/types";
import { cn } from "@/lib/utils";

const LABELS = ["বাসা", "অফিস", "অন্যান্য"];

function Form({ initial, onSaved }: { initial?: Address; onSaved: (a: Address) => void }) {
  const db = useDb();
  const user = useCustomer();
  const [f, setF] = useState({ label: initial?.label ?? "বাসা", areaId: initial?.areaId ?? db.device.areaId, line: initial?.line ?? "", landmark: initial?.landmark ?? "", note: initial?.note ?? "", contactPhone: initial?.contactPhone ?? user?.phone ?? "" });
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  const save = () => { const r = saveAddress({ ...f, id: initial?.id }); if (!r.ok) return setErr(r.error); onSaved(r.data); };
  return (
    <>
      <div className="flex-1 overflow-y-auto px-6 pb-4">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-bold">ঠিকানার ধরন</h3>
            <div className="flex flex-wrap gap-2">
              {LABELS.map((x) => <button key={x} type="button" aria-pressed={f.label === x} onClick={() => set("label", x)} className={cn("h-10 rounded-full px-5 text-sm font-semibold transition-colors", f.label === x ? "bg-foreground text-background" : "bg-chip hover:bg-chip-hover")}>{x}</button>)}
            </div>
          </section>
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-bold">কোথায় ডেলিভারি</h3>
            <Field label="এলাকা"><Pick value={f.areaId} onChange={(v) => set("areaId", v)} placeholder="এলাকা বাছাই করুন" className="h-12 w-full rounded-lg" options={db.areas.filter((a) => a.active).map((a) => ({ value: a.id, label: a.bn }))} /></Field>
            <Field label="বাড়ি / রোড / ব্লক / ফ্লোর" hint="যেমন: বাড়ি 12, রোড 5, 3য় তলা (লিফট আছে/নেই)"><Input className="h-12 rounded-lg" value={f.line} onChange={(e) => set("line", e.target.value)} /></Field>
            <Field label="ল্যান্ডমার্ক" hint="খুঁজে পেতে সুবিধা হয়: মসজিদের পাশের গলি, সবুজ গেট"><Input className="h-12 rounded-lg" value={f.landmark} onChange={(e) => set("landmark", e.target.value)} /></Field>
          </section>
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-bold">ডেলিভারি নির্দেশনা</h3>
            <Textarea rows={3} className="rounded-lg" value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="যেমন: দারোয়ানের কাছে দিন, কলিং বেল বাজাবেন না" aria-label="ডেলিভারি নোট" />
          </section>
          <section className="flex flex-col gap-3">
            <h3 className="text-lg font-bold">যোগাযোগের ফোন</h3>
            <Input className="h-12 rounded-lg" inputMode="tel" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} aria-label="যোগাযোগের ফোন" />
          </section>
          {err && <p className="text-sm text-destructive">{err}</p>}
        </div>
      </div>
      <div className="border-t px-6 py-4"><Button size="lg" className="h-12 w-full rounded-full text-base font-bold" onClick={save}>সংরক্ষণ করুন</Button></div>
    </>
  );
}

/** Instacart-style "delivery details" popup for adding / editing an address. */
export function AddressDialog({ open, onOpenChange, initial, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: Address; onSaved: (a: Address) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="flex max-h-[90dvh] max-w-[520px] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[520px]">
        <div className="relative flex items-center justify-center px-6 py-5">
          <DialogClose aria-label="বন্ধ করুন" className="absolute left-4 grid size-10 place-items-center rounded-full hover:bg-accent"><X size={22} /></DialogClose>
          <DialogTitle className="text-lg font-bold">{initial ? "ঠিকানা সম্পাদনা" : "নতুন ঠিকানা"}</DialogTitle>
          <DialogDescription className="sr-only">ডেলিভারির ঠিকানার তথ্য দিন</DialogDescription>
        </div>
        {open && <Form initial={initial} onSaved={onSaved} />}
      </DialogContent>
    </Dialog>
  );
}
