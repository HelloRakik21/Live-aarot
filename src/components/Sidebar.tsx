import { Fragment } from "react";
import { Avatar } from "@/components/Avatar";
import { ThemeToggle } from "./ThemeToggle";
import { LoginLink } from "@/components/LoginLink";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ClipboardList, HelpCircle, Home, LogIn, LogOut, Settings, ShoppingBasket, Store, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/actions";
import { useCustomer } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { catIcon } from "@/lib/categoryIcons";
import { CATEGORIES } from "@/lib/types";
import { cn, toBn } from "@/lib/utils";

const item = (on: boolean) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold", on ? "bg-foreground text-background" : "hover:bg-accent");

/** Nav links + categories. Used inside the desktop sidebar and the mobile menu drawer. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const db = useDb();
  const user = useCustomer();
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const cat = sp.get("cat") ?? "";
  const onProducts = loc.pathname === "/products";
  return (
    <>
      {user ? (
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-secondary p-3">
          <Avatar user={user} className="size-10 bg-card text-lg" />
          <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-bold">{user.name}</span><span className="block text-xs text-muted-foreground">{toBn(user.phone)}</span></span>
        </div>
      ) : (
        <Button className="mb-2 w-full rounded-full" asChild onClick={onNavigate}><LoginLink><LogIn size={18} />লগইন করুন</LoginLink></Button>
      )}
      <NavLink to="/" end onClick={onNavigate} className={({ isActive }) => item(isActive)}><Home size={18} />হোম</NavLink>
      <NavLink to="/products" onClick={onNavigate} className={() => item(onProducts && !cat)}><Store size={18} />সব সবজি</NavLink>
      {user && <NavLink to="/orders" onClick={onNavigate} className={({ isActive }) => item(isActive)}><ClipboardList size={18} />আমার অর্ডার</NavLink>}
      <NavLink to="/help" onClick={onNavigate} className={({ isActive }) => item(isActive)}><HelpCircle size={18} />সাহায্য</NavLink>
      <div className="my-3 border-t" />
      <p className="px-3 pb-1 text-lg font-bold">ক্যাটাগরি</p>
      {(() => {
        const basketLink = db.settings.features.baskets && db.baskets.some((b) => b.active) && <Link to="/products?cat=baskets" onClick={onNavigate} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[14px]", onProducts && cat === "baskets" ? "bg-foreground font-semibold text-background" : "hover:bg-accent")}><ShoppingBasket size={18} />প্রি-মেড বাস্কেট</Link>;
        return CATEGORIES.map((c) => {
          const Icon = catIcon(c.id);
          return (
            <Fragment key={c.id}>
              <Link to={`/products?cat=${c.id}`} onClick={onNavigate} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[14px]", onProducts && cat === c.id ? "bg-foreground font-semibold text-background" : "hover:bg-accent")}><Icon size={18} />{c.bn}</Link>
              {c.id === "essential" && basketLink}
            </Fragment>
          );
        });
      })()}
      <div className="my-3 border-t" />
      <ThemeToggle label className="sm:hidden" />
      {user && (
        <>
          <div className="my-3 border-t" />
          <Link to="/account" onClick={onNavigate} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold hover:bg-accent"><Settings size={18} />ঠিকানা ও সেটিংস</Link>
          <button type="button" onClick={() => { onNavigate?.(); logout(); nav("/"); }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] font-semibold text-destructive hover:bg-accent"><LogOut size={18} />লগআউট</button>
        </>
      )}
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-[73px] hidden h-[calc(100vh-73px)] w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r px-3 py-5 lg:flex">
      <SidebarNav />
    </aside>
  );
}
