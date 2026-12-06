import { Navigate, useNavigate } from "react-router-dom";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoginForm } from "@/components/LoginForm";
import { staffQuickLogin } from "@/lib/actions";
import { useStaff } from "@/lib/hooks";
import { useDb } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/types";
import { toBn } from "@/lib/utils";

export default function AdminLogin() {
  const staff = useStaff();
  const db = useDb();
  const nav = useNavigate();
  if (staff) return <Navigate to={staff.role === "rider" ? "/rider" : "/admin"} replace />;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-center text-3xl font-bold text-primary">আড়ৎ অ্যাডমিন</h1>
      <Card><CardContent className="flex flex-col gap-4"><CardTitle>স্টাফ লগইন</CardTitle><LoginForm staff onDone={() => nav("/admin")} /></CardContent></Card>
      <Card className="border-dashed"><CardContent className="flex flex-col gap-2">
        <p className="text-sm font-bold">ডেমো: দ্রুত লগইন (প্রোডাকশনে থাকবে না)</p>
        <div className="grid grid-cols-2 gap-2">{db.users.filter((u) => u.role).map((u) => <Button key={u.phone} variant="outline" size="sm" className="h-auto flex-col items-start py-2 text-left" onClick={() => { staffQuickLogin(u.phone); nav(u.role === "rider" ? "/rider" : "/admin"); }}><span>{ROLE_LABEL[u.role!]}</span><span className="text-xs font-normal text-muted-foreground">{toBn(u.phone)}</span></Button>)}</div>
      </CardContent></Card>
    </main>
  );
}
