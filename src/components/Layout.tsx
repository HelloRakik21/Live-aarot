import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, Facebook, Globe, MapPin, Menu, Phone, ShoppingBasket, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { AreaPicker } from "./AreaPicker";
import { CartPanel } from "./CartPanel";
import logo from "@/assets/logo.png";
import payBkash from "@/assets/pay-bkash.png";
import payNagad from "@/assets/pay-nagad.png";
import { OrderingBanner } from "./OrderingBanner";
import { SearchBox } from "./SearchBox";
import { TrackOrder } from "./TrackOrder";
import { Sidebar, SidebarNav } from "./Sidebar";
import { logout, markNotifsRead, runReminders, selectArea } from "@/lib/actions";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const area = db.areas.find((a) => a.id === db.device.areaId);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { runReminders(); const t = setInterval(runReminders, 30000); return () => clearInterval(t); }, [db.device.phone]);
  const link = ({ isActive }: { isActive: boolean }) => cn("rounded-lg px-3 py-2 text-[15px]", isActive ? "bg-secondary font-bold text-primary" : "text-foreground");
  const hideBar = loc.pathname.startsWith("/checkout") || loc.pathname.startsWith("/cart");
  return (
    <div className="flex min-h-screen flex-col pb-20 md:pb-0" key={db.settings.numerals}>
      <OrderingBanner topBar />
      <header className="sticky top-0 z-20 border-b bg-card">
        <div className="flex items-center gap-2 px-4 py-2 sm:gap-4 sm:px-6">
          <Button variant="ghost" size="icon" className="-ml-2 shrink-0 lg:hidden" aria-label="মেনু" onClick={() => setMenuOpen(true)}><Menu size={22} /></Button>
          <Link to="/" aria-label="live আড়ত" className="shrink-0 lg:w-48"><img src={logo} alt="live আড়ত" className="h-14 w-auto" /></Link>
          <SearchBox />
          <button onClick={() => setAreaOpen(true)} className="hidden shrink-0 items-center gap-2 text-left sm:flex" aria-label="এলাকা বদলান">
            <MapPin size={18} className="text-primary" />
            <span className="leading-tight"><span className="block text-[11px] text-muted-foreground">ডেলিভারি এলাকা</span><span className="block text-sm font-bold">{area ? area.bn : "বাছাই করুন"}</span></span>
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0">
            <button onClick={() => setAreaOpen(true)} className="flex items-center gap-1 rounded-full bg-secondary px-3 py-2 text-sm font-semibold text-primary sm:hidden"><MapPin size={14} />{area ? area.bn : "এলাকা"}</button>
            <TrackOrder />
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
      </header>
      <div className="flex flex-1">
        {(loc.pathname === "/" || loc.pathname === "/products") && <Sidebar />}
        <motion.div key={loc.pathname} className="min-w-0 flex-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}><Outlet /></motion.div>
      </div>
      <footer className="mt-16 border-t bg-card">
        <div className="mx-auto max-w-[1240px] px-4 pb-6 pt-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
            <div className="flex flex-col gap-4">
              <Link to="/" aria-label="live আড়ত"><img src={logo} alt="live আড়ত" className="h-14 w-auto" /></Link>
              <p className="max-w-xs text-[15px] leading-relaxed text-muted-foreground">আগের দিন অর্ডার করুন। আমরা সকালে বাজার থেকে কিনে আপনার দরজায় পৌঁছে দিই।</p>
              <div className="flex flex-col gap-2.5 text-[15px]">
                <p className="flex items-center gap-2.5"><MapPin size={18} className="text-muted-foreground" />ধানমন্ডি, ঢাকা, বাংলাদেশ</p>
                <a href={`tel:${db.settings.supportPhone}`} className="flex items-center gap-2.5 font-semibold text-primary"><Phone size={18} />{toBn(db.settings.supportPhone)}</a>
                <a href="https://aarot.live" className="flex items-center gap-2.5 text-muted-foreground hover:text-foreground"><Globe size={18} />aarot.live</a>
              </div>
              <a href="https://www.facebook.com/live.aarot" target="_blank" rel="noopener noreferrer" aria-label="ফেসবুক পেজ" className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-primary hover:bg-accent"><Facebook size={18} /></a>
            </div>
            <nav aria-label="তথ্য" className="flex flex-col gap-2.5 text-[15px]">
              <h3 className="mb-1 text-lg font-bold">তথ্য</h3>
              <Link to="/help" className="text-muted-foreground hover:text-foreground">কীভাবে কাজ করে</Link>
              <Link to="/help#faq" className="text-muted-foreground hover:text-foreground">প্রশ্নোত্তর</Link>
              <Link to="/orders" className="text-muted-foreground hover:text-foreground">আমার অর্ডার</Link>
              <Link to="/account" className="text-muted-foreground hover:text-foreground">ঠিকানা ও সেটিংস</Link>
            </nav>
            <nav aria-label="ক্যাটাগরি" className="flex flex-col gap-2.5 text-[15px]">
              <h3 className="mb-1 text-lg font-bold">সবজি দেখুন</h3>
              <Link to="/products" className="text-muted-foreground hover:text-foreground">সব সবজি</Link>
              {CATEGORIES.map((c) => <Link key={c.id} to={`/products?cat=${c.id}`} className="text-muted-foreground hover:text-foreground">{c.bn}</Link>)}
            </nav>
            <nav aria-label="ডেলিভারি এলাকা" className="flex flex-col gap-2.5 text-[15px]">
              <h3 className="mb-1 text-lg font-bold">ডেলিভারি এলাকা</h3>
              {db.areas.filter((a) => a.active).map((a) => <button key={a.id} type="button" onClick={() => { selectArea(a.id); nav("/products"); }} className="w-fit text-left text-muted-foreground hover:text-foreground">{a.bn}</button>)}
            </nav>
            <nav aria-label="সহায়তা" className="flex flex-col gap-2.5 text-[15px]">
              <h3 className="mb-1 text-lg font-bold">সহায়তা</h3>
              <a href={`tel:${db.settings.supportPhone}`} className="text-muted-foreground hover:text-foreground">ফোনে কথা বলুন</a>
              <Link to="/help#faq" className="text-muted-foreground hover:text-foreground">অভিযোগ ও রিফান্ড</Link>
              <Link to="/admin" className="text-muted-foreground opacity-70 hover:text-foreground">অ্যাডমিন</Link>
            </nav>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-sm text-muted-foreground">
            <p>© {toBn(new Date().getFullYear())} live আড়ত — টাটকা সবজি, সকালে দরজায়</p>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="font-semibold text-foreground">পেমেন্ট:</span>
              <img src={payBkash} alt="বিকাশ" className="h-6 w-auto" />
              <img src={payNagad} alt="নগদ" className="h-6 w-auto" />
            </p>
          </div>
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
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 overflow-y-auto">
          <SheetHeader><SheetTitle>মেনু</SheetTitle><SheetDescription className="sr-only">পেজ ও ক্যাটাগরির তালিকা</SheetDescription></SheetHeader>
          <div className="flex flex-col gap-1 px-3 pb-6"><SidebarNav onNavigate={() => setMenuOpen(false)} /></div>
        </SheetContent>
      </Sheet>
      <AreaPicker open={areaOpen} onOpenChange={setAreaOpen} />
      <Toaster position="top-center" />
    </div>
  );
}
