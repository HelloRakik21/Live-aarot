import type { Db, Order, OrderItem, OrderStatus, Product } from "./types";
import type { Settings } from "./settings";
import { addDays, dhaka, parseHM, weekday, fmtHM, todayISO } from "./time";

export const isOffDay = (s: Settings, iso: string) => s.offWeekdays.includes(weekday(iso)) || s.holidays.some((h) => h.date === iso);
export const holidayLabel = (s: Settings, iso: string) => s.holidays.find((h) => h.date === iso)?.label ?? (s.offWeekdays.includes(weekday(iso)) ? "সাপ্তাহিক বন্ধ" : "");

export type Ordering = {
  open: boolean; reason?: "market" | "capacity"; deliveryDate: string; lockAt: number; minutesToCutoff: number; minutesToReopen: number;
  tomorrowOff: boolean; tomorrowLabel: string;
};
export function orderingState(db: Db, now = new Date()): Ordering {
  const s = db.settings;
  const t = dhaka(now);
  const cut = parseHM(s.cutoff), ms = parseHM(s.marketStart), me = parseHM(s.marketEnd);
  const inWindow = t.minutes >= ms && t.minutes < me;
  const afterWindowBeforeCut = t.minutes >= me && t.minutes < cut;
  let d = addDays(t.date, afterWindowBeforeCut || inWindow ? 1 : 2);
  if (inWindow) d = addDays(t.date, 1);
  while (isOffDay(s, d)) d = addDays(d, 1);
  const count = db.orders.filter((o) => o.deliveryDate === d && o.status !== "cancelled").length;
  const capacityFull = s.dailyCapacity > 0 && count >= s.dailyCapacity;
  const tomorrow = addDays(t.date, 1);
  return {
    open: !inWindow && !capacityFull, reason: inWindow ? "market" : capacityFull ? "capacity" : undefined, deliveryDate: d,
    lockAt: lockTime(d, s), minutesToCutoff: afterWindowBeforeCut ? cut - t.minutes : 0, minutesToReopen: inWindow ? me - t.minutes : 0,
    tomorrowOff: isOffDay(s, tomorrow), tomorrowLabel: holidayLabel(s, tomorrow),
  };
}
export function lockTime(deliveryDate: string, s: Settings): number {
  const prev = addDays(deliveryDate, -1);
  const cut = parseHM(s.cutoff);
  const iso = `${prev}T${String(Math.floor(cut / 60)).padStart(2, "0")}:${String(cut % 60).padStart(2, "0")}:00+06:00`;
  return new Date(iso).getTime();
}
export const isLocked = (o: Pick<Order, "deliveryDate">, s: Settings) => Date.now() >= lockTime(o.deliveryDate, s);
export function effStatus(o: Order, s: Settings): OrderStatus { return o.status === "placed" && isLocked(o, s) ? "locked" : o.status; }
export const canUserEdit = (o: Order, s: Settings) => o.status === "placed" && !isLocked(o, s);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "গৃহীত", locked: "লকড", sourcing: "ক্রয় চলছে", packing: "প্যাক হচ্ছে", out: "পথে", delivered: "পৌঁছেছে", cancelled: "বাতিল", partial: "আংশিক ডেলিভারি", failed: "ডেলিভারি ব্যর্থ", refund_processing: "রিফান্ড প্রক্রিয়ায়", refunded: "রিফান্ড সম্পন্ন",
};
export const USER_STATUS_LABEL: Partial<Record<OrderStatus, string>> = { sourcing: "প্রস্তুত হচ্ছে", locked: "লকড (আর বদলানো যাবে না)" };
export const PAY_LABEL = { pending: "অপেক্ষামাণ", paid_cash: "পরিশোধিত (ক্যাশ)", paid_bkash: "পরিশোধিত (bKash)", paid_nagad: "পরিশোধিত (নগদ)", failed: "ব্যর্থ", refunded: "রিফান্ড" } as const;
export const PAY_METHOD_LABEL: Record<string, string> = { cash: "ক্যাশ", bkash: "bKash", nagad: "নগদ (Nagad)", card: "কার্ড" };

export const TRACK_STEPS: OrderStatus[] = ["placed", "sourcing", "packing", "out", "delivered"];
export const TRACK_LABEL = ["অর্ডার গৃহীত", "বাজার থেকে সংগ্রহ", "প্যাক", "পথে", "পৌঁছেছে"];
export function trackIndex(st: OrderStatus) { return st === "locked" ? 0 : Math.max(0, TRACK_STEPS.indexOf(st === "partial" ? "delivered" : st)); }

export const activeItems = (o: Order) => o.items.filter((i) => i.status !== "cancelled" && i.status !== "unavailable");
export function calcTotals(s: Settings, items: { qty: number; price: number }[], charge: number) {
  const sub = items.reduce((a, i) => a + i.qty * i.price, 0);
  const total = sub + charge;
  return { sub, charge, total: s.roundTotal ? Math.round(total) : total };
}
/** Delivery charge after the free-delivery threshold, a coupon and the discount it gives. Pure; used by cart, checkout and placeOrder. */
export function applyOffers(s: Settings, sub: number, baseCharge: number, code?: string) {
  const t = (code ?? "").trim().toUpperCase();
  const c = t ? s.coupons.find((x) => x.active && x.code.toUpperCase() === t) : undefined;
  let error = "";
  if (t && !c) error = "কুপনটি সঠিক নয়";
  else if (c?.expiresAt && c.expiresAt < todayISO()) error = "কুপনটির মেয়াদ শেষ";
  else if (c && c.maxUses && (c.used ?? 0) >= c.maxUses) error = "কুপনটির ব্যবহারের সীমা শেষ";
  else if (c && sub < c.minOrder) error = `ন্যূনতম ${Math.round(c.minOrder)} টাকার অর্ডার প্রয়োজন`;
  const coupon = error ? undefined : c;
  let charge = baseCharge;
  const freeByThreshold = s.freeDeliveryOver > 0 && sub >= s.freeDeliveryOver;
  if (freeByThreshold || coupon?.kind === "free_delivery") charge = 0;
  let discount = 0;
  if (coupon?.kind === "percent") discount = Math.round((sub * Math.min(coupon.value, 100)) / 100);
  else if (coupon?.kind === "amount") discount = Math.min(Math.round(coupon.value), sub);
  const total = Math.max(0, sub - discount + charge);
  return { coupon, error, charge, discount, freeByThreshold, freeByCoupon: coupon?.kind === "free_delivery", saved: discount + (baseCharge - charge), total: s.roundTotal ? Math.round(total) : total };
}
export const orderSubtotal = (o: Order, useActual = false) => o.items.filter((i) => i.status !== "cancelled" && i.status !== "unavailable").reduce((a, i) => a + i.qty * (useActual ? i.actualPrice ?? i.orderPrice : i.orderPrice), 0);
export const itemFromProduct = (p: Product, qty: number): OrderItem => ({ productId: p.id, name: p.bn, unit: p.unit, qty, orderPrice: p.price, status: "ok" });

export function cutoffText(db: Db, o: Ordering) {
  const s = db.settings;
  if (o.reason === "market") return `অর্ডার আবার খুলবে ${fmtHM(s.marketEnd)}`;
  if (o.reason === "capacity") return "আজকের অর্ডার বন্ধ (সীমা পূর্ণ)";
  return `আজ ${fmtHM(s.cutoff)}-এর মধ্যে অর্ডার করলে ডেলিভারি`;
}
export const priceChanged = (p: Product) => p.prevPrice !== p.price;
export const priceDelta = (p: Product) => p.price - p.prevPrice;
