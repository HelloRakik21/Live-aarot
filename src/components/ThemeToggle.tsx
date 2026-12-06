import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, label }: { className?: string; label?: boolean }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const text = dark ? "লাইট মোড" : "ডার্ক মোড";
  return (
    <button type="button" onClick={toggle} aria-label={text} title={text} className={cn("flex items-center gap-3 rounded-full hover:bg-accent", label ? "w-full rounded-lg px-3 py-2.5 text-[15px] font-semibold" : "size-10 justify-center", className)}>
      {dark ? <Sun size={label ? 18 : 20} /> : <Moon size={label ? 18 : 20} />}
      {label && text}
    </button>
  );
}
