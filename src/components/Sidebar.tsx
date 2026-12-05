import { Link, NavLink, useLocation, useSearchParams } from "react-router-dom";
import { ClipboardList, HelpCircle, Home, Store } from "lucide-react";
import { useCustomer } from "@/lib/hooks";
import { catIcon } from "@/lib/categoryIcons";
import { CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

const item = (on: boolean) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold", on ? "bg-foreground text-white" : "hover:bg-accent");

/** Nav links + categories. Used inside the desktop sidebar and the mobile menu drawer. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCustomer();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const cat = sp.get("cat") ?? "";
  const onProducts = loc.pathname === "/products";
  return (
    <>
      <NavLink to="/" end onClick={onNavigate} className={({ isActive }) => item(isActive)}><Home size={18} />হোম</NavLink>
      <NavLink to="/products" onClick={onNavigate} className={() => item(onProducts && !cat)}><Store size={18} />সব সবজি</NavLink>
      {user && <NavLink to="/orders" onClick={onNavigate} className={({ isActive }) => item(isActive)}><ClipboardList size={18} />আমার অর্ডার</NavLink>}
      <NavLink to="/help" onClick={onNavigate} className={({ isActive }) => item(isActive)}><HelpCircle size={18} />সাহায্য</NavLink>
      <div className="my-3 border-t" />
      <p className="px-3 pb-1 text-lg font-bold">ক্যাটাগরি</p>
      {CATEGORIES.map((c) => {
        const Icon = catIcon(c.id);
        return <Link key={c.id} to={`/products?cat=${c.id}`} onClick={onNavigate} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[14px]", onProducts && cat === c.id ? "bg-foreground font-semibold text-white" : "hover:bg-accent")}><Icon size={18} />{c.bn}</Link>;
      })}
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
