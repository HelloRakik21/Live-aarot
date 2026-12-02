import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/LoginForm";
import { useCustomer } from "@/lib/hooks";

export default function Login() {
  const user = useCustomer();
  const nav = useNavigate();
  const next = useSearchParams()[0].get("next") ?? "/";
  if (user && !user.role) return <Navigate to={next} replace />;
  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <Card><CardContent className="flex flex-col gap-4"><CardTitle>লগইন / নিবন্ধন</CardTitle><LoginForm onDone={() => nav(next)} /></CardContent></Card>
    </main>
  );
}
