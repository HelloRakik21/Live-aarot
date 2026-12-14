import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, Boxes, ClipboardList, Home, LayoutDashboard, LogOut, MapPin, Menu, FileText, Images, Layers, Megaphone, MessageSquareWarning, Package, Settings, ShoppingBag, Tag, Ticket, Truck, Users, UserCog, Warehouse } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { NavListCard, type NavListItem } from "@/components/nav-list-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AdminSearch } from "./AdminSearch";
import { Toaster } from "@/components/ui/sonner";
import { staffLogout } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { can, type Perm } from "@/lib/perms";
import { useDb } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import "./admin.css";

export const NAV: { to: string; label: string; icon: typeof Home; perm: Perm; group: string; end?: boolean }[] = [
  { to: "/admin", label: "আজকের দিন", icon: LayoutDashboard, perm: "dashboard", group: "আজকের কাজ", end: true },
  { to: "/admin/orders", label: "অর্ডার", icon: ClipboardList, perm: "orders", group: "আজকের কাজ" },
  { to: "/admin/packing", label: "প্যাকিং ও ডেলিভারি", icon: Truck, perm: "packing", group: "আজকের কাজ" },
  { to: "/admin/procurement", label: "ক্রয় তালিকা", icon: ShoppingBag, perm: "procurement", group: "আজকের কাজ" },
  { to: "/admin/prices", label: "দাম", icon: Tag, perm: "prices", group: "ক্যাটালগ" },
  { to: "/admin/products", label: "পণ্য ও বাস্কেট", icon: Package, perm: "products", group: "ক্যাটালগ" },
  { to: "/admin/categories", label: "ক্যাটাগরি", icon: Layers, perm: "products", group: "ক্যাটালগ" },
  { to: "/admin/coupons", label: "কুপন", icon: Ticket, perm: "settings", group: "ক্যাটালগ" },
  { to: "/admin/stock", label: "স্টক", icon: Warehouse, perm: "stock", group: "ক্যাটালগ" },
  { to: "/admin/complaints", label: "অভিযোগ ও রিফান্ড", icon: MessageSquareWarning, perm: "complaints", group: "গ্রাহক" },
  { to: "/admin/leads", label: "লিড/ওয়েটলিস্ট", icon: Users, perm: "leads", group: "গ্রাহক" },
  { to: "/admin/areas", label: "এলাকা", icon: MapPin, perm: "areas", group: "গ্রাহক" },
  { to: "/admin/social", label: "সোশ্যাল পোস্ট", icon: Megaphone, perm: "social", group: "গ্রাহক" },
  { to: "/admin/media", label: "মিডিয়া গ্যালারি", icon: Images, perm: "products", group: "ক্যাটালগ" },
  { to: "/admin/pages", label: "কনটেন্ট পেজ", icon: FileText, perm: "settings", group: "সিস্টেম" },
  { to: "/admin/reports", label: "রিপোর্ট", icon: BarChart3, perm: "reports", group: "সিস্টেম" },
  { to: "/admin/settings", label: "সেটিংস", icon: Settings, perm: "settings", group: "সিস্টেম" },
  { to: "/admin/staff", label: "রোল ও অডিট", icon: UserCog, perm: "staff", group: "সিস্টেম" },
  { to: "/rider", label: "রাইডার প্যানেল", icon: Boxes, perm: "rider", group: "সিস্টেম" },
];

export default function AdminLayout() {
  const staff = useStaff();
  const db = useDb();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [shut, setShut] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("aarot.navShut") ?? "[]"); } catch { return []; } });
  const flip = (g: string) => setShut((s) => { const n = s.includes(g) ? s.filter((x) => x !== g) : [...s, g]; localStorage.setItem("aarot.navShut", JSON.stringify(n)); return n; });
  useEffect(() => {
    window.scrollTo(0, 0);
    setOpen(false);
  }, [loc.pathname]);
  if (!staff) return <Navigate to="/admin/login" replace />;
  const items = NAV.filter((n) => can(staff.role, n.perm) && (n.perm !== "stock" || db.settings.orderMode === "stock"));
  const counts: Record<string, number> = {
    "/admin/orders": db.orders.filter((o) => o.status === "placed").length,
    "/admin/complaints": db.complaints.filter((c) => ["open", "refund_requested"].includes(c.status)).length,
  };
  const groups = [...new Set(items.map((n) => n.group))];
  const quick = items.slice(0, 4);
  const short: Record<string, string> = { dashboard: "আজ", packing: "প্যাকিং", procurement: "ক্রয়", complaints: "অভিযোগ", leads: "লিড", rider: "রাইডার" };
  const links = (
    <div className="admin-nav flex flex-col gap-2">
      {groups.map((g) => (
        <NavListCard key={g} chevron={false} title={g} collapsed={shut.includes(g)} onToggle={() => flip(g)} items={items.filter((n) => n.group === g).map((n): NavListItem => ({ key: n.to, label: n.label, Icon: n.icon, to: n.to, count: counts[n.to], onClick: () => setOpen(false), active: n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to) }))} />
      ))}
    </div>
  );
  const brand = (
    <Link to={items[0].to} onClick={() => setOpen(false)} className="flex min-h-16 items-center gap-3 px-4">
      <img src={logo} alt="live আড়ৎ" className="h-11 w-14 rounded-lg bg-white object-contain p-0.5" />
      <span className="border-l pl-3 text-base font-bold">অ্যাডমিন</span>
    </Link>
  );
  const who = (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-bold text-accent-foreground">{staff.name.slice(0, 1)}</span>
      <span className="min-w-0 leading-tight"><span className="block max-w-40 truncate font-bold">{staff.name}</span><span className="text-xs text-muted-foreground">{ROLE_LABEL[staff.role!]}</span></span>
    </div>
  );
  const logout = () => { staffLogout(); nav("/admin/login"); };
  return (
    <div className="admin-shell min-h-dvh bg-muted">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-80 max-w-[90vw] gap-0 border-0 bg-card p-0">
          <SheetHeader className="border-b p-0"><SheetTitle className="sr-only">অ্যাডমিন মেনু</SheetTitle>{brand}</SheetHeader>
          <div className="flex-1 overflow-y-auto overscroll-contain p-2">{links}</div>
          <div className="flex items-center justify-between gap-2 border-t p-3">{who}<Button variant="ghost" onClick={logout}><LogOut size={16} />লগআউট</Button></div>
        </SheetContent>
      </Sheet>
      <div className="flex">
        <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-card lg:flex">
          <div className="border-b">{brand}</div>
          <div className="flex-1 overflow-y-auto p-2">{links}</div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-20 flex min-h-15 items-center gap-2 border-b bg-card px-3 py-2 sm:gap-4 sm:px-6 lg:min-h-[65px] lg:px-8">
            <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" onClick={() => setOpen(true)} aria-label="মেনু"><Menu /></Button>
            {items.some(n => ["orders", "products", "prices"].includes(n.perm))
              ? <AdminSearch className="min-w-0 max-w-md flex-1" />
              : <span className="font-bold">লাইভ আড়ৎ</span>}
            <div className="ml-auto flex items-center gap-3">
              <Button variant="outline" size="sm" className="max-sm:size-11" asChild aria-label="সাইট দেখুন"><Link to="/"><Home size={16} /><span className="hidden sm:inline">সাইট দেখুন</span></Link></Button>
              <div className="hidden items-center gap-2 border-l pl-4 sm:flex">
                {who}
                <Button variant="ghost" size="icon" aria-label="লগআউট" title="লগআউট" onClick={logout}><LogOut size={17} /></Button>
              </div>
            </div>
          </header>
          <main className="min-w-0 flex-1 p-3 sm:p-6 lg:p-8"><div className="admin-content mx-auto max-w-[1400px]"><Outlet /></div></main>
        </div>
      </div>
      {items.length > 1 && (
        <nav className="admin-quick no-print fixed inset-x-0 bottom-0 z-20 flex border-t bg-card lg:hidden" aria-label="দ্রুত নেভিগেশন">
          {quick.map(({ to, label, icon: Icon, perm }) => (
            <Link key={to} to={to} aria-current={loc.pathname === to ? "page" : undefined}>
              <Icon size={19} />{short[perm] ?? label}
            </Link>
          ))}
          <button type="button" onClick={() => setOpen(true)} className={cn(!quick.some(n => n.to === loc.pathname) && "text-primary")}><Menu size={19} />মেনু</button>
        </nav>
      )}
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
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6"><div className="min-w-0"><h1 className="text-2xl font-bold lg:text-[28px]">{children}</h1>{sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}</div>{actions && <div className="admin-actions no-print flex max-w-full flex-wrap items-center gap-2">{actions}</div>}</div>;
}
