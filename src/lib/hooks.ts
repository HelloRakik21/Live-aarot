import { useMemo } from "react";
import { useDb } from "./store";
import { orderingState } from "./rules";
import { CATEGORIES, type Product } from "./types";

export function useCustomer() {
  const db = useDb();
  return db.users.find((u) => u.phone === db.device.phone && !u.role) ?? db.users.find((u) => u.phone === db.device.phone);
}
export function useStaff() { const db = useDb(); return db.users.find((u) => u.phone === db.device.staffPhone && u.role); }
export function useOrdering() { const db = useDb(); return useMemo(() => orderingState(db), [db]); }
export type CartLine = { p: Product; qty: number; line: number; snap: number };
export function useCart() {
  const db = useDb();
  return useMemo(() => {
    const lines: CartLine[] = [];
    for (const [id, qty] of Object.entries(db.device.cart)) { const p = db.products.find((x) => x.id === id); if (p) lines.push({ p, qty, line: p.price * qty, snap: db.device.snap[id] ?? p.price }); }
    const subtotal = lines.reduce((a, l) => a + l.line, 0);
    const count = lines.length;
    const changes = lines.filter((l) => l.snap !== l.p.price);
    const area = db.areas.find((a) => a.id === db.device.areaId);
    const baseCharge = area ? area.charge || db.settings.defaultDeliveryCharge : db.settings.defaultDeliveryCharge;
    const charge = db.settings.freeDeliveryOver > 0 && subtotal >= db.settings.freeDeliveryOver ? 0 : baseCharge;
    return { lines, subtotal, count, changes, charge, baseCharge, total: db.settings.roundTotal ? Math.round(subtotal + charge) : subtotal + charge, below: subtotal < db.settings.minOrder };
  }, [db]);
}
export function matchProduct(p: Product, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [p.bn, p.en, ...p.synonyms].some((x) => x.toLowerCase().includes(s));
}

/** Categories in display order. Admin edits live in settings; until then the built-in list is used. */
export function useCategories(all = false) {
  const db = useDb();
  return useMemo(() => {
    const list = db.settings.categories ?? CATEGORIES.map((c, i) => ({ id: c.id, bn: c.bn, en: c.id, order: i + 1, active: true }));
    return [...list].filter((c) => all || c.active).sort((a, b) => a.order - b.order);
  }, [db.settings.categories, all]);
}
