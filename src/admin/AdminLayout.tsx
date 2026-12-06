import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { BarChart3, Boxes, ClipboardList, Home, LayoutDashboard, LogOut, MapPin, Menu, MessageSquareWarning, Package, Settings, ShoppingBag, Tag, Truck, Users, UserCog, Warehouse } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { staffLogout } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { can, type Perm } from "@/lib/perms";
import { useDb } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";

export const NAV: { to: string; label: string; icon: typeof Home; perm: Perm; group: string; end?: boolean }[] = [
  { to: "/admin", label: "আজকের দিন", icon: LayoutDashboard, perm: "dashboard", group: "আজকের কাজ", end: true },
  { to: "/admin/orders", label: "অর্ডার", icon: ClipboardList, perm: "orders", group: "আজকের কাজ" },
  { to: "/admin/packing", label: "প্যাকিং ও ডেলিভারি", icon: Truck, perm: "packing", group: "আজকের কাজ" },
  { to: "/admin/procurement", label: "ক্রয় তালিকা", icon: ShoppingBag, perm: "procurement", group: "আজকের কাজ" },
  { to: "/admin/prices", label: "দাম", icon: Tag, perm: "prices", group: "ক্যাটালগ" },
  { to: "/admin/products", label: "পণ্য ও বাস্কেট", icon: Package, perm: "products", group: "ক্যাটালগ" },
  { to: "/admin/stock", label: "স্টক", icon: Warehouse, perm: "stock", group: "ক্যাটালগ" },
  { to: "/admin/complaints", label: "অভিযোগ ও রিফান্ড", icon: MessageSquareWarning, perm: "complaints", group: "গ্রাহক" },
  { to: "/admin/leads", label: "লিড/ওয়েটলিস্ট", icon: Users, perm: "leads", group: "গ্রাহক" },
  { to: "/admin/areas", label: "এলাকা", icon: MapPin, perm: "areas", group: "গ্রাহক" },
  { to: "/admin/reports", label: "রিপোর্ট", icon: BarChart3, perm: "reports", group: "সিস্টেম" },
  { to: "/admin/settings", label: "সেটিংস", icon: Settings, perm: "settings", group: "সিস্টেম" },
  { to: "/admin/staff", label: "রোল ও অডিট", icon: UserCog, perm: "staff", group: "সিস্টেম" },
  { to: "/rider", label: "রাইডার প্যানেল", icon: Boxes, perm: "rider", group: "সিস্টেম" },
];

export default function AdminLayout() {
  const staff = useStaff();
  const db = useDb();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (!staff) return <Navigate to="/admin/login" replace />;
  const items = NAV.filter((n) => can(staff.role, n.perm) && (n.perm !== "stock" || db.settings.orderMode === "stock"));
  const groups = [...new Set(items.map((n) => n.group))];
  const links = (
    <nav className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-white/50">{g}</p>
          {items.filter((n) => n.group === g).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors", isActive ? "bg-white/15 font-semibold text-white" : "text-white/75 hover:bg-white/10 hover:text-white")}>
              <n.icon size={17} />{n.label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
  const brand = <Link to="/admin" className="flex items-center gap-2.5 px-2"><span className="grid h-10 w-12 place-items-center rounded-lg bg-white p-1"><img src={logo} alt="live আড়ৎ" className="max-h-full max-w-full object-contain" /></span><span className="leading-tight"><span className="block text-[15px] font-bold text-white">অ্যাডমিন</span><span className="block text-[11px] text-white/60">live আড়ৎ</span></span></Link>;
  const who = <div className="hidden items-center gap-2 text-sm sm:flex"><span className="grid h-8 w-8 place-items-center rounded-full bg-secondary font-bold text-foreground">{staff.name.slice(0, 1)}</span><span className="leading-tight"><span className="block font-semibold">{staff.name}</span><span className="block text-[11px] text-muted-foreground">{ROLE_LABEL[staff.role!]}</span></span></div>;
  return (
    <div className="min-h-screen bg-muted">
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="left" className="w-72 border-0 bg-fresh p-0 text-white [&>button]:text-white"><SheetHeader className="p-4 pb-2"><SheetTitle className="sr-only">অ্যাডমিন মেনু</SheetTitle>{brand}</SheetHeader><div className="overflow-y-auto px-3 pb-6">{links}</div></SheetContent></Sheet>
      <div className="flex">
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 bg-fresh p-4 lg:flex">
          {brand}
          <div className="-mr-2 flex-1 overflow-y-auto pr-2">{links}</div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b bg-card px-4 py-2.5 lg:px-8">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="মেনু"><Menu /></Button>
            <span className="text-lg font-bold lg:hidden">অ্যাডমিন</span>
            <div className="ml-auto flex items-center gap-3">
              {who}
              <Button variant="outline" size="sm" asChild><Link to="/"><Home size={14} />সাইট দেখুন</Link></Button>
              <Button variant="outline" size="sm" onClick={() => { staffLogout(); nav("/admin/login"); }}><LogOut size={14} />লগআউট</Button>
            </div>
          </header>
          <main className="min-w-0 flex-1 p-4 lg:p-8"><div className="mx-auto max-w-[1400px]"><Outlet /></div></main>
        </div>
      </div>
      <Toaster position="top-center" />
    </div>
  );
}

export function Guard({ perm, children }: { perm: Perm; children: React.ReactNode }) {
  const staff = useStaff();
  if (!can(staff?.role, perm)) return <div className="rounded-xl border bg-card p-10 text-center text-muted-foreground">এই পেজ দেখার অনুমতি আপনার রোলে নেই।</div>;
  return <>{children}</>;
}
export function PageTitle({ children, actions, sub }: { children: React.ReactNode; actions?: React.ReactNode; sub?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end gap-3"><div><h1 className="text-2xl font-bold lg:text-[28px]">{children}</h1>{sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}</div><div className="ml-auto flex flex-wrap gap-2 no-print">{actions}</div></div>;
}
