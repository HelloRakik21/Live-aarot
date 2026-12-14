import { ProductThumb } from "@/components/ProductThumb";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, Package, Search, User } from "lucide-react";
import { matchProduct, useStaff } from "@/lib/hooks";
import { can } from "@/lib/perms";
import { useDb } from "@/lib/store";
import { cn, normalizeDigits, taka, toBn } from "@/lib/utils";

/** Header search: orders (id, name, phone, area), products and customers, each result opens the right admin page. */
export function AdminSearch({ className }: { className?: string }) {
  const db = useDb();
  const staff = useStaff();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener("pointerdown", h); return () => document.removeEventListener("pointerdown", h); }, []);

  const res = useMemo(() => {
    const s = normalizeDigits(q.trim()).toLowerCase();
    if (s.length < 2) return null;
    const orders = can(staff?.role, "orders") ? db.orders.filter((o) => [o.id, o.userName, o.userPhone, o.addr.areaName, o.addr.phone].some((x) => x.toLowerCase().includes(s))).slice(0, 5) : [];
    const products = can(staff?.role, "products") || can(staff?.role, "prices") ? db.products.filter((p) => matchProduct(p, s)).slice(0, 5) : [];
    const users = can(staff?.role, "orders") ? db.users.filter((u) => !u.role && (u.name.toLowerCase().includes(s) || u.phone.includes(s))).slice(0, 4) : [];
    return { orders, products, users, n: orders.length + products.length + users.length };
  }, [q, db, staff]);

  const go = (to: string) => { setOpen(false); setQ(""); nav(to); };
  const row = "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-accent";
  return (
    <div ref={box} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} className={cn("relative", className)}>
      <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false);
        if (open && e.key === "Enter" && !e.nativeEvent.isComposing) box.current?.querySelector("button")?.click(); }} type="search" placeholder={can(staff?.role, "products") ? "অর্ডার, পণ্য বা গ্রাহক" : can(staff?.role, "orders") ? "অর্ডার বা গ্রাহক খুঁজুন" : "পণ্য খুঁজুন"} aria-label="খুঁজুন" className="h-10 w-full rounded-xl border bg-muted pl-9 pr-2 text-base sm:text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      {open && res && (
        <div className="fixed inset-x-3 top-15 z-50 max-h-[65dvh] sm:absolute sm:inset-x-0 sm:top-12 sm:min-w-72 overflow-y-auto rounded-2xl border bg-card p-2 shadow-xl">
          {res.n === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">কিছু পাওয়া যায়নি</p>}
          {res.orders.length > 0 && <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">অর্ডার</p>}
          {res.orders.map((o) => <button key={o.id} type="button" className={row} onClick={() => go(`/admin/orders?open=${o.id}`)}><ClipboardList size={16} className="shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1"><b>#{toBn(o.id.replace("AR-", ""))}</b> · {o.userName}<span className="block truncate text-xs text-muted-foreground">{o.addr.areaName} · {toBn(o.userPhone)}</span></span><span className="font-bold">{taka(o.finalTotal ?? o.totalEst)}</span></button>)}
          {res.products.length > 0 && <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">পণ্য</p>}
          {res.products.map((p) => <button key={p.id} type="button" className={row} onClick={() => go(`/admin/${can(staff?.role, "products") ? "products" : "prices"}?q=${encodeURIComponent(p.bn)}`)}><Package size={16} className="shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1"><ProductThumb id={p.id} className="mr-2 size-6" /><b>{p.bn}</b><span className="block text-xs text-muted-foreground">{p.unit}</span></span><span className="font-bold">{taka(p.price)}</span></button>)}
          {res.users.length > 0 && <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">গ্রাহক</p>}
          {res.users.map((u) => <button key={u.phone} type="button" className={row} onClick={() => go(`/admin/orders?q=${u.phone}`)}><User size={16} className="shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1"><b>{u.name}</b><span className="block text-xs text-muted-foreground">{toBn(u.phone)}</span></span><span className="text-xs text-muted-foreground">{db.orders.filter((o) => o.userPhone === u.phone).length}টি অর্ডার</span></button>)}
        </div>
      )}
    </div>
  );
}
