import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LoginForm } from "@/components/LoginForm";
import { LOGIN_EVENT } from "@/components/LoginLink";

/** Login popup for desktop. Opened by any LoginLink click. */
export function LoginDialog() {
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<string | undefined>();
  const nav = useNavigate();
  useEffect(() => {
    const h = (e: Event) => { setNext((e as CustomEvent<{ next?: string }>).detail?.next); setOpen(true); };
    window.addEventListener(LOGIN_EVENT, h);
    return () => window.removeEventListener(LOGIN_EVENT, h);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="max-w-[480px] gap-0 rounded-2xl p-6 pb-8 sm:p-8">
        {open && <LoginForm big onDone={() => { setOpen(false); if (next) nav(next); }} />}
      </DialogContent>
    </Dialog>
  );
}
