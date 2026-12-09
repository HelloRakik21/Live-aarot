import type { PostTemplate, PostTheme } from "./settings";

export const THEMES: Record<PostTheme, { label: string; bg: [string, string]; ink: string; sub: string; card: string; accent: string; accentInk: string }> = {
  green: { label: "সবুজ", bg: ["#14532d", "#16a34a"], ink: "#ffffff", sub: "#bbf7d0", card: "rgba(255,255,255,0.14)", accent: "#fbbf24", accentInk: "#422006" },
  sunset: { label: "সানসেট", bg: ["#9a3412", "#f59e0b"], ink: "#ffffff", sub: "#fed7aa", card: "rgba(255,255,255,0.16)", accent: "#ffffff", accentInk: "#9a3412" },
  ocean: { label: "ওশান", bg: ["#0c4a6e", "#0ea5e9"], ink: "#ffffff", sub: "#bae6fd", card: "rgba(255,255,255,0.15)", accent: "#fde047", accentInk: "#0c4a6e" },
  night: { label: "নাইট", bg: ["#0f172a", "#334155"], ink: "#f8fafc", sub: "#cbd5e1", card: "rgba(255,255,255,0.08)", accent: "#4ade80", accentInk: "#052e16" },
  cream: { label: "ক্রিম", bg: ["#fefce8", "#fde68a"], ink: "#1c1917", sub: "#57534e", card: "rgba(255,255,255,0.7)", accent: "#15803d", accentInk: "#ffffff" },
};

export const DEFAULT_POST_TEMPLATES: PostTemplate[] = [
  { id: "t_prices", name: "আজকের বাজারদর", kind: "prices", theme: "green", headline: "আজকের বাজারদর", subline: "তাজা সবজি, সকালেই আপনার দরজায়", body: "", footer: "অর্ডার করুন: live আড়ৎ", hashtags: "#liveআড়ৎ #তাজাসবজি #ঢাকা #বাজারদর", productIds: [], couponCode: "" },
  { id: "t_offer", name: "অফার / কুপন", kind: "offer", theme: "sunset", headline: "বিশেষ অফার", subline: "কুপন কোডটি চেকআউটে ব্যবহার করুন", body: "", footer: "অর্ডার করুন: live আড়ৎ", hashtags: "#liveআড়ৎ #অফার #ছাড়", productIds: [], couponCode: "" },
  { id: "t_msg", name: "ঘোষণা", kind: "message", theme: "ocean", headline: "জরুরি ঘোষণা", subline: "", body: "এখানে আপনার বার্তা লিখুন।", footer: "live আড়ৎ", hashtags: "#liveআড়ৎ", productIds: [], couponCode: "" },
];
