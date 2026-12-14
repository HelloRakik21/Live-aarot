import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion";
import { ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const HANDLE = 48; // handle diameter
const PAD = 4; // gap between handle and track edge
const THRESHOLD = 0.85;

type Props = {
  label: string;
  doneLabel: string;
  /** Runs when the slide is committed. May be async. Throw (or return false) to cancel and spring back. */
  onCommit?: () => unknown | Promise<unknown>;
  /** Called once the success animation has played. */
  onDone?: () => void;
  /** Wait (ms) between success and onDone. */
  doneDelay?: number;
  /** Reset to the start this many ms after success. 0 = stay done. Pressing the done track also resets. */
  resetAfter?: number;
  disabled?: boolean;
  className?: string;
};

type Status = "idle" | "loading" | "done";

/** Slide-to-confirm control (drag, Enter/Space or arrow keys). Built on framer-motion. */
export function SlideCommit({ label, doneLabel, onCommit, onDone, doneDelay = 1000, resetAfter = 0, disabled, className }: Props) {
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(280);
  const [status, setStatus] = useState<Status>("idle");
  const [armed, setArmed] = useState(false);
  const [live, setLive] = useState("");
  const x = useMotionValue(0);
  const max = Math.max(0, width - HANDLE - PAD * 2);

  useEffect(() => {
    const el = trackRef.current; if (!el) return;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 32 };
  const fillW = useTransform(x, (v) => v + HANDLE + PAD * 2);
  const labelOpacity = useTransform(x, [0, Math.max(1, max * 0.6)], [1, 0]);
  const labelX = useTransform(x, [0, Math.max(1, max)], [0, 28]);

  useMotionValueEvent(x, "change", (v) => { if (status === "idle") setArmed(max > 0 && v >= max * THRESHOLD); });

  const home = useCallback(() => { setArmed(false); animate(x, 0, spring); }, [x, spring]);

  const commit = useCallback(async () => {
    if (status !== "idle" || disabled) return;
    setStatus("loading"); setLive("লোড হচ্ছে");
    animate(x, max, spring);
    let ok = true;
    try { ok = (await Promise.resolve(onCommit?.())) !== false; } catch { ok = false; }
    if (!ok) { setStatus("idle"); setLive("হয়নি, আবার চেষ্টা করুন"); home(); return; }
    setStatus("done"); setLive(doneLabel);
  }, [status, disabled, x, max, spring, onCommit, home, doneLabel]);

  useEffect(() => {
    if (status !== "done") return;
    const t1 = onDone ? window.setTimeout(onDone, doneDelay) : 0;
    const t2 = resetAfter > 0 ? window.setTimeout(() => { setStatus("idle"); setArmed(false); animate(x, 0, spring); }, resetAfter) : 0;
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const reset = () => { if (status === "done" && resetAfter > 0) { setStatus("idle"); setArmed(false); animate(x, 0, spring); } };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || status !== "idle") return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); commit(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); const n = Math.min(max, x.get() + 24); animate(x, n, spring); if (n >= max * THRESHOLD) commit(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); animate(x, Math.max(0, x.get() - 24), spring); }
  };

  const done = status === "done";
  const cx = max + PAD + HANDLE / 2;

  return (
    <motion.div
      ref={trackRef}
      onClick={reset}
      animate={done && !reduce ? { scale: [1, 0.97, 1] } : { scale: 1 }}
      transition={{ duration: 0.45, delay: 0.25 }}
      aria-disabled={disabled || undefined}
      className={cn("relative h-14 w-full select-none overflow-hidden rounded-full bg-muted ring-1 ring-inset ring-border", disabled && "opacity-50", className)}
    >
      {/* yellow fill that follows the handle */}
      <motion.div aria-hidden style={{ width: fillW }} className="absolute inset-y-0 left-0 rounded-full bg-cta" />

      {/* idle label with moving shine */}
      <motion.div aria-hidden style={{ opacity: done ? 0 : labelOpacity, x: labelX }} className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-center pl-[56px] pr-4">
        <span className={cn("truncate text-base font-bold", reduce ? "text-foreground" : "slide-shine")}>{label}</span>
      </motion.div>

      {/* green flood from the handle */}
      {done && (
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-full bg-success"
          initial={{ clipPath: `circle(0px at ${cx}px 50%)` }}
          animate={{ clipPath: `circle(${width + 20}px at ${cx}px 50%)` }}
          transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }} />
      )}

      {/* done label, centred in the space beside the handle */}
      {done && (
        <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex items-center justify-center text-base font-bold text-white" style={{ right: HANDLE + PAD * 2 }}
          initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={reduce ? { duration: 0 } : { duration: 0.4, delay: 0.3, ease: "easeOut" }}>
          {doneLabel}
        </motion.div>
      )}

      {/* ripples */}
      {done && !reduce && [0, 0.18].map((d) => (
        <motion.span key={d} aria-hidden className="pointer-events-none absolute rounded-full border-2 border-white/70"
          style={{ width: HANDLE, height: HANDLE, left: max + PAD, top: PAD }}
          initial={{ scale: 1, opacity: 0.6 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.8, delay: 0.25 + d, ease: "easeOut" }} />
      ))}

      {/* handle */}
      <motion.div
        role="slider" tabIndex={disabled ? -1 : 0}
        aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={max ? Math.round((x.get() / max) * 100) : 0}
        aria-valuetext={done ? doneLabel : label}
        onKeyDown={onKeyDown}
        drag={disabled || status !== "idle" ? false : "x"}
        dragConstraints={{ left: 0, right: max }} dragElastic={0} dragMomentum={false}
        onDragEnd={() => { if (x.get() >= max * THRESHOLD) commit(); else home(); }}
        style={{ x, width: HANDLE, height: HANDLE, left: PAD, top: PAD, touchAction: "none" }}
        animate={{ scale: armed && !reduce ? 1.12 : 1 }}
        whileTap={disabled || reduce ? undefined : { scale: 1.05 }}
        className={cn("absolute z-10 grid cursor-grab place-items-center rounded-full shadow-md outline-none transition-colors active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", done ? "bg-white text-success" : "bg-primary text-primary-foreground")}
      >
        {status === "idle" && (
          <span className="flex items-center" aria-hidden>
            {[0, 1, 2].map((i) => <ChevronRight key={i} size={14} strokeWidth={3} className={cn("-mx-[3px]", !reduce && "slide-chev")} style={{ animationDelay: `${i * 0.18}s` }} />)}
          </span>
        )}
        {status === "loading" && <Loader2 size={22} className={reduce ? "" : "animate-spin"} aria-hidden />}
        {done && (
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 0.35, delay: 0.3 }} />
          </svg>
        )}
      </motion.div>

      <span className="sr-only" role="status" aria-live="polite">{live}</span>
    </motion.div>
  );
}
