import { Link, Navigate, useNavigate } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import logo from "@/assets/logo.png";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/LoginForm";
import { staffQuickLogin } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { getDb, useDb } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/types";
import { toBn } from "@/lib/utils";

export default function AdminLogin() {
  const staff = useStaff();
  const db = useDb();
  const nav = useNavigate();
  if (staff) return <Navigate to={staff.role === "rider" ? "/rider" : "/admin"} replace />;
  const go = (role?: string) => nav(role === "rider" ? "/rider" : "/admin");
  return (
    <main className="admin-login mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-6 sm:py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid h-14 w-16 place-items-center rounded-xl border bg-white p-1.5"><img src={logo} alt="live আড়ৎ" className="max-h-full max-w-full object-contain" /></span>
        <div><h1 className="text-2xl font-bold">স্টাফ লগইন</h1><p className="mt-1 text-sm text-muted-foreground">আড়ৎ অ্যাডমিন · শুধু স্টাফদের জন্য</p></div>
      </div>

      <Card className="gap-4 py-5">
        <CardHeader className="px-5">
          <CardTitle className="text-base font-bold leading-tight">মোবাইল নম্বর দিয়ে ঢুকুন</CardTitle>
          <CardDescription>আপনার নম্বরে একটি OTP কোড যাবে। পাসওয়ার্ড লাগবে না।</CardDescription>
        </CardHeader>
        <CardContent className="px-5"><LoginForm staff onDone={() => { const d = getDb(); go(d.users.find((u) => u.phone === d.device.staffPhone)?.role); }} /></CardContent>
      </Card>

      <section aria-labelledby="demo-h" className="rounded-2xl border border-dashed bg-card/60 p-3">
        <div className="flex flex-wrap items-center gap-2 px-2 pb-2 pt-1">
          <h2 id="demo-h" className="text-sm font-bold">দ্রুত লগইন</h2><Badge variant="muted">ডেমো</Badge>
          <span className="ml-auto text-xs text-muted-foreground">প্রোডাকশনে থাকবে না</span>
        </div>
        <ul className="flex flex-col gap-1">
          {db.users.filter((u) => u.role).map((u) => (
            <li key={u.phone}>
              <button type="button" onClick={() => { staffQuickLogin(u.phone); go(u.role); }} className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted font-bold transition-colors group-hover:bg-card">{ROLE_LABEL[u.role!].slice(0, 1)}</span>
                <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-sm font-semibold">{ROLE_LABEL[u.role!]}</span><span className="block text-xs text-muted-foreground">{toBn(u.phone)}</span></span>
                <ChevronRight size={16} className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Link to="/" className="mx-auto flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><Home size={14} />সাইটে ফিরে যান</Link>
    </main>
  );
}
