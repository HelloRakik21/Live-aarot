import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        cta: "bg-cta text-cta-foreground shadow-[0_2px_0_rgba(0,0,0,0.12),0_4px_12px_-2px_rgba(224,176,0,0.55)] hover:shadow-[0_3px_0_rgba(0,0,0,0.12),0_8px_16px_-2px_rgba(224,176,0,0.6)] active:translate-y-px active:shadow-[0_1px_0_rgba(0,0,0,0.12),0_2px_6px_-2px_rgba(224,176,0,0.5)] dark:shadow-[0_0_0_1px_rgba(255,226,74,0.25),0_4px_16px_-2px_rgba(255,226,74,0.3)] hover:bg-cta/90",
        outline: "border border-input bg-card hover:bg-accent",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
      },
      size: { default: "h-11 px-5", sm: "h-9 px-3", lg: "h-12 px-7 text-base", icon: "h-11 w-11" },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean }
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, ...p }, ref) => {
  const C = asChild ? Slot : "button";
  return <C ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...p} />;
});
Button.displayName = "Button";
export { buttonVariants };
