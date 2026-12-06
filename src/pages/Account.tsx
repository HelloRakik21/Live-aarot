import { LoginLink } from "@/components/LoginLink";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AddressForm } from "@/components/AddressForm";
import { deleteAddress, setNotifPref, updateProfile } from "@/lib/actions";
import { askPush } from "@/lib/notify";
import { useCustomer } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import type { Address } from "@/lib/types";
import { toBn } from "@/lib/utils";

export default function Account() {
  const db = useDb();
  const user = useCustomer();
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [name, setName] = useState(user?.name ?? "");
  if (!user) return <main className="mx-auto max-w-md px-4 py-16 text-center"><Button asChild><LoginLink next="/account">লগইন করুন</LoginLink></Button></main>;
  const list = db.addresses.filter((a) => a.phone === user.phone);
  const s = db.settings;
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-8">
      <h1 className="text-3xl font-bold text-primary">আমার অ্যাকাউন্ট</h1>
      <Card><CardContent className="flex flex-col gap-3">
        <CardTitle>প্রোফাইল</CardTitle>
        <p className="text-muted-foreground">ফোন: {toBn(user.phone)}</p>
        <div className="flex gap-2"><Input value={name} onChange={(e) => setName(e.target.value)} /><Button onClick={() => { updateProfile(name); toast.success("নাম আপডেট হয়েছে"); }}>সংরক্ষণ</Button></div>
      </CardContent></Card>
      <Card><CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between"><CardTitle>ঠিকানা বই</CardTitle>{!editing && <Button size="sm" variant="outline" onClick={() => setEditing("new")}><Plus size={14} />নতুন</Button>}</div>
        {editing ? <AddressForm initial={editing === "new" ? undefined : editing} onSaved={() => { setEditing(null); toast.success("ঠিকানা সংরক্ষিত"); }} onCancel={() => setEditing(null)} /> : (
          list.length === 0 ? <p className="text-muted-foreground">কোনো ঠিকানা নেই।</p> : list.map((a) => (
            <div key={a.id} className="flex items-start gap-3 rounded-xl border p-3">
              <div className="flex-1 text-[15px]"><p className="font-bold">{a.label} · {db.areas.find((x) => x.id === a.areaId)?.bn}</p><p>{a.line}</p><p className="text-sm text-muted-foreground">{a.landmark}{a.note && ` · ${a.note}`}</p></div>
              <Button size="sm" variant="ghost" aria-label="সম্পাদনা" onClick={() => setEditing(a)}><Pencil size={15} /></Button>
              <Button size="sm" variant="ghost" aria-label="মুছুন" onClick={() => deleteAddress(a.id)}><Trash2 size={15} /></Button>
            </div>
          ))
        )}
      </CardContent></Card>
      <Card><CardContent className="flex flex-col gap-4">
        <CardTitle>নোটিফিকেশন</CardTitle>
        <label className="flex items-center justify-between gap-3"><span>ব্রাউজার পুশ নোটিফিকেশন (দাম বদল, ডেলিভারি)</span><Switch checked={user.notif.push} disabled={!s.channels.push || typeof Notification === "undefined"} onCheckedChange={async (v) => { if (v) { const r = await askPush(); setNotifPref({ push: r === "granted" }); if (r !== "granted") toast.info("ব্রাউজারে অনুমতি দেওয়া হয়নি"); } else setNotifPref({ push: false }); }} /></label>
        <label className="flex items-center justify-between gap-3"><span>অর্ডারের রিমাইন্ডার</span><Switch checked={user.notif.reminder} onCheckedChange={(v) => setNotifPref({ reminder: v })} /></label>
        <label className="flex items-center justify-between gap-3"><span>প্রমোশনাল বার্তা (দিনে সর্বোচ্চ {toBn(s.promoPerDay)}টি)</span><Switch checked={user.notif.promo} onCheckedChange={(v) => setNotifPref({ promo: v })} /></label>
      </CardContent></Card>
    </main>
  );
}
