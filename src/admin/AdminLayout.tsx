import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { BarChart3, Boxes, ClipboardList, Home, LayoutDashboard, LogOut, MapPin, Menu, MessageSquareWarning, Package, Settings, ShoppingBag, Tag, Truck, Users, UserCog, Warehouse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { staffLogout } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { can, type Perm } from "@/lib/perms";
import { useDb } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";

export const NAV: { to: string; label: string; icon: typeof Home; perm: Perm; end?: boolean }[] = [
  { to: "/admin", label: "আজকের দিন", icon: LayoutDashboard, perm: "dashboard", end: true },
  { to: "/admin/prices", label: "দাম", icon: Tag, perm: "prices" },
  { to: "/admin/products", label: "পণ্য ও বাস্কেট", icon: Package, perm: "products" },
  { to: "/admin/procurement", label: "ক্রয় তালিকা", icon: ShoppingBag, perm: "procurement" },
  { to: "/admin/packing", label: "প্যাকিং ও ডেলিভারি", icon: Truck, perm: "packing" },
  { to: "/admin/orders", label: "অর্ডার", icon: ClipboardList, perm: "orders" },
  { to: "/admin/complaints", label: "অভিযোগ ও রিফান্ড", icon: MessageSquareWarning, perm: "complaints" },
  { to: "/admin/stock", label: "স্টক", icon: Warehouse, perm: "stock" },
  { to: "/admin/areas", label: "এলাকা", icon: MapPin, perm: "areas" },
  { to: "/admin/leads", label: "লিড/ওয়েটলিস্ট", icon: Users, perm: "leads" },
  { to: "/admin/reports", label: "রিপোর্ট", icon: BarChart3, perm: "reports" },
  { to: "/admin/settings", label: "সেটিংস", icon: Settings, perm: "settings" },
  { to: "/admin/staff", label: "রোল ও অডিট", icon: UserCog, perm: "staff" },
  { to: "/rider", label: "রাইডার প্যানেল", icon: Boxes, perm: "rider" },
];

export default function AdminLayout() {
  const staff = useStaff();
  const db = useDb();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (!staff) return <Navigate to="/admin/login" replace />;
  const items = NAV.filter((n) => can(staff.role, n.perm) && (n.perm !== "stock" || db.settings.orderMode === "stock"));
  const links = (
    <nav className="flex flex-col gap-1">
      {items.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px]", isActive ? "bg-primary font-bold text-primary-foreground" : "hover:bg-accent")}>
          <n.icon size={18} />{n.label}
        </NavLink>
      ))}
    </nav>
  );
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b bg-card px-4 py-3 lg:hidden">
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="মেনু"><Menu /></Button>
        <span className="text-xl font-bold text-primary">আড়ত অ্যাডমিন</span>
        <span className="ml-auto text-sm text-muted-foreground">{staff.name}</span>
      </header>
      <Sheet open={open} onOpenChange={setOpen}><SheetContent side="left" className="w-72"><SheetHeader><SheetTitle>আড়ত অ্যাডমিন</SheetTitle></SheetHeader><div className="px-3">{links}</div></SheetContent></Sheet>
      <div className="flex">
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 border-r bg-card p-4 lg:flex">
          <Link to="/admin" className="px-3 text-2xl font-bold text-primary">আড়ত অ্যাডমিন</Link>
          <div className="flex-1 overflow-y-auto">{links}</div>
          <div className="rounded-lg bg-secondary p-3 text-sm"><p className="font-bold">{staff.name}</p><p className="text-muted-foreground">{ROLE_LABEL[staff.role!]}</p></div>
          <div className="flex gap-2"><Button variant="outline" size="sm" asChild className="flex-1"><Link to="/"><Home size={14} />সাইট</Link></Button><Button variant="outline" size="sm" className="flex-1" onClick={() => { staffLogout(); nav("/admin/login"); }}><LogOut size={14} />লগআউট</Button></div>
        </aside>
        <main className="min-w-0 flex-1 p-4 lg:p-8"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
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
export function PageTitle({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold text-primary lg:text-3xl">{children}</h1><div className="ml-auto flex flex-wrap gap-2 no-print">{actions}</div></div>;
}
