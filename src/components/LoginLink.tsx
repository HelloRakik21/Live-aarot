import type { ComponentProps } from "react";
import { Link } from "react-router-dom";

export const LOGIN_EVENT = "aarot:login";

/** Desktop opens the login popup (see LoginDialog in Layout); small screens go to the /login page. */
export function LoginLink({ next, onClick, ...rest }: Omit<ComponentProps<typeof Link>, "to"> & { next?: string }) {
  return (
    <Link
      {...rest}
      to={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || !window.matchMedia("(min-width: 1024px)").matches) return;
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(LOGIN_EVENT, { detail: { next } }));
      }}
    />
  );
}
