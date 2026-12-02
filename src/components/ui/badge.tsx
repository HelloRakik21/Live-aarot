import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const badgeVariants = cva("inline-flex items-center rounded-md px-2 py-1 text-xs font-bold", {
  variants: { variant: {
    default: "bg-primary text-primary-foreground", organic: "bg-success text-white",
    sale: "bg-destructive text-white", muted: "bg-muted-foreground text-white", warning: "bg-cta text-cta-foreground",
  } }, defaultVariants: { variant: "default" },
});
export function Badge({ className, variant, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...p} />;
}
