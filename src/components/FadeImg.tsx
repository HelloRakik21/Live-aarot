import { useEffect, useRef, useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** <img> that shows a shimmer until loaded, then fades in. Wrapper-less: parent should be relative/overflow-hidden. */
export function FadeImg({ className, onLoad, ...rest }: ComponentProps<"img">) {
  const ref = useRef<HTMLImageElement>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth > 0) setOk(true); }, []);
  return (
    <>
      {!ok && <span aria-hidden className="absolute inset-0 animate-pulse bg-gradient-to-r from-muted via-white/70 to-muted" />}
      <img ref={ref} loading="lazy" {...rest} onLoad={(e) => { setOk(true); onLoad?.(e); }} onError={() => setOk(true)} className={cn("transition-opacity duration-500", ok ? "opacity-100" : "opacity-0", className)} />
    </>
  );
}
