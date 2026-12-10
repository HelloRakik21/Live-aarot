import { useSyncExternalStore } from "react";
import type { Db } from "./types";
import { makeSeed } from "./seed";
import { setNumerals } from "./utils";
import { syncProductImages } from "./productImage";

const KEY = "aarot.db.v1";
let db: Db = load();
syncProductImages(db.products);
const subs = new Set<() => void>();

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Db;
      if (d.v === 1) {
        // Older saved data: add any newly shipped delivery areas without touching existing ones.
        const have = new Set(d.areas.map((a) => a.id));
        d.areas.push(...makeSeed().areas.filter((a) => !have.has(a.id)));
        // Wording change: the bachelor box description no longer says "একজনের".
        d.baskets?.forEach((b) => { if (b.id === "bachelor" && b.desc === "একজনের এক সপ্তাহের প্রয়োজনীয় সবজি") b.desc = "এক সপ্তাহের প্রয়োজনীয় সবজি"; });
        // One-time: no weekly closing day (delivery runs every day; the admin can still pick one in settings).
        if (!localStorage.getItem("aarot.weekoff.none2")) { d.settings.offWeekdays = []; localStorage.setItem("aarot.weekoff.none2", "1"); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* quota */ } }
        // One-time: switch to 1,2,3 digits (the admin can still pick Bengali digits afterwards).
        if (!localStorage.getItem("aarot.digits.en1")) {
          const en = (x: string) => x.replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c)));
          d.settings.numerals = "en";
          d.products.forEach((p) => { p.unit = en(p.unit); });
          d.orders.forEach((o) => { o.slotLabel = en(o.slotLabel); o.items.forEach((i) => { i.unit = en(i.unit); }); });
          d.settings.slots.forEach((sl) => { sl.label = en(sl.label); });
          d.baskets?.forEach((b) => { b.desc = en(b.desc); });
          localStorage.setItem("aarot.digits.en1", "1");
        }
        // One-time: Nagad payment on by default (admin can switch it off afterwards).
        if (!localStorage.getItem("aarot.pay.nagad1")) { d.settings.payments.nagad = true; localStorage.setItem("aarot.pay.nagad1", "1"); }
        // Newer settings keys for older saved data.
        d.settings.coupons ??= []; d.settings.freeDeliveryOver ??= 0;
        // One-time: the two promo codes from the existing site (the admin can edit or remove them afterwards).
        // The marker lives inside the saved data itself, so it can never get out of step with the coupons.
        if (!d.settings.couponsSeeded) {
          for (const c of makeSeed().settings.coupons) if (!d.settings.coupons.some((x) => x.code === c.code)) d.settings.coupons.push(c);
          d.settings.couponsSeeded = true;
          try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* quota */ }
        }
        if (!d.settings.areaChargesSeeded) {
          const seed = new Map(makeSeed().areas.map((a) => [a.id, a.charge]));
          d.areas.forEach((a) => { if (!a.charge && seed.get(a.id)) a.charge = seed.get(a.id)!; });
          d.settings.areaChargesSeeded = true;
          try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* quota */ }
        }
        d.settings.templates.arrived ??= makeSeed().settings.templates.arrived;
        d.settings.nagadNumber ??= d.settings.bkashNumber;
        // The placeholder number is replaced with the real one (an admin-edited number is left alone).
        if (d.settings.bkashNumber === "01700000000") d.settings.bkashNumber = "01962041818";
        if (d.settings.nagadNumber === "01700000000") d.settings.nagadNumber = "01962041818";
        expireOffers(d);
        setNumerals(d.settings.numerals); return d;
      }
    }
  } catch { /* corrupted storage, reseed */ }
  const d = makeSeed();
  localStorage.setItem(KEY, JSON.stringify(d));
  return d;
}
/** Offers whose last day has passed go back to the regular price. */
export function expireOffers(d: Db) {
  const today = new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 10);
  for (const p of d.products) if (p.offerEnds && p.offerEnds < today) { if (p.regularPrice) { p.prevPrice = p.price; p.price = p.regularPrice; p.priceAt = Date.now(); } p.regularPrice = undefined; p.offerEnds = undefined; }
}
function emit() {
  setNumerals(db.settings.numerals);
  syncProductImages(db.products);
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota */ }
  subs.forEach((f) => f());
}
export const getDb = () => db;
export function update(fn: (d: Db) => void) { const next = structuredClone(db); fn(next); db = next; emit(); }
export function resetAll() { db = makeSeed(); emit(); }
export function useDb(): Db { return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => db); }
window.addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); syncProductImages(db.products); setNumerals(db.settings.numerals); subs.forEach((f) => f()); } });
