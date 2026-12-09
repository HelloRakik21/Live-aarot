import { productImage } from "@/lib/productImage";
import { cn } from "@/lib/utils";

/** Small product photo for tables and lists (never an emoji). */
export function ProductThumb({ id, className }: { id: string; className?: string }) {
  return <img src={productImage(id)} alt="" loading="lazy" className={cn("inline-block size-8 shrink-0 rounded-md bg-muted object-cover align-middle", className)} />;
}
