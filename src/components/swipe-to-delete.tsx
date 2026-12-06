import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const REVEAL = 76; // width of the delete zone once opened

type Props = {
  children: React.ReactNode;
  onDelete: () => void;
  /** Used for the screen-reader name of the delete button, e.g. "অর্ডার গৃহীত". */
  label: string;
  className?: string;
  contentClassName?: string;
};

/**
 * Row you can drag left to delete. Release past ~60% to delete at once; release past the middle of the zone to leave it open
 * (then tap it to delete); otherwise it springs back. Hover (mouse) peeks the zone; tap the zone to delete. Delete/Backspace also works.
 */
export function SwipeToDelete({ children, onDelete, label, className, contentClassName }: Props) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [open, setOpen] = useState(false);
  const dragged = useRef(false);

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 36 };
  const zoneOpacity = useTransform(x, [0, -12, -REVEAL], [0, 0.6, 1]);
  const iconScale = useTransform(x, [-REVEAL * 0.3, -REVEAL, -REVEAL * 1.6], [0.7, 1, 1.25]);

  const remove = () => {
    if (leaving) return;
    setLeaving(true);
    const w = rowRef.current?.getBoundingClientRect().width ?? 320;
    animate(x, -w, reduce ? { duration: 0 } : { duration: 0.22, ease: "easeIn" });
  };
  const settle = (to: 0 | -76) => { setOpen(to !== 0); animate(x, to, spring); };

  return (
    <motion.div
      ref={rowRef}
      initial={false}
      animate={leaving ? { height: 0, opacity: 0 } : { height: "auto", opacity: 1 }}
      transition={leaving ? (reduce ? { duration: 0 } : { duration: 0.22, delay: 0.18 }) : { duration: 0 }}
      onAnimationComplete={() => { if (leaving) onDelete(); }}
      className={cn("relative overflow-hidden", className)}
      onPointerEnter={(e) => { if (e.pointerType === "mouse" && !open && !leaving) animate(x, -18, spring); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse" && !open && !leaving) animate(x, 0, spring); }}
    >
      {/* delete zone */}
      <motion.button
        type="button" aria-label={`${label} মুছুন`} tabIndex={open ? 0 : -1}
        onClick={remove}
        style={{ opacity: zoneOpacity, width: REVEAL }}
        className="absolute inset-y-0 right-0 grid place-items-center bg-destructive text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      >
        <motion.span style={{ scale: iconScale }} className="grid place-items-center"><Trash2 size={20} /></motion.span>
      </motion.button>

      {/* row */}
      <motion.div
        tabIndex={0}
        drag={leaving ? false : "x"} dragDirectionLock dragConstraints={{ left: -REVEAL * 2, right: 0 }} dragElastic={{ left: 0.08, right: 0 }} dragMomentum={false}
        style={{ x, touchAction: "pan-y" }}
        onDragStart={() => { dragged.current = true; }}
        onDragEnd={(_, info) => {
          const w = rowRef.current?.getBoundingClientRect().width ?? 320;
          const v = x.get();
          if (v <= -w * 0.6 || info.velocity.x < -900) remove();
          else if (v <= -REVEAL / 2) settle(-76);
          else settle(0);
          setTimeout(() => { dragged.current = false; }, 0);
        }}
        onClickCapture={(e) => { if (dragged.current) e.stopPropagation(); else if (open) { e.stopPropagation(); settle(0); } }}
        onKeyDown={(e) => { if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); } }}
        className={cn("relative bg-card outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", contentClassName)}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
