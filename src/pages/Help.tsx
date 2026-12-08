import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Phone } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { LeadForm } from "@/components/LeadForm";
import { useDb } from "@/lib/store";
import { fmtHM } from "@/lib/time";
import { taka, toBn } from "@/lib/utils";

export default function Help() {
  const db = useDb();
  const s = db.settings;
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);
  const faq: [string, string][] = [
    ["অর্ডারের সময় ও ডেলিভারি কখন?", `আজ ${fmtHM(s.cutoff)}-এর মধ্যে অর্ডার করলে পরদিন সকালে ডেলিভারি। সকাল ${fmtHM(s.marketStart)}–${fmtHM(s.marketEnd)} আমরা বাজারে কেনাকাটা করি, তখন নতুন অর্ডার নেওয়া বন্ধ থাকে। শুক্রবার ও সরকারি ছুটিতে ডেলিভারি বন্ধ থাকতে পারে — আগের দিনই সাইটে জানানো হয়।`],
    ["কোন কোন এলাকায় ডেলিভারি?", db.areas.filter((a) => a.active).map((a) => a.bn).join(", ") + "। অন্য এলাকা হলে নম্বর রেখে যান, শুরু হলে জানাব।"],
    ["দাম কেন আনুমানিক?", "আমরা বাজারদরে সবজি কিনি, আর বাজারের দাম রোজ বদলায়। তাই অর্ডারের সময় দাম আনুমানিক। দাম বদলালে আপনাকে জানানো হয়, আর চূড়ান্ত দাম ডেলিভারির সময়ের ওজন ও দাম অনুযায়ী ঠিক হয়।"],
    ["পেমেন্ট কীভাবে?", `অর্ডারের সময় কোনো টাকা লাগে না। ডেলিভারির সময় ক্যাশ, bKash বা নগদে দিন।${s.roundTotal ? " মোট পুরো টাকায় রাউন্ড করা হয়, তাই ভাংতির ঝামেলা নেই।" : ""}`],
    ["ন্যূনতম অর্ডার কত?", `${taka(s.minOrder)}।`],
    ["অর্ডার বদলাতে বা বাতিল করতে চাইলে?", `cut-off পর্যন্ত (আগের দিন ${fmtHM(s.cutoff)}) নিজেই অর্ডার বদলাতে বা বাতিল করতে পারবেন। এরপর সাপোর্টে ফোন করুন।`],
    ["সবজি খারাপ বা কম পেলে?", `পৌঁছানোর ${toBn(s.complaintWindowMin)} মিনিটের মধ্যে অর্ডার পেজ থেকে অভিযোগ করুন (ছবিসহ)। যাচাইয়ের পর ${s.refundMethods.refund ? "রিফান্ড (bKash Send Money)" : ""}${s.refundMethods.refund && s.refundMethods.adjust ? " বা " : ""}${s.refundMethods.adjust ? "পরের অর্ডারে সমন্বয়" : ""} করা হয়।`],
    ["বাসায় কেউ না থাকলে?", "অর্ডারের সময় ডেলিভারি নোটে লিখে দিন (যেমন: দারোয়ানের কাছে দিন)। রাইডার কল করবেন। ডেলিভারি ব্যর্থ হলে খরচ আমাদের, তবে পরপর দুইবার ব্যর্থ হলে পরের অর্ডারে ফোন কনফার্মেশন লাগবে।"],
  ];
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
      <Breadcrumbs items={[{ label: "সাহায্য" }]} />
      <section>
        <h1 className="mb-5 text-xl font-bold text-primary sm:text-2xl">কীভাবে কাজ করে</h1>
        <div className="grid gap-3 md:grid-cols-3">{[["1. অর্ডার", "আজ রাতের মধ্যে সবজি বেছে অর্ডার দিন।"], ["2. বাজার থেকে সংগ্রহ", "সকালে আমরা বাজার থেকে কিনে প্যাক করি।"], ["3. দরজায় ডেলিভারি", "সকালে পৌঁছে দিই, হাতে পেয়ে টাকা দিন।"]].map(([t, d]) => <Card key={t} className="p-5"><h3 className="mb-1 text-lg font-bold">{t}</h3><p className="text-muted-foreground">{d}</p></Card>)}</div>
      </section>
      <section id="faq">
        <h2 className="mb-4 text-xl font-bold text-primary sm:text-2xl">প্রশ্নোত্তর</h2>
        <Accordion type="single" collapsible className="rounded-xl border bg-card px-4">{faq.map(([q, a], i) => <AccordionItem key={i} value={String(i)}><AccordionTrigger className="text-left text-base">{q}</AccordionTrigger><AccordionContent className="text-[15px]">{a}</AccordionContent></AccordionItem>)}</Accordion>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-2 p-5"><h3 className="text-lg font-bold">যোগাযোগ</h3><a href={`tel:${s.supportPhone}`} className="flex items-center gap-2 font-semibold text-primary"><Phone size={16} />{toBn(s.supportPhone)}</a>{s.supportWhatsapp && <p className="text-sm">WhatsApp: {toBn(s.supportWhatsapp)}</p>}</Card>
        {s.features.leadCapture && <Card className="gap-0 p-5"><h3 className="mb-2 text-lg font-bold">আপনার এলাকায় আসছে</h3><LeadForm /></Card>}
      </section>
    </main>
  );
}
