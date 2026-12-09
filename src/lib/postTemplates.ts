import type { PostLayout, PostSize, PostTemplate, PostText } from "./settings";

export const LAYOUTS: { id: PostLayout; label: string; group: "multi" | "single" | "other"; hint: string; max: number; mock: [string, string] }[] = [
  { id: "grid", label: "Market Grid", group: "multi", hint: "ছবিসহ গ্রিড", max: 6, mock: ["#14532d", "#16a34a"] },
  { id: "rows", label: "Fresh Rows", group: "multi", hint: "সারি করে তালিকা", max: 6, mock: ["#115e59", "#14b8a6"] },
  { id: "night", label: "Night Market", group: "multi", hint: "গাঢ় ব্যাকগ্রাউন্ড", max: 6, mock: ["#0f172a", "#1e293b"] },
  { id: "menu", label: "Food Menu", group: "multi", hint: "মেনু কার্ডের মতো", max: 8, mock: ["#171717", "#404040"] },
  { id: "photo", label: "Full Photo", group: "single", hint: "পুরো ছবি", max: 1, mock: ["#34d399", "#064e3b"] },
  { id: "editorial", label: "Editorial", group: "single", hint: "ম্যাগাজিন ধাঁচ", max: 1, mock: ["#fde68a", "#92400e"] },
  { id: "sale", label: "Sale Poster", group: "single", hint: "অফারের পোস্টার", max: 1, mock: ["#e11d48", "#881337"] },
  { id: "split", label: "Split Feature", group: "single", hint: "অর্ধেক লেখা, অর্ধেক ছবি", max: 1, mock: ["#d9f99d", "#065f46"] },
  { id: "offer", label: "কুপন অফার", group: "other", hint: "কুপন কোড", max: 0, mock: ["#9a3412", "#f59e0b"] },
  { id: "message", label: "ঘোষণা", group: "other", hint: "শুধু লেখা", max: 0, mock: ["#0c4a6e", "#0ea5e9"] },
];
export const layoutOf = (id: PostLayout) => LAYOUTS.find((l) => l.id === id)!;

export const SIZES: Record<PostSize, { w: number; h: number; label: string }> = {
  "fb-portrait": { w: 1080, h: 1350, label: "Facebook portrait (1080 × 1350)" },
  "fb-square": { w: 1080, h: 1080, label: "Facebook / Instagram square (1080 × 1080)" },
  story: { w: 1080, h: 1920, label: "Story / Reel (1080 × 1920)" },
  wide: { w: 1200, h: 630, label: "Link / WhatsApp wide (1200 × 630)" },
};
export const TEXT_LABEL: Record<PostText, string> = { badge: "ওপরের ডানের ব্যাজ", headline: "শিরোনাম", subline: "উপশিরোনাম", cta: "কল-টু-অ্যাকশন" };

export const PRESET_COLORS: [string, string][] = [["#14532d", "#fbbf24"], ["#9a3412", "#fde68a"], ["#0c4a6e", "#fde047"], ["#0f172a", "#4ade80"], ["#881337", "#fecdd3"], ["#3f3f46", "#f97316"]];

const base = (o: Partial<PostTemplate> & Pick<PostTemplate, "id" | "name" | "layout">): PostTemplate => ({
  size: "fb-portrait", primary: "#14532d", accent: "#fbbf24", badge: "আজকের বাজারের সেরা দাম", headline: "আজকের বাজার, আজই নিন", subline: "তাজা বাজার • পাইকারি দামে • দ্রুত ডেলিভারি", cta: "এখনই অর্ডার করুন", body: "",
  hashtags: "#liveআড়ৎ #তাজাসবজি #ঢাকা", hide: [], brand: "আড়ৎ", phone: "", logo: "", header: "", productIds: [], couponCode: "", areaId: "", ...o,
});

export const DEFAULT_POST_TEMPLATES: PostTemplate[] = [
  base({ id: "t_grid", name: "আজকের বাজারদর", layout: "grid" }),
  base({ id: "t_sale", name: "সেল পোস্টার", layout: "sale", primary: "#be123c", accent: "#fde047", badge: "SALE", headline: "আজকের বিশেষ ছাড়", subline: "সীমিত সময়ের জন্য" }),
  base({ id: "t_offer", name: "কুপন অফার", layout: "offer", primary: "#9a3412", accent: "#fde68a", badge: "", headline: "বিশেষ অফার", subline: "কুপন কোডটি চেকআউটে ব্যবহার করুন" }),
  base({ id: "t_msg", name: "ঘোষণা", layout: "message", primary: "#0c4a6e", accent: "#fde047", badge: "", headline: "জরুরি ঘোষণা", subline: "", body: "এখানে আপনার বার্তা লিখুন।", cta: "live আড়ৎ" }),
];

const LEGACY: Record<string, { p: string; a: string }> = { green: { p: "#14532d", a: "#fbbf24" }, sunset: { p: "#9a3412", a: "#fde68a" }, ocean: { p: "#0c4a6e", a: "#fde047" }, night: { p: "#0f172a", a: "#4ade80" }, cream: { p: "#78350f", a: "#fcd34d" } };
/** Fills in whatever an older saved template did not have yet. */
export function normTemplate(t: PostTemplate): PostTemplate {
  const layout: PostLayout = t.layout ?? (t.kind === "prices" ? "grid" : t.kind === "offer" ? "offer" : "message");
  const lg = t.theme ? LEGACY[t.theme] : undefined;
  return { ...base({ id: t.id, name: t.name, layout }), ...t, layout, primary: t.primary ?? lg?.p ?? "#14532d", accent: t.accent ?? lg?.a ?? "#fbbf24", cta: t.cta ?? t.footer ?? "এখনই অর্ডার করুন", hide: t.hide ?? [] };
}
