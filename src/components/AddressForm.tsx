import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Pick } from "./Pick";
import { saveAddress } from "@/lib/actions";
import { useDb } from "@/lib/store";
import type { Address } from "@/lib/types";
import { useCustomer } from "@/lib/hooks";

export function AddressForm({ initial, onSaved, onCancel }: { initial?: Address; onSaved: (a: Address) => void; onCancel?: () => void }) {
  const db = useDb();
  const user = useCustomer();
  const [f, setF] = useState({ label: initial?.label ?? "বাসা", areaId: initial?.areaId ?? db.device.areaId, line: initial?.line ?? "", landmark: initial?.landmark ?? "", note: initial?.note ?? "", contactPhone: initial?.contactPhone ?? user?.phone ?? "" });
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  const save = () => { const r = saveAddress({ ...f, id: initial?.id }); if (!r.ok) return setErr(r.error); onSaved(r.data); };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="নাম (বাসা / অফিস)"><Pick value={f.label} onChange={(v) => set("label", v)} options={["বাসা", "অফিস", "অন্যান্য"].map((x) => ({ value: x, label: x }))} /></Field>
        <Field label="এলাকা"><Pick value={f.areaId} onChange={(v) => set("areaId", v)} placeholder="এলাকা বাছাই করুন" options={db.areas.filter((a) => a.active).map((a) => ({ value: a.id, label: a.bn }))} /></Field>
      </div>
      <Field label="বাড়ি / রোড / ব্লক / ফ্লোর" hint="যেমন: বাড়ি 12, রোড 5, 3য় তলা (লিফট আছে/নেই)"><Input value={f.line} onChange={(e) => set("line", e.target.value)} /></Field>
      <Field label="ল্যান্ডমার্ক" hint="খুঁজে পেতে সুবিধা হয়: মসজিদের পাশের গলি, সবুজ গেট"><Input value={f.landmark} onChange={(e) => set("landmark", e.target.value)} /></Field>
      <Field label="ডেলিভারি নোট (ঐচ্ছিক)"><Textarea rows={2} value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="যেমন: দারোয়ানের কাছে দিন" /></Field>
      {db.settings.features.mapPin && <Field label="ম্যাপ পিনের লিংক (ঐচ্ছিক)"><Input placeholder="https://maps.google.com/..." /></Field>}
      <Field label="যোগাযোগের ফোন"><Input inputMode="tel" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} /></Field>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <div className="flex gap-2"><Button onClick={save}>ঠিকানা সংরক্ষণ</Button>{onCancel && <Button variant="ghost" onClick={onCancel}>বাতিল</Button>}</div>
    </div>
  );
}
