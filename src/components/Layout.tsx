import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, MapPin, Phone, Search, ShoppingBasket, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { AreaPicker } from "./AreaPicker";
import { CartPanel } from "./CartPanel";
import { OrderingBanner } from "./OrderingBanner";
import { logout, markNotifsRead, runReminders } from "@/lib/actions";
import { useCart, useCustomer } from "@/lib/hooks";
import { CATEGORIES } from "@/lib/types";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import { cn, taka, toBn } from "@/lib/utils";

function Bell_() {
  const db = useDb();
  const mine = db.notifs.filter((n) => n.phone === db.device.phone && n.channel === "onsite");
  const unread = mine.filter((n) => !n.read).length;
  if (!db.device.phone || !db.settings.channels.onsite) return null;
  return (
    <Popover onOpenChange={(o) => !o && markNotifsRead()}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="নোটিফিকেশন">
          <Bell size={20} />
          {unread > 0 && <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-bold text-white">{toBn(unread)}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <p className="border-b p-3 font-bold">নোটিফিকেশন</p>
        <ScrollArea className="h-72">
          {mine.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">কোনো নোটিফিকেশন নেই</p> : mine.slice(0, 30).map((n) => (
            <div key={n.id} className={cn("border-b p-3 text-sm", !n.read && "bg-secondary")}><p>{n.text}</p><p className="mt-1 text-xs text-muted-foreground">{fmtTime(n.at)}</p></div>
          ))}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

export default function Layout() {
  const db = useDb();
  const user = useCustomer();
  const cart = useCart();
  const nav = useNavigate();
  const loc = useLocation();
  const [cartOpen, setCartOpen] = useState(false);
  const [areaOpen, setAreaOpen] = useState(false);
  const [q, setQ] = useState("");
  const area = db.areas.find((a) => a.id === db.device.areaId);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { runReminders(); const t = setInterval(runReminders, 30000); return () => clearInterval(t); }, [db.device.phone]);
  const link = ({ isActive }: { isActive: boolean }) => cn("rounded-lg px-3 py-2 text-[15px]", isActive ? "bg-secondary font-bold text-primary" : "text-foreground");
  const hideBar = loc.pathname.startsWith("/checkout") || loc.pathname.startsWith("/cart");
  return (
    <div className="flex min-h-screen flex-col pb-20 md:pb-0" key={db.settings.numerals}>
      <OrderingBanner topBar />
      <header className="sticky top-0 z-20 border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="text-3xl font-bold text-primary">আড়ত</Link>
          <button onClick={() => setAreaOpen(true)} className="hidden items-center gap-2 text-left sm:flex" aria-label="এলাকা বদলান">
            <MapPin size={18} className="text-primary" />
            <span className="leading-tight"><span className="block text-[11px] text-muted-foreground">ডেলিভারি এলাকা</span><span className="block text-sm font-bold">{area ? area.bn : "বাছাই করুন"}</span></span>
          </button>
          <form className="relative mx-2 hidden flex-1 md:block" onSubmit={(e) => { e.preventDefault(); nav(`/products${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}>
            <Search className="absolute left-3.5 top-3 text-muted-foreground" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="সবজি খুঁজুন — বেগুন, বাইগন, কদু…" className="h-11 w-full rounded-full bg-muted pl-10 pr-4 text-[15px] outline-none focus:ring-2 focus:ring-ring" />
          </form>
          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            <button onClick={() => setAreaOpen(true)} className="flex items-center gap-1 rounded-full bg-secondary px-3 py-2 text-sm font-semibold text-primary sm:hidden"><MapPin size={14} />{area ? area.bn : "এলাকা"}</button>
            <Bell_ />
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="rounded-full bg-secondary" aria-label="অ্যাকাউন্ট"><UserIcon size={20} /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>{user.name}<br /><span className="text-xs font-normal text-muted-foreground">{toBn(user.phone)}</span></DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => nav("/orders")}>আমার অর্ডার</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => nav("/account")}>ঠিকানা ও সেটিংস</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { logout(); nav("/"); }}>লগআউট</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : <Button variant="outline" size="sm" className="rounded-full" asChild><Link to="/login">লগইন</Link></Button>}
            <button onClick={() => setCartOpen(true)} className="relative hidden h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover md:flex" aria-label="কার্ট">
              <ShoppingBasket size={20} /><motion.span key={cart.count} initial={{ scale: 1.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>{cart.count > 0 ? <>{toBn(cart.count)} · ~{taka(cart.subtotal)}</> : "কার্ট"}</motion.span>
            </button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-6xl items-center gap-1 px-4 pb-2 sm:px-6 md:flex">
          <NavLink to="/products" end className={link}>সব সবজি</NavLink>
          {CATEGORIES.map((c) => <Link key={c.id} to={`/products?cat=${c.id}`} className="rounded-lg px-3 py-2 text-[15px] hover:bg-secondary">{c.bn}</Link>)}
          <span className="ml-auto flex items-center gap-1">
            {user && <NavLink to="/orders" className={link}>আমার অর্ডার</NavLink>}
            <NavLink to="/help" className={link}>সাহায্য</NavLink>
          </span>
        </nav>
      </header>
      <motion.div key={loc.pathname} className="flex-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}><Outlet /></motion.div>
      <footer className="mt-16 border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <p>© আড়ত — টাটকা সবজি, সকালে দরজায়</p>
          <div className="flex gap-4"><Link to="/help">কীভাবে কাজ করে</Link><Link to="/help#faq">প্রশ্নোত্তর</Link><Link to="/admin" className="opacity-60">অ্যাডমিন</Link></div>
          <a href={`tel:${db.settings.supportPhone}`} className="flex items-center gap-1.5 font-semibold text-primary"><Phone size={15} />{toBn(db.settings.supportPhone)}</a>
        </div>
      </footer>
      <AnimatePresence>
        {!hideBar && cart.count > 0 && (
          <motion.button key="bar" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 30 }} onClick={() => setCartOpen(true)} className="fixed inset-x-3 bottom-3 z-20 flex items-center justify-between rounded-xl bg-primary px-5 py-3.5 text-primary-foreground shadow-lg md:hidden">
            <span className="flex items-center gap-2 font-semibold"><ShoppingBasket size={20} />কার্ট ({toBn(cart.count)})</span><span className="font-bold">~{taka(cart.subtotal)} →</span>
          </motion.button>
        )}
      </AnimatePresence>
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader><SheetTitle>আপনার কার্ট</SheetTitle><SheetDescription>লগইন ছাড়াই কার্টে যোগ করা যায়।</SheetDescription></SheetHeader>
          <div className="px-4 pb-6"><CartPanel onNavigate={() => setCartOpen(false)} /></div>
        </SheetContent>
      </Sheet>
      <AreaPicker open={areaOpen} onOpenChange={setAreaOpen} />
      <Toaster position="top-center" />
    </div>
  );
}
