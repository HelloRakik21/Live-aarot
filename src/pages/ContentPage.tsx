import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { useDb } from "@/lib/store";

/** An admin-written page (about, terms…). Sets the browser title and meta description from the SEO fields. */
export default function ContentPage() {
  const { slug } = useParams();
  const page = useDb().settings.pages?.find((p) => p.slug === slug && p.active);
  useEffect(() => {
    if (!page) return;
    const prev = document.title, title = page.seoTitleBn || page.titleBn;
    document.title = `${title} | live আড়ৎ`;
    let m = document.querySelector<HTMLMetaElement>('meta[name="description"]'); const had = !!m, old = m?.content ?? "";
    if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
    m.content = page.seoDescBn || page.bodyBn.slice(0, 150);
    return () => { document.title = prev; if (had) m!.content = old; else m!.remove(); };
  }, [page]);
  if (!page) return <main className="mx-auto max-w-xl px-6 py-20 text-center"><p className="mb-6 text-lg">পেজটি পাওয়া যায়নি।</p><Button asChild><Link to="/">হোমে যান</Link></Button></main>;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Breadcrumbs className="mb-4" items={[{ label: page.titleBn }]} />
      <h1 className="mb-6 text-2xl font-black tracking-tight sm:text-3xl">{page.titleBn}</h1>
      <div className="flex flex-col gap-4 whitespace-pre-line text-[16px] leading-relaxed text-muted-foreground">{page.bodyBn}</div>
    </main>
  );
}
