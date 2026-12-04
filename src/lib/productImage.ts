// Product photos: drop <product-id>.jpg|png|webp into src/assets/products (e.g. potato.jpg). No file = emoji fallback.
const FILES = import.meta.glob("/src/assets/products/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const BY_ID: Record<string, string> = {};
for (const [path, url] of Object.entries(FILES)) BY_ID[path.split("/").pop()!.replace(/\.[^.]+$/, "")] = url;
export const productImage = (id: string): string | undefined => BY_ID[id];
