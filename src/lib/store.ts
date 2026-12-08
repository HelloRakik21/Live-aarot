import { useSyncExternalStore } from "react";
import type { Db } from "./types";
import { makeSeed } from "./seed";
import { setNumerals } from "./utils";

const KEY = "aarot.db.v1";
let db: Db = load();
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
        setNumerals(d.settings.numerals); return d;
      }
    }
  } catch { /* corrupted storage, reseed */ }
  const d = makeSeed();
  localStorage.setItem(KEY, JSON.stringify(d));
  return d;
}
function emit() {
  setNumerals(db.settings.numerals);
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota */ }
  subs.forEach((f) => f());
}
export const getDb = () => db;
export function update(fn: (d: Db) => void) { const next = structuredClone(db); fn(next); db = next; emit(); }
export function resetAll() { db = makeSeed(); emit(); }
export function useDb(): Db { return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => db); }
window.addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); setNumerals(db.settings.numerals); subs.forEach((f) => f()); } });
