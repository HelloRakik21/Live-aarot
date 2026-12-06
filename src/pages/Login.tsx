import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { LoginForm } from "@/components/LoginForm";
import { useCustomer } from "@/lib/hooks";

export default function Login() {
  const user = useCustomer();
  const nav = useNavigate();
  const next = useSearchParams()[0].get("next") ?? "/";
  if (user && !user.role) return <Navigate to={next} replace />;
  return (
    <main className="mx-auto max-w-md px-5 pb-10 pt-4">
      <LoginForm big onDone={() => nav(next)} onClose={() => (window.history.length > 1 ? nav(-1) : nav("/"))} />
    </main>
  );
}
