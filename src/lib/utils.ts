import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));

const bn = "০১২৩৪৫৬৭৮৯";
let numerals: "bn" | "en" = "bn";
export const setNumerals = (m: "bn" | "en") => { numerals = m; };
export const toBn = (n: number | string) => (numerals === "bn" ? String(n).replace(/\d/g, (d) => bn[+d]) : String(n));
export const fmtNum = (n: number) => toBn(Math.round(n * 100) / 100);
export const taka = (n: number) => `৳${toBn(Math.round(n * 100) / 100)}`;
export const roundTaka = (n: number) => Math.round(n);

export const normalizeDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
export function normalizePhone(input: string): string {
  let s = normalizeDigits(input).replace(/[\s\-().]/g, "");
  if (s.startsWith("+880")) s = "0" + s.slice(4);
  else if (s.startsWith("880")) s = "0" + s.slice(3);
  return s;
}
export const isValidPhone = (p: string) => /^01[3-9]\d{8}$/.test(p);
export const operatorOf = (p: string) =>
  ({ "17": "গ্রামীণফোন", "13": "গ্রামীণফোন", "18": "রবি", "16": "এয়ারটেল", "19": "বাংলালিংক", "14": "বাংলালিংক", "15": "টেলিটক" } as Record<string, string>)[p.slice(2, 4)] ?? "";
export const uid = (p = "") => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
