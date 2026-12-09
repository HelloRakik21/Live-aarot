import { Avatar } from "@/components/Avatar";
import { ThemeToggle } from "./ThemeToggle";
import { LoginLink } from "@/components/LoginLink";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { NavListCard, type NavListItem } from "@/components/nav-list-card";
import { ClipboardList, HelpCircle, Home, LogIn, LogOut, Settings, ShoppingBasket, Store, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/actions";
import { useCategories, useCustomer } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { catIcon } from "@/lib/categoryIcons";
import { toBn } from "@/lib/utils";

/** Nav links + categories. Used inside the desktop sidebar and the mobile menu drawer. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const db = useDb();
  const categories = useCategories();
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
      <div className="flex flex-col gap-3">
        <NavListCard title="মেনু" items={[
          { key: "home", label: "হোম", Icon: Home, to: "/", onClick: onNavigate, active: loc.pathname === "/" },
          { key: "all", label: "সব সবজি", Icon: Store, to: "/products", onClick: onNavigate, active: onProducts && !cat },
          ...(user ? [{ key: "orders", label: "আমার অর্ডার", Icon: ClipboardList, to: "/orders", onClick: onNavigate, active: loc.pathname.startsWith("/orders") }] : []),
          { key: "help", label: "সাহায্য", Icon: HelpCircle, to: "/help", onClick: onNavigate, active: loc.pathname.startsWith("/help") },
        ]} />
        <NavListCard title="ক্যাটাগরি" items={categories.flatMap((c) => {
          const row: NavListItem = { key: c.id, label: c.bn, Icon: catIcon(c.id), to: `/products?cat=${c.id}`, onClick: onNavigate, active: onProducts && cat === c.id };
          const basket: NavListItem[] = c.id === "essential" && db.settings.features.baskets && db.baskets.some((b) => b.active)
            ? [{ key: "baskets", label: "প্রি-মেড বাস্কেট", Icon: ShoppingBasket, to: "/products?cat=baskets", onClick: onNavigate, active: onProducts && cat === "baskets" }] : [];
          return [row, ...basket];
        })} />
        {user && (
          <NavListCard title="অ্যাকাউন্ট" items={[
            { key: "account", label: "ঠিকানা ও সেটিংস", Icon: Settings, to: "/account", onClick: onNavigate, active: loc.pathname.startsWith("/account") },
            { key: "logout", label: "লগআউট", Icon: LogOut, danger: true, onClick: () => { onNavigate?.(); logout(); nav("/"); } },
          ]} />
        )}
        <ThemeToggle label className="sm:hidden" />
      </div>
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-[73px] hidden h-[calc(100vh-73px)] w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r bg-muted/40 px-3 py-5 lg:flex">
      <SidebarNav />
    </aside>
  );
}
