import { cva, type VariantProps } from "class-variance-authority";
import { CHIP_BASE, TONE } from "@/lib/tones";
import { cn } from "@/lib/utils";
const badgeVariants = cva(CHIP_BASE, {
  variants: { variant: {
    default: "bg-primary text-primary-foreground ring-transparent", organic: TONE.emerald,
    sale: TONE.rose, muted: TONE.neutral, warning: TONE.amber,
  } }, defaultVariants: { variant: "default" },
});
export function Badge({ className, variant, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...p} />;
}
