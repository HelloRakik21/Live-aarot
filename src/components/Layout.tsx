import "./storefront.css";
import { LoginDialog } from "@/components/LoginDialog";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, ArrowLeft, Bell, CheckCircle2, Clock, CookingPot, PackageCheck, Truck, TrendingUp, ChevronDown, Facebook, Globe, MapPin, Menu, Phone, ShoppingBasket, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { dismissNotif, markNotifsRead, runReminders, selectArea } from "@/lib/actions";
import { SwipeToDelete } from "@/components/swipe-to-delete";
import { useCart, useCategories } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import { cn, taka, toBn } from "@/lib/utils";

const NOTIF_STYLE: Record<string, { Icon: LucideIcon; title: string; tone: string }> = {
  order_placed: { Icon: CheckCircle2, title: "অর্ডার গৃহীত", tone: "bg-soft-green text-success" },
  out_for_delivery: { Icon: Truck, title: "ডেলিভারিতে বের হয়েছে", tone: "bg-soft-blue text-blue-ink" },
  delivered: { Icon: PackageCheck, title: "পৌঁছে গেছে", tone: "bg-soft-green text-success" },
  price_changed: { Icon: TrendingUp, title: "দাম বদলেছে", tone: "bg-soft-amber text-amber-ink" },
  cutoff_soon: { Icon: Clock, title: "অর্ডারের সময় শেষ হচ্ছে", tone: "bg-soft-amber text-amber-ink" },
  cutoff_passed: { Icon: Clock, title: "আজকের অর্ডার বন্ধ", tone: "bg-error-soft text-destructive" },
  cooking: { Icon: CookingPot, title: "কালকের সবজি ঠিক করুন", tone: "bg-soft-amber text-amber-ink" },
  arrived: { Icon: MapPin, title: "রাইডার দরজায়", tone: "bg-soft-green text-success" },
  delay: { Icon: AlertTriangle, title: "ডেলিভারিতে দেরি", tone: "bg-error-soft text-destructive" },
};

function Bell_() {
  const db = useDb();
  const mine = db.notifs.filter((n) => n.phone === db.device.phone && n.channel === "onsite" && !n.dismissed);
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
          {mine.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">কোনো নোটিফিকেশন নেই</p> : mine.slice(0, 30).map((n) => {
            const st = NOTIF_STYLE[n.event] ?? { Icon: Bell, title: "বার্তা", tone: "bg-accent text-foreground" };
            return (
              <SwipeToDelete key={n.id} label={st.title} onDelete={() => dismissNotif(n.id)} className="border-b" contentClassName={"flex gap-3 p-3 text-sm"}>
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", st.tone)}><st.Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between gap-2"><b>{st.title}</b><span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">{!n.read && <span aria-label="নতুন" className="size-2 rounded-full bg-primary" />}{fmtTime(n.at)}</span></p>
                  <p className="mt-0.5 text-muted-foreground">{n.text}</p>
                </div>
              </SwipeToDelete>
            );
          })}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

export default function Layout() {
  const db = useDb();
  const categories = useCategories();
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
  const lean = loc.pathname.startsWith("/checkout") || loc.pathname === "/cart" || loc.pathname.startsWith("/confirmation") || loc.pathname.startsWith("/orders/"); // checkout/cart: back button + logo only
  const bare = loc.pathname === "/login" || lean; // logo-only header, no sidebar/footer
  const hideBar = bare || loc.pathname.startsWith("/checkout") || loc.pathname.startsWith("/cart");
  return (
    <div className={cn("storefront flex min-h-screen flex-col pb-20 md:pb-0", lean && "bg-muted")} key={db.settings.numerals}>
      {!bare && <OrderingBanner topBar />}
      <header className="sticky top-0 z-20 border-b bg-header/95 backdrop-blur-xl">
        {lean ? (
          <div className="relative flex items-center justify-center px-4 py-2">
            {!loc.pathname.startsWith("/confirmation") && <button type="button" onClick={() => nav(-1)} aria-label="পেছনে যান" className="absolute left-3 grid size-10 place-items-center rounded-full hover:bg-accent sm:left-6"><ArrowLeft size={22} /></button>}
            <Link to="/" aria-label="live আড়ৎ"><img src={logo} alt="live আড়ৎ" className="h-14 w-auto" /></Link>
          </div>
        ) : bare ? (
          <div className="flex justify-center px-4 py-2"><Link to="/" aria-label="live আড়ৎ"><img src={logo} alt="live আড়ৎ" className="h-14 w-auto" /></Link></div>
        ) : (
        <div className="flex items-center gap-1.5 px-3 py-2 max-[380px]:gap-0 max-[380px]:px-2 sm:gap-4 sm:px-6">
          <Button variant="ghost" size="icon" className="-ml-2 shrink-0 lg:hidden" aria-label="মেনু" onClick={() => setMenuOpen(true)}><Menu size={22} /></Button>
          <Link to="/" aria-label="live আড়ৎ" className="shrink-0 lg:w-48"><img src={logo} alt="live আড়ৎ" className="h-14 w-auto max-[350px]:h-12" /></Link>
          <SearchBox />
          <button onClick={() => setAreaOpen(true)} className="hidden shrink-0 items-center gap-2 text-left sm:flex" aria-label="এলাকা বদলান">
            <MapPin size={20} className="text-foreground" />
            <span className="text-[15px] font-semibold">{area ? area.bn : "এলাকা বাছাই করুন"}</span>
            <ChevronDown size={14} className="text-muted-foreground" />
          </button>
          <div className="flex shrink-0 items-center gap-1.5 max-[350px]:gap-0">
            <button onClick={() => setAreaOpen(true)} aria-label={area ? `এলাকা বদলান, ${area.bn}` : "এলাকা বাছুন"} className="flex max-w-[6.5rem] items-center gap-1 rounded-full bg-secondary px-2.5 py-2 text-sm font-semibold text-primary max-[380px]:size-10 max-[380px]:justify-center sm:hidden"><MapPin size={14} className="shrink-0" /><span className="truncate max-[380px]:sr-only">{area ? area.bn : "এলাকা"}</span></button>
            <TrackOrder />
            <Bell_ />
            <button onClick={() => setCartOpen(true)} className="relative hidden h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover md:flex" aria-label="কার্ট">
              <ShoppingCart size={20} /><motion.span key={cart.count} initial={{ scale: 1.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>{toBn(cart.count)}</motion.span>
            </button>
          </div>
        </div>
        )}
      </header>
      <div className="flex flex-1">
        {!bare && <Sidebar />}
        <motion.div key={loc.pathname} className="min-w-0 flex-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}><Outlet /></motion.div>
      </div>
      {!bare && (
      <footer className="mt-16 border-t bg-card">
        <div className="mx-auto max-w-[1240px] px-4 pb-6 pt-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
            <div className="flex flex-col gap-4">
              <Link to="/" aria-label="live আড়ৎ"><img src={logo} alt="live আড়ৎ" className="h-14 w-auto" /></Link>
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
              {categories.map((c) => <Link key={c.id} to={`/products?cat=${c.id}`} className="text-muted-foreground hover:text-foreground">{c.bn}</Link>)}
            </nav>
            <nav aria-label="ডেলিভারি এলাকা" className="flex flex-col gap-2.5 text-[15px]">
              <h3 className="mb-1 text-lg font-bold">ডেলিভারি এলাকা</h3>
              {db.areas.filter((a) => a.active).map((a) => <button key={a.id} type="button" onClick={() => { selectArea(a.id); nav("/products"); }} className="w-fit text-left text-muted-foreground hover:text-foreground">{a.bn}</button>)}
            </nav>
            <nav aria-label="সহায়তা" className="flex flex-col gap-2.5 text-[15px]">
              <h3 className="mb-1 text-lg font-bold">সহায়তা</h3>
              <a href={`tel:${db.settings.supportPhone}`} className="text-muted-foreground hover:text-foreground">ফোনে কথা বলুন</a>
              <Link to="/help#faq" className="text-muted-foreground hover:text-foreground">অভিযোগ ও রিফান্ড</Link>
              {db.settings.pages?.filter((p) => p.active).map((p) => <Link key={p.id} to={`/p/${p.slug}`} className="text-muted-foreground hover:text-foreground">{p.titleBn}</Link>)}
              <Link to="/admin" className="text-muted-foreground hover:text-foreground">অ্যাডমিন</Link>
            </nav>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-sm text-muted-foreground">
            <p>© {toBn(new Date().getFullYear())} live আড়ৎ — টাটকা সবজি, সকালে দরজায়</p>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="font-semibold text-foreground">পেমেন্ট:</span>
              <img src={payBkash} alt="বিকাশ" className="h-8 w-auto rounded-md bg-white px-2 py-1" />
              <img src={payNagad} alt="নগদ" className="h-8 w-auto rounded-md bg-white px-2 py-1" />
            </p>
          </div>
        </div>
      </footer>
      )}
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
      <LoginDialog />
      <Toaster position="top-center" />
    </div>
  );
}
