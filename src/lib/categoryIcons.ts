import { Apple, Carrot, Flame, Leaf, Store, Sun, type LucideIcon } from "lucide-react";

export const CAT_ICON: Record<string, LucideIcon> = { essential: Carrot, leafy: Leaf, fruit: Apple, seasonal: Sun, spice: Flame };
export const catIcon = (id: string): LucideIcon => CAT_ICON[id] ?? Store;
