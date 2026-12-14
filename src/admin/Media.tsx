import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, Folder, ImageOff, ImagePlus, RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Guard, PageTitle } from "./AdminLayout";
import { deleteMedia, listMedia, putMedia } from "@/lib/mediaDb";
import { cn, uid } from "@/lib/utils";

type Item = { id: string; name: string; folder: string; url: string; uploaded: boolean; size?: number };
const FILES = import.meta.glob("/src/assets/**/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const BUILTIN: Item[] = Object.entries(FILES).map(([path, url]) => { const parts = path.replace("/src/assets/", "").split("/"); return { id: path, name: parts.pop()!, folder: parts.join("/") || "assets", url, uploaded: false }; }).filter((x) => !x.folder.startsWith("emoji"));
const kb = (n?: number) => (n ? `${Math.max(1, Math.round(n / 1024))} KB` : "");

export default function Media() {
  const [up, setUp] = useState<Item[]>([]);
  const [folder, setFolder] = useState("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  const reload = useCallback(async () => {
    try { const all = await listMedia(); urls.current.forEach(URL.revokeObjectURL); urls.current = []; setUp(all.sort((a, b) => b.at - a.at).map((m) => { const url = URL.createObjectURL(m.blob); urls.current.push(url); return { id: m.id, name: m.name, folder: m.folder, url, uploaded: true, size: m.size }; })); } catch { toast.error("আপলোড করা ফাইল পড়া যায়নি"); }
  }, []);
  useEffect(() => { void reload(); return () => urls.current.forEach(URL.revokeObjectURL); }, [reload]);

  const all = useMemo(() => [...up, ...BUILTIN], [up]);
  const folders = useMemo(() => { const m = new Map<string, number>(); all.forEach((x) => m.set(x.folder, (m.get(x.folder) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [all]);
  const view = all.filter((x) => (folder === "all" || x.folder === folder) && (!q || `${x.folder}/${x.name}`.toLowerCase().includes(q.toLowerCase())));

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return; setBusy(true);
    try { for (const f of Array.from(files)) { if (!f.type.startsWith("image/")) { toast.error(`${f.name}: শুধু ছবি আপলোড করা যায়`); continue; } await putMedia({ id: uid("m"), name: f.name, folder: "uploads", type: f.type, size: f.size, at: Date.now(), blob: f }); } await reload(); toast.success("আপলোড হয়েছে"); setFolder("uploads"); }
    catch { toast.error("আপলোড করা যায়নি"); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  const download = (x: Item) => { const a = document.createElement("a"); a.href = x.url; a.download = x.name; a.click(); };
  const copy = async (x: Item) => { await navigator.clipboard?.writeText(x.uploaded ? x.name : new URL(x.url, location.href).href); toast.success(x.uploaded ? "ফাইলের নাম কপি হয়েছে" : "লিংক কপি হয়েছে"); };
  const remove = async (x: Item) => { await deleteMedia(x.id); await reload(); toast.success("মুছে ফেলা হয়েছে"); };

  const chip = (on: boolean) => cn("flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground");
  return (
    <Guard perm="products">
      <PageTitle sub="পণ্য, ব্যানার ও আপলোড করা ছবি এক জায়গায় দেখুন, ডাউনলোড বা কপি করুন" actions={<><Button variant="outline" size="icon" onClick={() => void reload()} aria-label="রিফ্রেশ"><RefreshCw size={16} /></Button><Button onClick={() => input.current?.click()} disabled={busy}><ImagePlus size={16} />ছবি আপলোড</Button></>}>মিডিয়া গ্যালারি</PageTitle>
      <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void onFiles(e.target.files)} />
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className={chip(folder === "all")} onClick={() => setFolder("all")}><Folder size={16} />সব ফাইল ({all.length})</button>
        {folders.map(([f, n]) => <button key={f} type="button" className={chip(folder === f)} onClick={() => setFolder(f)}><Folder size={16} />{f} ({n})</button>)}
      </div>
      <div className="relative mb-4 max-w-xl"><Search size={16} className="absolute left-3 top-3 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ফাইলের নাম বা ফোল্ডার দিয়ে খুঁজুন…" className="h-10 w-full rounded-xl border bg-card pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" /></div>
      <p className="mb-3 text-sm font-semibold text-muted-foreground">{view.length}টি ফাইল দেখাচ্ছে{folder !== "all" && ` — ${folder}`}</p>
      {view.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {view.map((x) => (
            <div key={x.id} className="group overflow-hidden rounded-2xl border bg-card">
              <div className="relative aspect-square bg-muted"><img src={x.url} alt={x.name} loading="lazy" className="size-full object-cover" /><span className={cn("absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wide", x.uploaded ? "bg-emerald-600 text-white" : "bg-foreground/80 text-background")}>{x.uploaded ? "Upload" : x.folder.split("/")[0]}</span></div>
              <div className="flex flex-col gap-2 p-3"><p className="truncate text-sm font-bold" title={x.name}>{x.name}</p><p className="truncate text-xs text-muted-foreground">{x.folder}{x.size ? ` · ${kb(x.size)}` : ""}</p>
                <div className="flex gap-1"><Button size="icon" variant="outline" className="size-8" onClick={() => download(x)} aria-label="ডাউনলোড"><Download size={14} /></Button><Button size="icon" variant="outline" className="size-8" onClick={() => void copy(x)} aria-label="কপি"><Copy size={14} /></Button>{x.uploaded && <Button size="icon" variant="outline" className="ml-auto size-8 text-destructive" onClick={() => void remove(x)} aria-label="মুছুন"><Trash2 size={14} /></Button>}</div></div>
            </div>))}
        </div>
      ) : <div className="grid place-items-center gap-2 rounded-2xl border bg-card py-16 text-center text-muted-foreground"><ImageOff /><p>কোনো ছবি পাওয়া যায়নি</p></div>}
      <p className="mt-6 text-xs text-muted-foreground">আপলোড করা ছবি এই ব্রাউজারেই থাকে (সার্ভার স্টোরেজ এখনো যোগ হয়নি)। ব্রাউজারের ডেটা মুছলে এগুলোও যাবে, তাই দরকারি ছবি আলাদা করে রাখুন।</p>
    </Guard>
  );
}
