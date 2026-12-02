import { toBn } from "./utils";
const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
export function dhaka(d = new Date()) {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  const hh = Number(p.hour) % 24, mm = Number(p.minute);
  return { date: `${p.year}-${p.month}-${p.day}`, hh, mm, minutes: hh * 60 + mm };
}
export const todayISO = () => dhaka().date;
const utc = (iso: string) => new Date(iso + "T00:00:00Z");
export const addDays = (iso: string, n: number) => new Date(utc(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
export const weekday = (iso: string) => utc(iso).getUTCDay();
export const parseHM = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + (m || 0); };
const DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
export const dayName = (iso: string) => DAYS[weekday(iso)];
export const fmtDate = (iso: string) => `${dayName(iso)}, ${toBn(Number(iso.slice(8)))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const fmtShort = (iso: string) => `${toBn(Number(iso.slice(8)))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export function fmtTime(ts: number | string) {
  const d = dhaka(new Date(ts));
  const h12 = d.hh % 12 || 12;
  const part = d.hh < 5 ? "রাত" : d.hh < 12 ? "সকাল" : d.hh < 16 ? "দুপুর" : d.hh < 18 ? "বিকাল" : d.hh < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${toBn(h12)}:${toBn(String(d.mm).padStart(2, "0"))}`;
}
export const fmtHM = (hm: string) => { const m = parseHM(hm); const h = Math.floor(m / 60), min = m % 60; const h12 = h % 12 || 12; const part = h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 16 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত"; return `${part} ${toBn(h12)}${min ? ":" + toBn(String(min).padStart(2, "0")) : "টা"}`; };
export const isoOf = (ts: number) => dhaka(new Date(ts)).date;
