import { useState } from "react";
import { Link } from "react-router-dom";
import { Truck, Bell, CalendarClock, Check, Headset, Languages, Plus, Trash2, Wallet, X, type LucideIcon } from "lucide-react";
import { T, type Tone } from "./tone";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field, Pick } from "@/components/Pick";
import { Guard, PageTitle } from "./AdminLayout";
import { resetDemo, updateSettings } from "@/lib/actions";
import { orderingState } from "@/lib/rules";
import { EVENT_LABEL, type EventKey, type Settings } from "@/lib/settings";
import { useDb } from "@/lib/store";
import { fmtDate, fmtHM } from "@/lib/time";
import { normalizeDigits, taka, toBn, uid } from "@/lib/utils";

const DAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
const Sw = ({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) => (
  <label className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${checked ? "border-emerald-600/30 bg-emerald-50 dark:bg-emerald-400/10" : ""}`}><span><span className="text-sm font-semibold">{label}</span>{hint && <span className="block text-[13px] leading-5 text-muted-foreground">{hint}</span>}</span><Switch checked={checked} onCheckedChange={onChange} /></label>
);
const Num = ({ v, on, ...p }: { v: number; on: (n: number) => void } & Omit<React.ComponentProps<typeof Input>, "value" | "onChange">) => <Input inputMode="decimal" value={v} onChange={(e) => on(Number(normalizeDigits(e.target.value)) || 0)} {...p} />;

const Sec = ({ icon: Icon, tone, children }: { icon: LucideIcon; tone: Tone; children: React.ReactNode }) => (
  <span className="flex items-center gap-3 text-base font-bold"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${T[tone].chip}`}><Icon size={18} /></span>{children}</span>
);
const Group = ({ title, children, cols = 2 }: { title: string; children: React.ReactNode; cols?: 2 | 3 }) => (
  <section className="flex flex-col gap-3 border-t pt-6 first:border-0 first:pt-0"><h3 className="flex items-center gap-2 text-sm font-bold"><span className="h-4 w-1 rounded-full bg-primary" aria-hidden />{title}</h3><div className={cols === 3 ? "grid gap-4 md:grid-cols-3" : "grid gap-4 md:grid-cols-2"}>{children}</div></section>
);

export default function SettingsPage() {
  const db = useDb();
  const [d, setD] = useState<Settings>(() => structuredClone(db.settings));
  const [hol, setHol] = useState({ date: "", label: "" });
  const dirty = JSON.stringify(d) !== JSON.stringify(db.settings);
  const set = (fn: (s: Settings) => void) => setD((cur) => { const n = structuredClone(cur); fn(n); return n; });
  const prev = orderingState({ ...db, settings: d });
  const save = () => { updateSettings("কনফিগারেশন", (s) => Object.assign(s, structuredClone(d))); toast.success("সেটিংস সংরক্ষিত (অডিট লগে)"); };
  return (
    <Guard perm="settings">
      <div className="max-w-4xl">
      <PageTitle actions={<>{dirty && <Button variant="ghost" onClick={() => setD(structuredClone(db.settings))}>বাতিল</Button>}{dirty ? <Button onClick={save}>সংরক্ষণ</Button> : <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success"><Check size={16} />সব সংরক্ষিত</span>}</>}>সেটিংস</PageTitle>
      <Card className="mb-5 gap-0 border-emerald-600/25 bg-emerald-50/60 p-5 dark:bg-emerald-400/5">
        <p className="mb-3 text-sm font-semibold">ইউজার এখন যা দেখবে {dirty && <span className="text-xs font-normal text-muted-foreground">(সংরক্ষণের আগে)</span>}</p>
        <dl className="grid gap-x-8 gap-y-2.5 text-sm md:grid-cols-2 [&_dt]:text-[13px] [&_dt]:font-semibold [&_dt]:text-primary">
          <div><dt>অর্ডার</dt><dd>{prev.open ? `আজ ${fmtHM(d.cutoff)}-এর মধ্যে অর্ডার → ${fmtDate(prev.deliveryDate)} সকালে` : prev.reason === "market" ? `অর্ডার বন্ধ, খুলবে ${fmtHM(d.marketEnd)}-এ` : "আজকের অর্ডার বন্ধ (সীমা পূর্ণ)"}</dd></div>
          <div><dt>ডেলিভারি সময়</dt><dd>{d.slots.filter((s) => s.active).map((s) => s.label).join(" · ") || "—"}</dd></div>
          <div><dt>পেমেন্ট</dt><dd>{[d.payments.cash && "ক্যাশ", d.payments.bkash && "bKash", d.payments.nagad && "Nagad", d.payments.card && "কার্ড"].filter(Boolean).join(", ")}</dd></div>
          <div><dt>ন্যূনতম অর্ডার ও চার্জ</dt><dd className="tabular-nums">{taka(d.minOrder)} · ডেলিভারি (ডিফল্ট) {taka(d.defaultDeliveryCharge)}</dd></div>
          <div><dt>মোড</dt><dd>{d.orderMode === "preorder" ? "প্রি-অর্ডার (অর্ডার অনুযায়ী কেনা)" : "স্টক মোড (গুদামে রাখা সবজি)"}</dd></div>
          <div><dt>সংখ্যা</dt><dd>{d.numerals === "bn" ? "১২৩ (বাংলা)" : "123 (ইংরেজি)"}</dd></div>
        </dl>
      </Card>
      <Accordion type="multiple" defaultValue={["order", "delivery"]} className="rounded-xl border bg-card px-4">
        <AccordionItem value="order"><AccordionTrigger><Sec icon={CalendarClock} tone="blue">অর্ডার মোড, cut-off ও বাজার-সময়</Sec></AccordionTrigger><AccordionContent className="flex flex-col gap-7">
          <Group title="অর্ডার নিয়ম">
            <Field label="অর্ডার মোড"><Pick value={d.orderMode} onChange={(v) => set((s) => { s.orderMode = v as Settings["orderMode"]; })} options={[{ value: "preorder", label: "প্রি-অর্ডার (অর্ডার অনুযায়ী কেনা)" }, { value: "stock", label: "স্টক মোড (গুদামে রাখা সবজি)" }]} /></Field>
            <Field label="স্টক শেষ হলে কী হবে"><Pick value={d.outOfStockPolicy} onChange={(v) => set((s) => { s.outOfStockPolicy = v as Settings["outOfStockPolicy"]; })} options={[{ value: "cancel", label: "বাতিল" }, { value: "partial", label: "আংশিক ডেলিভারি" }, { value: "ask", label: "ইউজারের অনুমতিসাপেক্ষে বদল" }, { value: "auto", label: "অটো বদল" }]} /></Field>
            <Field label="দৈনিক অর্ডার সীমা (০ = সীমাহীন)"><Num v={d.dailyCapacity} on={(n) => set((s) => { s.dailyCapacity = n; })} /></Field>
            <Field label="প্রথম অর্ডারে সর্বোচ্চ (৳, ০ = সীমাহীন)" hint="ভুয়া অর্ডার রোধে"><Num v={d.firstOrderLimit} on={(n) => set((s) => { s.firstOrderLimit = n; })} /></Field>
            <Field label="পরপর কতবার ডেলিভারি ব্যর্থ হলে ফোন কনফার্মেশন"><Num v={d.failedConfirmThreshold} on={(n) => set((s) => { s.failedConfirmThreshold = n; })} /></Field>
          </Group>
          <Group title="সময়" cols={3}>
            <Field label="cut-off সময়"><Input type="time" value={d.cutoff} onChange={(e) => set((s) => { s.cutoff = e.target.value; })} /></Field>
            <Field label="বাজার-সময় শুরু (অর্ডার বন্ধ)"><Input type="time" value={d.marketStart} onChange={(e) => set((s) => { s.marketStart = e.target.value; })} /></Field>
            <Field label="বাজার-সময় শেষ (অর্ডার আবার খোলে)"><Input type="time" value={d.marketEnd} onChange={(e) => set((s) => { s.marketEnd = e.target.value; })} /></Field>
          </Group>
          <Group title="দাম ও ডেলিভারি চার্জ">
            <Field label="ন্যূনতম অর্ডার (৳)"><Num v={d.minOrder} on={(n) => set((s) => { s.minOrder = n; })} /></Field>
            <Field label="ডিফল্ট ডেলিভারি চার্জ (৳)" hint="এলাকাভিত্তিক বদল 'এলাকা' পেজে"><Num v={d.defaultDeliveryCharge} on={(n) => set((s) => { s.defaultDeliveryCharge = n; })} /></Field>
            <Field label="এর বেশি কিনলে ডেলিভারি ফ্রি (৳)" hint="০ = বন্ধ। চেকআউটে 'আর ৳X কিনলে ফ্রি' বার দেখাবে"><Num v={d.freeDeliveryOver} on={(n) => set((s) => { s.freeDeliveryOver = n; })} /></Field>
            <Sw label="মোট পুরো টাকায় রাউন্ড করুন" hint="ভাংতির ঝামেলা কমায়" checked={d.roundTotal} onChange={(v) => set((s) => { s.roundTotal = v; })} />
          </Group>
          <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted p-3 md:col-span-2"><p className="text-sm"><b>কুপন কোড</b> <span className="text-muted-foreground">এখন আলাদা "কুপন" পেজে — মেয়াদ, ব্যবহারসীমা, Featured সহ</span></p><Button size="sm" variant="outline" asChild><Link to="/admin/coupons">কুপন পেজ</Link></Button></div>
        </AccordionContent></AccordionItem>

        <AccordionItem value="delivery"><AccordionTrigger><Sec icon={Truck} tone="green">ডেলিভারি স্লট, বন্ধের দিন ও ব্যানার</Sec></AccordionTrigger><AccordionContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">{d.slots.map((sl, i) => <div key={sl.id} className="flex items-center gap-2"><Input value={sl.label} onChange={(e) => set((s) => { s.slots[i].label = e.target.value; })} /><Switch checked={sl.active} onCheckedChange={(v) => set((s) => { s.slots[i].active = v; })} />
            {d.areaSlots && <Input className="w-56" placeholder="এলাকা আইডি (কমা), ফাঁকা = সব" value={sl.areaIds.join(",")} onChange={(e) => set((s) => { s.slots[i].areaIds = e.target.value.split(",").map((x) => x.trim()).filter(Boolean); })} />}
            <Button size="sm" variant="ghost" onClick={() => set((s) => { s.slots.splice(i, 1); })}><Trash2 size={14} /></Button></div>)}
            <Button size="sm" variant="outline" className="w-fit" onClick={() => set((s) => { s.slots.push({ id: uid("s"), label: "নতুন স্লট", active: true, areaIds: [] }); })}><Plus size={14} />স্লট যোগ</Button></div>
          <Sw label="এলাকা অনুযায়ী আলাদা স্লট (V2)" checked={d.areaSlots} onChange={(v) => set((s) => { s.areaSlots = v; })} />
          <Field label="সাপ্তাহিক ডেলিভারি বন্ধ"><div className="flex flex-wrap gap-1.5">{DAYS.map((x, i) => <Button key={x} size="sm" aria-pressed={d.offWeekdays.includes(i)} variant={d.offWeekdays.includes(i) ? "default" : "outline"} onClick={() => set((s) => { s.offWeekdays = s.offWeekdays.includes(i) ? s.offWeekdays.filter((y) => y !== i) : [...s.offWeekdays, i]; })}>{x}</Button>)}</div></Field>
          <Field label="ছুটির ক্যালেন্ডার (রমজান, ঈদ, হরতাল, বন্যা...)" hint="এই দিনে ডেলিভারি বন্ধ; আগের দিনই সাইটে ব্যানার যাবে">
            <div className="flex flex-wrap gap-2">{d.holidays.map((h) => <Button key={h.date} size="sm" variant="secondary" onClick={() => set((s) => { s.holidays = s.holidays.filter((x) => x.date !== h.date); })}>{fmtDate(h.date)} — {h.label} <X size={12} /></Button>)}</div>
            <div className="mt-2 flex gap-2"><Input type="date" className="w-44" value={hol.date} onChange={(e) => setHol({ ...hol, date: e.target.value })} /><Input placeholder="কারণ (ঈদ, হরতাল)" value={hol.label} onChange={(e) => setHol({ ...hol, label: e.target.value })} /><Button variant="outline" disabled={!hol.date || !hol.label} onClick={() => { set((s) => { s.holidays.push(hol); }); setHol({ date: "", label: "" }); }}>যোগ</Button></div>
          </Field>
          <Sw label="দেরির ব্যানার চালু (বৃষ্টি/জলাবদ্ধতা)" hint="এক ক্লিকে সব ইউজার দেখবে" checked={d.delayBanner.on} onChange={(v) => set((s) => { s.delayBanner.on = v; })} />
          <Input value={d.delayBanner.text} onChange={(e) => set((s) => { s.delayBanner.text = e.target.value; })} />
        </AccordionContent></AccordionItem>

        <AccordionItem value="pay"><AccordionTrigger><Sec icon={Wallet} tone="amber">পেমেন্ট</Sec></AccordionTrigger><AccordionContent className="grid gap-3 md:grid-cols-2">
          <Sw label="ক্যাশ (রাইডারকে হাতে দেওয়া)" checked={d.payments.cash} onChange={(v) => set((s) => { s.payments.cash = v; })} />
          <Sw label="bKash (রাইডার পৌঁছালে)" checked={d.payments.bkash} onChange={(v) => set((s) => { s.payments.bkash = v; })} />
          <Sw label="Nagad (পরে)" checked={d.payments.nagad} onChange={(v) => set((s) => { s.payments.nagad = v; })} />
          <Sw label="কার্ড (পরে)" checked={d.payments.card} onChange={(v) => set((s) => { s.payments.card = v; })} />
          <Field label="bKash গ্রহণ মোড" hint="API মোড শুধু ডিজাইন/সেটিংসে — ইন্টিগ্রেশন পরের পার্টে"><Pick value={d.bkashMode} onChange={(v) => set((s) => { s.bkashMode = v as Settings["bkashMode"]; })} options={[{ value: "personal", label: "ব্যক্তিগত নম্বর (ম্যানুয়াল ক্লিয়ার)" }, { value: "api", label: "bKash API (অটো ক্লিয়ার — পরে)" }]} /></Field>
          <Field label="bKash পার্সোনাল নম্বর (গ্রাহক দেখবে)"><Input value={d.bkashNumber} onChange={(e) => set((s) => { s.bkashNumber = e.target.value; })} /></Field>
          <Field label="নগদ (Nagad) পার্সোনাল নম্বর (গ্রাহক দেখবে)"><Input value={d.nagadNumber} onChange={(e) => set((s) => { s.nagadNumber = e.target.value; })} /></Field>
        </AccordionContent></AccordionItem>

        <AccordionItem value="notif"><AccordionTrigger><Sec icon={Bell} tone="blue">নোটিফিকেশন চ্যানেল ও বার্তা</Sec></AccordionTrigger><AccordionContent className="flex flex-col gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Sw label="ব্রাউজার পুশ" checked={d.channels.push} onChange={(v) => set((s) => { s.channels.push = v; })} />
            <Sw label="অন-সাইট (বেল, কাউন্টডাউন, ব্যানার)" checked={d.channels.onsite} onChange={(v) => set((s) => { s.channels.onsite = v; })} />
            <Sw label="ক্যালেন্ডার বোতাম (.ics)" checked={d.channels.calendar} onChange={(v) => set((s) => { s.channels.calendar = v; })} />
            <Sw label="WhatsApp Business API (বাজেট হলে)" hint="চালু করলে বার্তা কিউতে লগ হবে" checked={d.channels.whatsapp} onChange={(v) => set((s) => { s.channels.whatsapp = v; })} />
            <Sw label="SMS গেটওয়ে" hint="চালু করলে বার্তা কিউতে লগ হবে" checked={d.channels.sms} onChange={(v) => set((s) => { s.channels.sms = v; })} />
            <Sw label="দাম বদলের নোটিফিকেশন" checked={d.priceNotify} onChange={(v) => set((s) => { s.priceNotify = v; })} />
            <Field label="cut-off রিমাইন্ডার সময় (ঘণ্টা আগে ১ ঘণ্টা — ফিক্সড)"><Input value="cut-off এর ১ ঘণ্টা আগে" disabled /></Field>
            <Field label="রান্নার সময়ের রিমাইন্ডার (রমজানে বদলান)"><Input type="time" value={d.cookTime} onChange={(e) => set((s) => { s.cookTime = e.target.value; })} /></Field>
            <Field label="দিনে সর্বোচ্চ প্রমোশনাল বার্তা"><Num v={d.promoPerDay} on={(n) => set((s) => { s.promoPerDay = n; })} /></Field>
            <Field label="দামের লাফ সতর্কতা (গুণ)"><Num v={d.priceWarnMultiple} on={(n) => set((s) => { s.priceWarnMultiple = n || 2; })} /></Field>
          </div>
          <p className="text-sm text-muted-foreground">বার্তার টেমপ্লেট (চ্যানেল-নিরপেক্ষ)। ভেরিয়েবল: {"{order} {date} {slot} {rider} {riderPhone} {items} {diff} {cutoff}"}</p>
          {(Object.keys(EVENT_LABEL) as EventKey[]).map((k) => <Field key={k} label={EVENT_LABEL[k]}><Textarea rows={2} value={d.templates[k]} onChange={(e) => set((s) => { s.templates[k] = e.target.value; })} /></Field>)}
        </AccordionContent></AccordionItem>

        <AccordionItem value="support"><AccordionTrigger><Sec icon={Headset} tone="red">অভিযোগ, OTP ও যোগাযোগ</Sec></AccordionTrigger><AccordionContent className="grid gap-4 md:grid-cols-2">
          <Field label="অভিযোগের সময়সীমা (মিনিট, পৌঁছানোর পর)"><Num v={d.complaintWindowMin} on={(n) => set((s) => { s.complaintWindowMin = n; })} /></Field>
          <div className="flex flex-col gap-2"><Sw label="সমাধান: রিফান্ড (bKash)" checked={d.refundMethods.refund} onChange={(v) => set((s) => { s.refundMethods.refund = v; })} /><Sw label="সমাধান: পরের অর্ডারে সমন্বয়" checked={d.refundMethods.adjust} onChange={(v) => set((s) => { s.refundMethods.adjust = v; })} /></div>
          <Field label="OTP পুনঃপ্রেরণ সীমা (১০ মিনিটে)"><Num v={d.otpResendLimit} on={(n) => set((s) => { s.otpResendLimit = n; })} /></Field>
          <Field label="OTP মেয়াদ (সেকেন্ড)"><Num v={d.otpExpirySec} on={(n) => set((s) => { s.otpExpirySec = n; })} /></Field>
          <Field label="সাপোর্ট ফোন"><Input value={d.supportPhone} onChange={(e) => set((s) => { s.supportPhone = e.target.value; })} /></Field>
          <Field label="WhatsApp নম্বর (ঐচ্ছিক)"><Input value={d.supportWhatsapp} onChange={(e) => set((s) => { s.supportWhatsapp = e.target.value; })} /></Field>
        </AccordionContent></AccordionItem>

        <AccordionItem value="lang"><AccordionTrigger><Sec icon={Languages} tone="blue">ভাষা ও ফিচার সুইচ</Sec></AccordionTrigger><AccordionContent className="grid gap-3 md:grid-cols-2">
          <Field label="সংখ্যা ও দামের অঙ্ক"><Pick value={d.numerals} onChange={(v) => set((s) => { s.numerals = v as "bn" | "en"; })} options={[{ value: "bn", label: "বাংলা অঙ্ক (১২৩)" }, { value: "en", label: "ইংরেজি অঙ্ক (123)" }]} /></Field>
          <Sw label="লিড/ওয়েটলিস্ট (এলাকার বাইরে)" checked={d.features.leadCapture} onChange={(v) => set((s) => { s.features.leadCapture = v; })} />
          <Sw label="প্রি-মেড বাস্কেট" checked={d.features.baskets} onChange={(v) => set((s) => { s.features.baskets = v; })} />
          <Sw label="রিপিট অর্ডার বোতাম" checked={d.features.repeatOrder} onChange={(v) => set((s) => { s.features.repeatOrder = v; })} />
          <Sw label="ক্যালেন্ডারে যোগ করুন বোতাম" checked={d.features.calendarButton} onChange={(v) => set((s) => { s.features.calendarButton = v; })} />
          <Sw label="ঠিকানায় ম্যাপ পিন (V2)" checked={d.features.mapPin} onChange={(v) => set((s) => { s.features.mapPin = v; })} />
          <Sw label="লাভ-লস রিপোর্ট (V2)" checked={d.features.profitReport} onChange={(v) => set((s) => { s.features.profitReport = v; })} />
        </AccordionContent></AccordionItem>
      </Accordion>
      <div className="mt-6 rounded-xl border border-dashed p-4"><p className="mb-2 text-sm text-muted-foreground">ডেমো ডেটা মুছে নতুন করে শুরু করতে চাইলে:</p><Button variant="outline" size="sm" onClick={() => { if (confirm("সব ডেটা রিসেট হবে। নিশ্চিত?")) { resetDemo(); setD(structuredClone(db.settings)); toast("রিসেট হয়েছে"); window.location.reload(); } }}>ডেমো ডেটা রিসেট</Button><span className="ml-3 text-xs text-muted-foreground">{toBn(db.orders.length)}টি অর্ডার সংরক্ষিত</span></div>
      </div>
      {dirty && <div className="admin-save no-print mt-4 flex flex-wrap items-center justify-end gap-2 rounded-xl border bg-card p-3 shadow-lg"><span className="flex-1 text-sm font-semibold max-sm:basis-full">সংরক্ষণ না করা পরিবর্তন আছে</span><Button variant="ghost" onClick={() => setD(structuredClone(db.settings))}>বাতিল</Button><Button onClick={save}>সংরক্ষণ</Button></div>}
    </Guard>
  );
}
