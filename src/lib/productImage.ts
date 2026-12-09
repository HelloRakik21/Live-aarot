// Product photos: drop <product-id>.jpg|png|webp into src/assets/products (e.g. potato.jpg), or upload one in the admin (Product.image).
// A product with no photo shows a neutral placeholder picture, never an emoji.
const FILES = import.meta.glob("/src/assets/products/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const BY_ID: Record<string, string> = {};
for (const [path, url] of Object.entries(FILES)) BY_ID[path.split("/").pop()!.replace(/\.[^.]+$/, "")] = url;
const UPLOADED: Record<string, string> = {};
export const PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e5e7eb"/><g fill="none" stroke="#9ca3af" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="30" y="34" width="60" height="52" rx="8"/><circle cx="48" cy="52" r="6"/><path d="M34 82l20-20 14 14 8-8 14 14"/></g></svg>');
/** Called whenever products change, so admin-uploaded photos show everywhere. */
export function syncProductImages(products: { id: string; image?: string }[]) { for (const k of Object.keys(UPLOADED)) delete UPLOADED[k]; for (const p of products) if (p.image) UPLOADED[p.id] = p.image; }
export const hasProductImage = (id: string) => !!(UPLOADED[id] ?? BY_ID[id]);
export const productImage = (id: string): string => UPLOADED[id] ?? BY_ID[id] ?? PLACEHOLDER;
