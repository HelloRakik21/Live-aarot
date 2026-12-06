import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ChevronRight, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import whatsappLogo from "@/assets/whatsapp.png";
import { StatusBadge } from "@/components/StatusBadge";
import { AddressForm } from "@/components/AddressForm";
import { Avatar, fileToAvatar } from "@/components/Avatar";
import { LoginLink } from "@/components/LoginLink";
import { deleteAccount, deleteAddress, setAvatar, setNotifPref, updateProfile } from "@/lib/actions";
import { askPush } from "@/lib/notify";
import { useCustomer } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import type { Address } from "@/lib/types";
import { fmtDate } from "@/lib/time";
import { isValidPhone, normalizePhone, taka, toBn } from "@/lib/utils";

const EditLink = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-sm font-medium leading-none text-muted-foreground hover:text-foreground"><Pencil size={13} /><span className="font-[Inter,sans-serif]">{children}</span></button>
);
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="text-xl font-semibold">{children}</h2>;
const softBtn = "h-11 rounded-lg bg-btn-soft px-4 font-semibold text-foreground hover:bg-btn-soft-hover";

/** Account overview: photo, name, numbers, then addresses, notifications and delete. */
export default function Account() {
  const db = useDb();
  const user = useCustomer();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [editWa, setEditWa] = useState(false);
  const [wa, setWa] = useState("");
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [confirm, setConfirm] = useState(false);
  if (!user) return <main className="mx-auto max-w-md px-4 py-16 text-center"><Button asChild><LoginLink next="/account">লগইন করুন</LoginLink></Button></main>;
  const list = db.addresses.filter((a) => a.phone === user.phone);
  const s = db.settings;
  const orders = db.orders.filter((o) => o.userPhone === user.phone).slice(0, 5);
  const orderCount = db.orders.filter((o) => o.userPhone === user.phone).length;
  const waNum = user.whatsapp ?? user.phone;
  const waNorm = normalizePhone(wa);
  const saveName = () => { if (!name.trim()) return; updateProfile(name.trim()); setEditName(false); toast.success("নাম আপডেট হয়েছে"); };
  const saveWa = (num: string) => { updateProfile(user.name, num); setEditWa(false); toast.success("হোয়াটসঅ্যাপ নম্বর আপডেট হয়েছে"); };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs className="mb-4" items={[{ label: "আমার অ্যাকাউন্ট" }]} />
      <h1 className="text-xl font-bold text-primary sm:text-2xl">আমার অ্যাকাউন্ট</h1>

      <section className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
        <div className="relative w-fit shrink-0">
          <Avatar user={user} className="size-28 text-5xl sm:size-32" />
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { setAvatar(await fileToAvatar(f)); toast.success("ছবি আপডেট হয়েছে"); } catch (err) { toast.error((err as Error).message); } }} />
          <button type="button" onClick={() => fileRef.current?.click()} aria-label="ছবি বদলান" className="absolute bottom-1 right-1 grid size-8 place-items-center rounded-full border-2 border-card bg-[#6B6F72] text-white shadow hover:bg-foreground"><Pencil size={14} /></button>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {editName ? (
            <div className="flex items-center gap-2">
              <Input className="h-11 max-w-xs rounded-lg text-lg" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveName()} autoFocus />
              <Button size="icon" className="size-11 rounded-lg" onClick={saveName} aria-label="সংরক্ষণ" disabled={!name.trim()}><Check size={18} /></Button>
              <Button size="icon" variant="ghost" className="size-11 rounded-lg" onClick={() => { setName(user.name); setEditName(false); }} aria-label="বাতিল"><X size={18} /></Button>
            </div>
          ) : (
            <p className="flex flex-wrap items-center gap-x-3 text-2xl font-semibold leading-tight">{user.name}<EditLink onClick={() => { setName(user.name); setEditName(true); }}>Edit</EditLink></p>
          )}
          <p className="text-lg leading-tight">{toBn(user.phone)}</p>
        </div>
      </section>

      <section className="mt-12 flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3"><H2>অর্ডারের ইতিহাস</H2>{orderCount > 0 && <Link to="/orders" className="text-sm font-semibold text-primary hover:underline">সব অর্ডার ({toBn(orderCount)}) →</Link>}</div>
        {orders.length === 0 ? <p className="text-muted-foreground">এখনো কোনো অর্ডার নেই। <Link to="/products" className="font-semibold text-primary hover:underline">সবজি দেখুন</Link></p> : (
          <ul className="divide-y rounded-xl border">
            {orders.map((o) => (
              <li key={o.id}>
                <Link to={`/orders/${o.id}`} className="flex items-center gap-3 p-4 hover:bg-accent/50">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2"><span className="font-bold">#{toBn(o.id.replace("AR-", ""))}</span><StatusBadge order={o} forUser /></p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{fmtDate(o.deliveryDate)} · {o.slotLabel} · {o.items.length}টি আইটেম</p>
                  </div>
                  <span className="shrink-0 font-bold">{o.finalTotal ? taka(o.finalTotal) : `~${taka(o.totalEst)}`}</span>
                  <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 flex flex-col gap-3">
        <H2>হোয়াটসঅ্যাপ নম্বর</H2>
        {editWa ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Input className="h-11 max-w-xs rounded-lg" inputMode="tel" placeholder="01XXXXXXXXX" value={wa} onChange={(e) => setWa(e.target.value)} onKeyDown={(e) => e.key === "Enter" && isValidPhone(waNorm) && saveWa(waNorm)} autoFocus aria-invalid={!!wa && !isValidPhone(waNorm)} />
              <Button size="icon" className="size-11 rounded-lg" disabled={!isValidPhone(waNorm)} onClick={() => saveWa(waNorm)} aria-label="সংরক্ষণ"><Check size={18} /></Button>
              <Button size="icon" variant="ghost" className="size-11 rounded-lg" onClick={() => setEditWa(false)} aria-label="বাতিল"><X size={18} /></Button>
            </div>
            {wa && !isValidPhone(waNorm) && <p className="text-sm text-destructive">সঠিক বাংলাদেশি নম্বর দিন (01X-XXXXXXXX)</p>}
            <button type="button" className="w-fit text-sm font-semibold text-primary hover:underline" onClick={() => saveWa(user.phone)}>লগইনের নম্বরটাই হোয়াটসঅ্যাপ নম্বর</button>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-3 text-lg"><img src={whatsappLogo} alt="হোয়াটসঅ্যাপ" className="size-6" />{toBn(waNum)}<EditLink onClick={() => { setWa(waNum === user.phone ? "" : waNum); setEditWa(true); }}>Edit</EditLink></p>
        )}
      </section>

      <section className="mt-12 flex flex-col gap-4">
        <H2>ঠিকানা</H2>
        {editing ? <AddressForm initial={editing === "new" ? undefined : editing} onSaved={() => { setEditing(null); toast.success("ঠিকানা সংরক্ষিত"); }} onCancel={() => setEditing(null)} /> : (
          <>
            {list.length === 0 ? <p className="text-muted-foreground">কোনো ঠিকানা নেই।</p> : list.map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-xl border p-4">
                <div className="flex-1 text-[15px]"><p className="font-bold">{a.label} · {db.areas.find((x) => x.id === a.areaId)?.bn}</p><p>{a.line}</p><p className="text-sm text-muted-foreground">{a.landmark}{a.note && ` · ${a.note}`}</p></div>
                <Button size="sm" variant="ghost" aria-label="সম্পাদনা" onClick={() => setEditing(a)}><Pencil size={15} /></Button>
                <Button size="sm" variant="ghost" aria-label="মুছুন" onClick={() => deleteAddress(a.id)}><Trash2 size={15} /></Button>
              </div>
            ))}
            <div><Button className={softBtn} onClick={() => setEditing("new")}><Plus size={16} />নতুন ঠিকানা</Button></div>
          </>
        )}
      </section>

      <section className="mt-12 flex flex-col gap-4">
        <H2>নোটিফিকেশন</H2>
        <label className="flex items-start gap-3"><Switch className="mt-0.5" checked={user.notif.push} disabled={!s.channels.push || typeof Notification === "undefined"} onCheckedChange={async (v) => { if (v) { const r = await askPush(); setNotifPref({ push: r === "granted" }); if (r !== "granted") toast.info("ব্রাউজারে অনুমতি দেওয়া হয়নি"); } else setNotifPref({ push: false }); }} /><span><span className="block">ব্রাউজার পুশ নোটিফিকেশন</span><span className="block text-sm text-muted-foreground">দাম বদল আর ডেলিভারির খবর পাবেন</span></span></label>
        <label className="flex items-start gap-3"><Switch className="mt-0.5" checked={user.notif.reminder} onCheckedChange={(v) => setNotifPref({ reminder: v })} /><span><span className="block">অর্ডারের রিমাইন্ডার</span><span className="block text-sm text-muted-foreground">অর্ডারের সময় শেষ হওয়ার আগে মনে করিয়ে দেওয়া হবে</span></span></label>
        <label className="flex items-start gap-3"><Switch className="mt-0.5" checked={user.notif.promo} onCheckedChange={(v) => setNotifPref({ promo: v })} /><span><span className="block">প্রমোশনাল বার্তা</span><span className="block text-sm text-muted-foreground">দিনে সর্বোচ্চ {toBn(s.promoPerDay)}টি</span></span></label>
      </section>

      <div className="mt-14"><Button variant="destructive" className="h-11 gap-2 rounded-lg px-4 font-semibold" onClick={() => setConfirm(true)}><Trash2 size={16} />অ্যাকাউন্ট মুছুন</Button></div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>অ্যাকাউন্ট মুছবেন?</DialogTitle><DialogDescription>আপনার প্রোফাইল আর সেভ করা সব ঠিকানা মুছে যাবে। পুরোনো অর্ডারের হিসাব আমাদের কাছে থাকবে। এটা ফেরানো যায় না।</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setConfirm(false)}>থাক</Button><Button variant="destructive" onClick={() => { deleteAccount(); setConfirm(false); toast.success("অ্যাকাউন্ট মুছে গেছে"); nav("/"); }}>হ্যাঁ, মুছুন</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
