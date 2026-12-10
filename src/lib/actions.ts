import { getDb, resetAll, update } from "./store";
import type { Address, Area, Basket, Complaint, Db, Order, OrderItem, OrderStatus, Product, Role, User } from "./types";
import type { Settings } from "./settings";
import { activeItems, applyOffers, canUserEdit, itemFromProduct, orderingState, orderSubtotal } from "./rules";
import { notify } from "./notify";
import { dhaka, parseHM } from "./time";
import { isValidPhone, normalizePhone, roundTaka, taka, uid } from "./utils";

type Res<T = unknown> = { ok: true; data: T } | { ok: false; error: string };
const ok = <T,>(data: T): Res<T> => ({ ok: true, data });
const fail = (error: string): Res<never> => ({ ok: false, error });

const staffName = (d: Db) => d.users.find((u) => u.phone === d.device.staffPhone)?.name ?? "সিস্টেম";
const audit = (d: Db, action: string, target: string, before: unknown, after: unknown) =>
  d.audits.unshift({ id: uid("a"), at: Date.now(), by: staffName(d), action, target, before: typeof before === "string" ? before : JSON.stringify(before), after: typeof after === "string" ? after : JSON.stringify(after) });
const evt = (d: Db, name: string, meta?: string) => d.events.push({ name, at: Date.now(), phone: d.device.phone || undefined, meta });
const hist = (o: Order, by: string, text: string) => o.history.push({ at: Date.now(), by, text });
const find = (d: Db, id: string) => d.orders.find((o) => o.id === id);

// ───── ইউজার: এলাকা ও কার্ট ─────
export const track = (name: string, meta?: string) => update((d) => evt(d, name, meta));
export const selectArea = (areaId: string) => update((d) => { d.device.areaId = areaId; evt(d, "area_select", areaId); });

export const cartAdd = (id: string) => update((d) => {
  const p = d.products.find((x) => x.id === id);
  if (!p || !p.active) return;
  if (d.settings.orderMode === "stock" && (p.stock ?? 0) <= (d.device.cart[id] ?? 0) * 1) return;
  const cur = d.device.cart[id] ?? 0;
  d.device.cart[id] = Math.round((cur + (cur === 0 ? Math.max(p.minQty ?? 0, p.step) : p.step)) * 100) / 100;
  d.device.snap[id] ??= p.price;
  evt(d, "add_to_cart", id);
});
export const cartSub = (id: string) => update((d) => {
  const p = d.products.find((x) => x.id === id);
  const cur = d.device.cart[id] ?? 0;
  const q = Math.round((cur - (p?.step ?? 1)) * 100) / 100;
  if (q <= 0 || (p?.minQty && q < p.minQty)) { delete d.device.cart[id]; delete d.device.snap[id]; } else d.device.cart[id] = q;
});
export const cartRemove = (id: string) => update((d) => { delete d.device.cart[id]; delete d.device.snap[id]; });
export const cartClear = () => update((d) => { d.device.cart = {}; d.device.snap = {}; });
export function cartFill(items: { productId: string; qty: number }[], replace = true) {
  const skipped: string[] = [];
  update((d) => {
    if (replace) { d.device.cart = {}; d.device.snap = {}; }
    for (const it of items) {
      const p = d.products.find((x) => x.id === it.productId);
      if (!p || !p.active) { skipped.push(p?.bn ?? it.productId); continue; }
      d.device.cart[p.id] = (d.device.cart[p.id] ?? 0) + it.qty;
      d.device.snap[p.id] = p.price;
    }
  });
  return skipped;
}
export const ackPrices = () => update((d) => { for (const id of Object.keys(d.device.cart)) { const p = d.products.find((x) => x.id === id); if (p) d.device.snap[id] = p.price; } });

// ───── OTP ও লগইন ─────
export function requestOtp(raw: string): Res<{ code: string }> {
  const phone = normalizePhone(raw);
  if (!isValidPhone(phone)) return fail("সঠিক 11 ডিজিটের মোবাইল নম্বর দিন");
  let res: Res<{ code: string }> = fail("ত্রুটি");
  update((d) => {
    const now = Date.now(), s = d.settings;
    const o = d.otps[phone];
    if (o && o.blockedUntil > now) { res = fail(`অনেকবার চেষ্টা হয়েছে। ${Math.ceil((o.blockedUntil - now) / 60000)} মিনিট পরে চেষ্টা করুন`); return; }
    if (o && now - (o.expires - s.otpExpirySec * 1000) < 60000) { res = fail("1 মিনিট পরে আবার কোড চান"); return; }
    const win = o && now - o.windowStart < 600000 ? o : undefined;
    const sent = (win?.sent ?? 0) + 1;
    if (sent > s.otpResendLimit) { d.otps[phone] = { ...o!, blockedUntil: now + 600000 }; res = fail("কোড পাঠানোর সীমা শেষ। 10 মিনিট পরে চেষ্টা করুন"); return; }
    const code = String(Math.floor(1000 + Math.random() * 9000));
    d.otps[phone] = { phone, code, expires: now + s.otpExpirySec * 1000, sent, windowStart: win?.windowStart ?? now, blockedUntil: 0, tries: 0 };
    res = ok({ code });
  });
  return res;
}
export function verifyOtp(raw: string, code: string, name?: string, staff = false): Res<User> {
  const phone = normalizePhone(raw);
  let res: Res<User> = fail("ত্রুটি");
  update((d) => {
    const o = d.otps[phone];
    if (!o) { res = fail("আগে কোড চান"); return; }
    if (o.blockedUntil > Date.now()) { res = fail("সাময়িক ব্লক। কিছুক্ষণ পরে চেষ্টা করুন"); return; }
    if (Date.now() > o.expires) { res = fail("কোডের মেয়াদ শেষ। নতুন কোড চান"); return; }
    if (o.code !== code.trim()) { o.tries++; if (o.tries >= 5) o.blockedUntil = Date.now() + 600000; res = fail("কোড ভুল"); return; }
    let u = d.users.find((x) => x.phone === phone);
    if (staff) { if (!u?.role) { res = fail("এই নম্বর স্টাফ হিসেবে নেই"); return; } d.device.staffPhone = phone; delete d.otps[phone]; res = ok(u); return; }
    if (!u) {
      if (!name?.trim()) { res = fail("NAME_REQUIRED"); return; }
      u = { phone, name: name.trim(), notif: { push: false, reminder: false, promo: false }, failStreak: 0, createdAt: Date.now() };
      d.users.push(u);
    }
    d.device.phone = phone; delete d.otps[phone]; res = ok(u);
  });
  return res;
}
export const staffQuickLogin = (phone: string) => update((d) => { d.device.staffPhone = phone; });
export const logout = () => update((d) => { d.device.phone = ""; });
export const staffLogout = () => update((d) => { d.device.staffPhone = ""; });
export const isNewPhone = (raw: string) => !getDb().users.some((u) => u.phone === normalizePhone(raw));

export const updateProfile = (name: string, whatsapp?: string) => update((d) => { const u = d.users.find((x) => x.phone === d.device.phone); if (!u) return; u.name = name; if (whatsapp !== undefined) { if (whatsapp) u.whatsapp = whatsapp; else delete u.whatsapp; } });
/** Removes the customer's profile and saved addresses and logs out. Past orders stay for the shop's records. */
export const deleteAccount = () => update((d) => {
  const phone = d.device.phone;
  if (!phone) return;
  d.users = d.users.filter((u) => u.phone !== phone || u.role);
  d.addresses = d.addresses.filter((x) => x.phone !== phone);
  d.device.phone = "";
});
export const setAvatar = (dataUrl: string) => update((d) => { const u = d.users.find((x) => x.phone === d.device.phone); if (u) { if (dataUrl) u.avatar = dataUrl; else delete u.avatar; } });
export const setNotifPref = (patch: Partial<User["notif"]>) => update((d) => {
  const u = d.users.find((x) => x.phone === d.device.phone);
  if (!u) return;
  Object.assign(u.notif, patch);
  if (patch.reminder) evt(d, "reminder_click");
});
export const dismissNotif = (id: string) => update((d) => { const n = d.notifs.find((x) => x.id === id && x.phone === d.device.phone); if (n) n.dismissed = true; });
export const markNotifsRead = () => update((d) => d.notifs.forEach((n) => { if (n.phone === d.device.phone) n.read = true; }));

// ───── ঠিকানা ─────
export function saveAddress(a: Omit<Address, "id" | "phone"> & { id?: string }): Res<Address> {
  if (!a.areaId) return fail("এলাকা বাছাই করুন");
  if (!a.line.trim()) return fail("বাড়ি/রোড/ফ্লোর লিখুন");
  if (!isValidPhone(normalizePhone(a.contactPhone))) return fail("সঠিক যোগাযোগের নম্বর দিন");
  let out!: Address;
  update((d) => {
    const phone = d.device.phone;
    const rec: Address = { ...a, id: a.id ?? uid("ad"), phone, contactPhone: normalizePhone(a.contactPhone) };
    const i = d.addresses.findIndex((x) => x.id === rec.id);
    if (i >= 0) d.addresses[i] = rec; else d.addresses.push(rec);
    out = rec;
  });
  return ok(out);
}
export const deleteAddress = (id: string) => update((d) => { d.addresses = d.addresses.filter((a) => a.id !== id); });

// ───── অর্ডার ─────
export function placeOrder(input: { addressId: string; slotId: string; payMethod: string; idem: string; reminder?: boolean; coupon?: string; note?: string }): Res<Order> {
  let res: Res<Order> = fail("ত্রুটি");
  update((d) => {
    const dup = d.orders.find((o) => o.idem === input.idem);
    if (dup) { res = ok(dup); return; }
    const s = d.settings;
    const phone = d.device.phone;
    const user = d.users.find((u) => u.phone === phone);
    if (!user) { res = fail("আগে লগইন করুন"); return; }
    const entries = Object.entries(d.device.cart);
    if (!entries.length) { res = fail("কার্ট খালি"); return; }
    const st = orderingState(d);
    if (!st.open) { res = fail(st.reason === "market" ? "এখন বাজার-সময়, অর্ডার সাময়িক বন্ধ" : "আজকের অর্ডার বন্ধ"); return; }
    const addr = d.addresses.find((a) => a.id === input.addressId && a.phone === phone);
    const area = d.areas.find((a) => a.id === addr?.areaId);
    if (!addr || !area) { res = fail("ঠিকানা বাছাই করুন"); return; }
    if (!area.active) { res = fail("এই এলাকায় এখন ডেলিভারি নেই"); return; }
    const slot = s.slots.find((x) => x.id === input.slotId && x.active);
    if (!slot) { res = fail("ডেলিভারি সময় বাছাই করুন"); return; }
    if (!s.payments[input.payMethod as keyof Settings["payments"]]) { res = fail("পেমেন্ট পদ্ধতি বাছাই করুন"); return; }
    const items: OrderItem[] = [];
    for (const [id, qty] of entries) {
      const p = d.products.find((x) => x.id === id);
      if (!p || !p.active) { res = fail("কার্টের কিছু পণ্য এখন নেই। কার্ট দেখুন"); return; }
      if (s.orderMode === "stock" && (p.stock ?? 0) < qty) { res = fail(`${p.bn} শেষ`); return; }
      items.push(itemFromProduct(p, qty));
    }
    const sub0 = items.reduce((a, i) => a + i.qty * i.orderPrice, 0);
    const off = applyOffers(s, sub0, area.charge || s.defaultDeliveryCharge, input.coupon);
    if (off.error) { res = fail(off.error); return; }
    const t = { sub: sub0, charge: off.charge, total: off.total };
    if (t.sub < s.minOrder) { res = fail(`ন্যূনতম অর্ডার ${taka(s.minOrder)}`); return; }
    const delivered = d.orders.some((o) => o.userPhone === phone && o.status === "delivered");
    if (s.firstOrderLimit > 0 && !delivered && t.total > s.firstOrderLimit) { res = fail(`প্রথম অর্ডারে সর্বোচ্চ ${taka(s.firstOrderLimit)} পর্যন্ত নেওয়া যায়`); return; }
    const prior = d.orders.filter((o) => o.userPhone === phone && o.status !== "cancelled").length;
    const o: Order = {
      id: "AR-" + ++d.counter, idem: input.idem, userPhone: phone, userName: user.name, status: "placed", deliveryDate: st.deliveryDate, slotId: slot.id, slotLabel: slot.label,
      addr: { areaId: area.id, areaName: area.bn, line: addr.line, landmark: addr.landmark, note: addr.note, phone: addr.contactPhone },
      payMethod: input.payMethod, payStatus: "pending", items, deliveryCharge: t.charge, subtotalEst: t.sub, totalEst: t.total, createdAt: Date.now(),
      coupon: off.coupon?.code, discount: off.discount || undefined, note: input.note?.trim() || undefined,
      confirmCall: user.failStreak >= s.failedConfirmThreshold ? "pending" : undefined, reminder: !!input.reminder, history: [],
    };
    hist(o, user.name, "অর্ডার গৃহীত");
    if (o.confirmCall) hist(o, "সিস্টেম", "পরপর ডেলিভারি ব্যর্থ — ফোন কনফার্মেশন দরকার");
    if (s.orderMode === "stock") for (const i of items) { const p = d.products.find((x) => x.id === i.productId)!; p.stock = (p.stock ?? 0) - i.qty; }
    if (off.coupon) { const cc = s.coupons.find((x) => x.code === off.coupon!.code); if (cc) cc.used = (cc.used ?? 0) + 1; }
    d.orders.unshift(o);
    notify(d, phone, "order_placed", { order: o.id, slot: slot.label, date: st.deliveryDate });
    evt(d, "order_success", o.id);
    if (prior > 0) evt(d, "repeat_order", o.id);
    d.device.cart = {}; d.device.snap = {};
    res = ok(o);
  });
  return res;
}

export function userEditOrder(id: string, items: { productId: string; qty: number }[]): Res<null> {
  let res: Res<null> = fail("ত্রুটি");
  update((d) => {
    const o = find(d, id);
    if (!o || o.userPhone !== d.device.phone) { res = fail("অর্ডার পাওয়া যায়নি"); return; }
    if (!canUserEdit(o, d.settings)) { res = fail("cut-off পার হয়ে গেছে। সাপোর্টে যোগাযোগ করুন"); return; }
    const next: OrderItem[] = [];
    for (const it of items) {
      if (it.qty <= 0) continue;
      const old = o.items.find((x) => x.productId === it.productId);
      const p = d.products.find((x) => x.id === it.productId);
      if (old) next.push({ ...old, qty: it.qty });
      else if (p?.active) next.push(itemFromProduct(p, it.qty));
    }
    if (!next.length) { res = fail("সব পণ্য মুছলে অর্ডার বাতিল করুন"); return; }
    const sub = next.reduce((a, i) => a + i.qty * i.orderPrice, 0);
    if (sub < d.settings.minOrder) { res = fail(`ন্যূনতম অর্ডার ${taka(d.settings.minOrder)}`); return; }
    o.items = next; o.subtotalEst = sub; o.totalEst = d.settings.roundTotal ? Math.round(Math.max(0, sub - (o.discount ?? 0) + o.deliveryCharge)) : Math.max(0, sub - (o.discount ?? 0) + o.deliveryCharge);
    hist(o, o.userName, "অর্ডার সম্পাদনা");
    res = ok(null);
  });
  return res;
}

function doCancel(d: Db, o: Order, reason: string, by: "user" | "admin") {
  o.status = "cancelled"; o.cancelReason = reason; o.cancelledBy = by;
  hist(o, by === "user" ? o.userName : staffName(d), `বাতিল — ${reason}`);
  if (d.settings.orderMode === "stock") for (const i of o.items) { const p = d.products.find((x) => x.id === i.productId); if (p) p.stock = (p.stock ?? 0) + i.qty; }
}
export function userCancelOrder(id: string, reason: string): Res<null> {
  let res: Res<null> = fail("ত্রুটি");
  update((d) => {
    const o = find(d, id);
    if (!o || o.userPhone !== d.device.phone) { res = fail("অর্ডার পাওয়া যায়নি"); return; }
    if (!canUserEdit(o, d.settings)) { res = fail("cut-off পার হয়ে গেছে। সাপোর্টে যোগাযোগ করুন"); return; }
    doCancel(d, o, reason, "user"); res = ok(null);
  });
  return res;
}
export function adminCancel(id: string, reason: string) {
  update((d) => { const o = find(d, id); if (!o || ["delivered", "out"].includes(o.status)) return; doCancel(d, o, reason, "admin"); audit(d, "অর্ডার বাতিল", id, o.status, reason); });
}

export function repeatOrder(id: string) {
  const o = getDb().orders.find((x) => x.id === id);
  if (!o) return { skipped: [] as string[] };
  const skipped = cartFill(o.items.filter((i) => i.status !== "cancelled").map((i) => ({ productId: i.productId, qty: i.qty })));
  track("repeat_click", id);
  return { skipped };
}

export function submitComplaint(i: { orderId: string; productId: string; reason: string; note: string; hasPhoto: boolean }): Res<Complaint> {
  let res: Res<Complaint> = fail("ত্রুটি");
  update((d) => {
    const o = find(d, i.orderId);
    if (!o || o.userPhone !== d.device.phone) { res = fail("অর্ডার পাওয়া যায়নি"); return; }
    if (!["delivered", "partial", "refund_processing"].includes(o.status)) { res = fail("পৌঁছানোর পর অভিযোগ করা যাবে"); return; }
    if (o.deliveredAt && Date.now() - o.deliveredAt > d.settings.complaintWindowMin * 60000) { res = fail(`অভিযোগের সময় (${d.settings.complaintWindowMin} মিনিট) পার হয়ে গেছে`); return; }
    const it = o.items.find((x) => x.productId === i.productId);
    if (!it) { res = fail("পণ্য বাছাই করুন"); return; }
    const c: Complaint = { id: uid("c"), orderId: o.id, userPhone: o.userPhone, productId: it.productId, productName: it.name, reason: i.reason, note: i.note, hasPhoto: i.hasPhoto, status: "open", resolution: "refund", amount: Math.round(it.qty * (it.actualPrice ?? it.orderPrice)), createdAt: Date.now() };
    d.complaints.unshift(c); hist(o, o.userName, `অভিযোগ: ${it.name} — ${i.reason}`); res = ok(c);
  });
  return res;
}
export function submitLead(i: { contact: string; areaName: string; consent: boolean; kind?: "area" | "restock"; note?: string }): Res<null> {
  const c = i.contact.trim();
  if (!isValidPhone(normalizePhone(c)) && !/^\S+@\S+\.\S+$/.test(c)) return fail("সঠিক ফোন নম্বর বা ইমেইল দিন");
  if (i.kind !== "restock" && !i.areaName.trim()) return fail("এলাকার নাম লিখুন");
  if (!i.consent) return fail("বার্তা পাঠানোর সম্মতি দিন");
  update((d) => { d.leads.unshift({ id: uid("l"), kind: i.kind ?? "area", contact: isValidPhone(normalizePhone(c)) ? normalizePhone(c) : c, areaName: i.areaName.trim(), consent: true, at: Date.now(), note: i.note }); });
  return ok(null);
}

// ───── রিমাইন্ডার (সাইট খোলা থাকলে) ─────
export function runReminders() {
  const d0 = getDb();
  const phone = d0.device.phone;
  const u = d0.users.find((x) => x.phone === phone);
  if (!u || !u.notif.reminder) return;
  const t = dhaka(), s = d0.settings, cut = parseHM(s.cutoff);
  const k1 = `${t.date}|soon|${phone}`, k2 = `${t.date}|cook|${phone}`;
  const due1 = t.minutes >= cut - 60 && t.minutes < cut && !d0.reminded[k1];
  const due2 = t.minutes >= parseHM(s.cookTime) && t.minutes < cut - 60 && !d0.reminded[k2];
  if (!due1 && !due2) return;
  update((d) => { if (due1) { d.reminded[k1] = true; notify(d, phone, "cutoff_soon"); } else { d.reminded[k2] = true; notify(d, phone, "cooking"); } });
}

// ───── অ্যাডমিন: দাম, পণ্য, সেটিংস ─────
export function setPrices(updates: { productId: string; price: number }[]) {
  update((d) => {
    const changed: Product[] = [];
    for (const u of updates) {
      const p = d.products.find((x) => x.id === u.productId);
      if (!p || !(u.price > 0) || p.price === u.price) continue;
      audit(d, "দাম বদল", p.bn, p.price, u.price);
      p.prevPrice = p.price; p.price = u.price; p.priceAt = Date.now(); p.priceBy = staffName(d);
      d.prices.push({ id: uid("pe"), productId: p.id, price: u.price, at: p.priceAt, by: p.priceBy });
      changed.push(p);
    }
    if (!changed.length || !d.settings.priceNotify) return;
    const phones = new Set(d.orders.filter((o) => o.status === "placed").map((o) => o.userPhone));
    for (const phone of phones) {
      const mine = d.orders.filter((o) => o.userPhone === phone && o.status === "placed");
      const lines: string[] = []; let diff = 0;
      for (const p of changed) for (const o of mine) { const it = o.items.find((x) => x.productId === p.id); if (it) { lines.push(`${p.bn} ${taka(p.prevPrice)}→${taka(p.price)}`); diff += (p.price - p.prevPrice) * it.qty; break; } }
      if (lines.length) notify(d, phone, "price_changed", { items: lines.join(", "), diff: `${diff >= 0 ? "+" : "−"}${taka(Math.abs(diff))}` });
    }
  });
}
export function upsertProduct(p: Product) {
  update((d) => {
    const i = d.products.findIndex((x) => x.id === p.id);
    if (i >= 0) { audit(d, "পণ্য সম্পাদনা", p.bn, d.products[i], p); d.products[i] = { ...d.products[i], ...p }; }
    else { d.products.push(p); d.prices.push({ id: uid("pe"), productId: p.id, price: p.price, at: Date.now(), by: staffName(d) }); audit(d, "নতুন পণ্য", p.bn, "", p); }
  });
}
export const toggleProduct = (id: string) => update((d) => { const p = d.products.find((x) => x.id === id); if (p) { p.active = !p.active; audit(d, p.active ? "পণ্য চালু" : "পণ্য বন্ধ", p.bn, !p.active, p.active); } });
export const upsertBasket = (b: Basket) => update((d) => { const i = d.baskets.findIndex((x) => x.id === b.id); if (i >= 0) d.baskets[i] = b; else d.baskets.push(b); audit(d, "বাস্কেট সংরক্ষণ", b.bn, "", b); });
export const deleteBasket = (id: string) => update((d) => { d.baskets = d.baskets.filter((b) => b.id !== id); audit(d, "বাস্কেট মুছেছে", id, "", ""); });
export const upsertArea = (a: Area) => update((d) => { const i = d.areas.findIndex((x) => x.id === a.id); audit(d, i >= 0 ? "এলাকা সম্পাদনা" : "নতুন এলাকা", a.bn, i >= 0 ? d.areas[i] : "", a); if (i >= 0) d.areas[i] = a; else d.areas.push(a); });
export function updateSettings(label: string, fn: (s: Settings) => void) {
  update((d) => { const before = JSON.stringify(d.settings); fn(d.settings); const after = JSON.stringify(d.settings); if (before !== after) audit(d, `সেটিংস: ${label}`, label, diffKeys(JSON.parse(before), d.settings, "before"), diffKeys(JSON.parse(before), d.settings, "after")); });
}
function diffKeys(a: Record<string, unknown>, b: Record<string, unknown>, side: "before" | "after", path = ""): string {
  const out: string[] = [];
  for (const k of Object.keys(b)) {
    const x = a[k], y = b[k];
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    if (x && y && typeof x === "object" && typeof y === "object" && !Array.isArray(y)) out.push(diffKeys(x as Record<string, unknown>, y as Record<string, unknown>, side, path + k + "."));
    else out.push(`${path}${k}=${JSON.stringify(side === "before" ? x : y)}`);
  }
  return out.join("; ");
}

// ───── অ্যাডমিন: ক্রয় ─────
export const pkey = (date: string, id: string) => `${date}|${id}`;
export function setBought(date: string, productId: string, bought: boolean, actual?: number) {
  update((d) => {
    const k = pkey(date, productId);
    const cur = d.procure[k] ?? { bought: false };
    d.procure[k] = { ...cur, bought, actual: actual ?? cur.actual, notFound: bought ? false : cur.notFound };
    if (bought && actual) for (const o of d.orders) if (o.deliveryDate === date && !["cancelled", "delivered"].includes(o.status)) for (const i of o.items) if (i.productId === productId) i.actualPrice = actual;
  });
}
export function setNotFound(date: string, productId: string, flag: boolean) {
  update((d) => {
    d.procure[pkey(date, productId)] = { bought: false, notFound: flag };
    for (const o of d.orders) {
      if (o.deliveryDate !== date || ["cancelled", "delivered", "failed"].includes(o.status)) continue;
      for (const i of o.items) if (i.productId === productId && (flag ? i.status === "ok" : i.status === "unavailable")) { i.status = flag ? "unavailable" : "ok"; hist(o, staffName(d), `${i.name} ${flag ? "বাজারে পাওয়া যায়নি" : "আবার পাওয়া গেছে"}`); }
    }
    audit(d, flag ? "পাওয়া যায়নি" : "পাওয়া গেছে", productId, "", date);
  });
}
export function bulkStatus(date: string, from: OrderStatus[], to: OrderStatus) {
  update((d) => {
    let n = 0;
    for (const o of d.orders) if (o.deliveryDate === date && from.includes(o.status)) { o.status = to; hist(o, staffName(d), `স্ট্যাটাস → ${to}`); n++; }
    audit(d, "বাল্ক স্ট্যাটাস", date, from.join(","), `${to} (${n}টি)`);
  });
}

// ───── অ্যাডমিন: অর্ডার ও ডেলিভারি ─────
export function setOrderStatus(id: string, status: OrderStatus) {
  update((d) => {
    const o = find(d, id); if (!o) return;
    const before = o.status; o.status = status; hist(o, staffName(d), `স্ট্যাটাস: ${before} → ${status}`);
    audit(d, "অর্ডার স্ট্যাটাস", id, before, status);
    if (status === "out") {
      const r = d.users.find((u) => u.phone === o.riderPhone);
      notify(d, o.userPhone, "out_for_delivery", { rider: r?.name ?? "রাইডার", riderPhone: r?.phone ?? d.settings.supportPhone });
    }
  });
}
export const assignRider = (id: string, phone: string) => update((d) => { const o = find(d, id); if (!o) return; o.riderPhone = phone || undefined; hist(o, staffName(d), `রাইডার: ${d.users.find((u) => u.phone === phone)?.name ?? "—"}`); });
export const setPacked = (id: string, productId: string, qty: number) => update((d) => { const i = find(d, id)?.items.find((x) => x.productId === productId); if (i) i.packedQty = qty; });
export const clearPacked = (id: string, productId: string) => update((d) => { const i = find(d, id)?.items.find((x) => x.productId === productId); if (i) delete i.packedQty; });
export const markPacked = (id: string, v: boolean) => update((d) => { const o = find(d, id); if (!o) return; o.packed = v; if (v && ["placed", "locked", "sourcing"].includes(o.status)) o.status = "packing"; hist(o, staffName(d), v ? "প্যাক সম্পন্ন" : "প্যাক বাতিল"); });
export const markConfirmCall = (id: string) => update((d) => { const o = find(d, id); if (!o) return; o.confirmCall = "done"; hist(o, staffName(d), "কনফার্মেশন কল সম্পন্ন"); });
export function adminEditItems(id: string, items: { productId: string; qty: number }[]) {
  update((d) => {
    const o = find(d, id); if (!o) return;
    const before = o.items.map((i) => `${i.name}×${i.qty}`).join(", ");
    const next: OrderItem[] = [];
    for (const it of items) {
      if (it.qty <= 0) continue;
      const old = o.items.find((x) => x.productId === it.productId); const p = d.products.find((x) => x.id === it.productId);
      if (old) next.push({ ...old, qty: it.qty }); else if (p) next.push(itemFromProduct(p, it.qty));
    }
    o.items = next; o.subtotalEst = next.reduce((a, i) => a + i.qty * i.orderPrice, 0); o.totalEst = roundTaka(Math.max(0, o.subtotalEst - (o.discount ?? 0) + o.deliveryCharge));
    hist(o, staffName(d), "কার্ট সম্পাদনা (কলে)"); audit(d, "অর্ডার সম্পাদনা", id, before, next.map((i) => `${i.name}×${i.qty}`).join(", "));
  });
}
function finalTotal(d: Db, o: Order) { const t = activeItems(o).reduce((a, i) => a + (i.packedQty ?? i.qty) * (i.actualPrice ?? i.orderPrice), 0) - (o.discount ?? 0) + o.deliveryCharge; if (t < 0) return 0; return d.settings.roundTotal ? Math.round(t) : t; }
export function markDelivered(id: string, method: "cash" | "bkash" | "nagad", cleared: boolean) {
  update((d) => {
    const o = find(d, id); if (!o) return;
    const hasMissing = o.items.some((i) => i.status === "unavailable");
    o.status = hasMissing ? "partial" : "delivered"; o.deliveredAt = Date.now(); o.payMethod = method;
    o.payStatus = method === "cash" ? "paid_cash" : cleared ? (method === "nagad" ? "paid_nagad" : "paid_bkash") : "pending";
    o.finalTotal = finalTotal(d, o); if (method === "cash") o.cashReceived = o.finalTotal;
    const u = d.users.find((x) => x.phone === o.userPhone); if (u) u.failStreak = 0;
    hist(o, staffName(d), `পৌঁছেছে (${method === "cash" ? "ক্যাশ" : cleared ? `${method === "nagad" ? "নগদ" : "bKash"} ক্লিয়ার` : "অনলাইন — পেমেন্ট অপেক্ষামাণ"})`);
    notify(d, o.userPhone, "delivered", { order: o.id });
  });
}
/** Rider: at the customer's door. Tells the customer to pay in the app. */
export function markArrived(id: string) {
  update((d) => {
    const o = find(d, id); if (!o || o.status !== "out" || o.arrivedAt) return;
    o.arrivedAt = Date.now(); hist(o, staffName(d), "রাইডার দরজায় পৌঁছেছেন");
    notify(d, o.userPhone, "arrived", { order: o.id, total: taka(Math.round(o.finalTotal ?? o.totalEst)) });
  });
}
/** Customer: picks how they pay (any time before delivery, or at the door) (and the bKash/Nagad TrxID). The rider then clears it. */
export function submitPayClaim(id: string, method: "cash" | "bkash" | "nagad", txn?: string): Res<null> {
  let res: Res<null> = { ok: true, data: null };
  update((d) => {
    const o = find(d, id);
    if (!o || o.userPhone !== d.device.phone) { res = fail("অর্ডার পাওয়া যায়নি"); return; }
    if (!["placed", "locked", "sourcing", "packing", "out", "delivered", "partial"].includes(o.status) || o.payStatus !== "pending") { res = fail("এখন পেমেন্টের সময় নয়"); return; }
    if (!o.arrivedAt && o.status !== "delivered" && o.status !== "partial") { res = fail("রাইডার পৌঁছালে পেমেন্ট করতে পারবেন"); return; }
    if (method !== "cash" && !(txn && txn.trim().length >= 6)) { res = fail("ট্রানজেকশন আইডি দিন"); return; }
    o.payClaim = { method, txn: txn?.trim(), at: Date.now() };
    hist(o, o.userName, `পেমেন্ট: ${method === "cash" ? "ক্যাশ দেবেন" : `${method === "nagad" ? "নগদ" : "bKash"} পাঠিয়েছেন (${txn?.trim()})`}`);
  });
  return res;
}
/** Customer: rate the service once the order is delivered and paid. */
export function submitFeedback(id: string, rating: 1 | 2 | 3 | 4, text?: string): Res<null> {
  let res: Res<null> = { ok: true, data: null };
  update((d) => {
    const o = find(d, id);
    if (!o || o.userPhone !== d.device.phone) { res = fail("অর্ডার পাওয়া যায়নি"); return; }
    if (!["delivered", "partial"].includes(o.status) || o.payStatus === "pending") { res = fail("পেমেন্ট শেষ হলে ফিডব্যাক দেওয়া যাবে"); return; }
    o.feedback = { rating, text: text?.trim().slice(0, 500) || undefined, at: Date.now() };
    hist(o, o.userName, `ফিডব্যাক: ${rating}/4${text?.trim() ? ` — ${text.trim().slice(0, 80)}` : ""}`);
  });
  return res;
}
export const skipFeedback = (id: string) => update((d) => { const o = find(d, id); if (o && o.userPhone === d.device.phone) o.feedbackSkipped = true; });
/** Staff: confirm the customer's payment (uses the method the customer picked, else the order's). Works after delivery too. */
export function clearPayment(id: string) {
  update((d) => {
    const o = find(d, id); if (!o || o.payStatus !== "pending") return;
    const m = (o.payClaim?.method ?? o.payMethod) as string;
    o.payStatus = m === "cash" ? "paid_cash" : m === "nagad" ? "paid_nagad" : "paid_bkash";
    o.payMethod = m;
    if (m === "cash") o.cashReceived = o.finalTotal ?? o.totalEst;
    hist(o, staffName(d), `পেমেন্ট ক্লিয়ার (${m === "cash" ? "ক্যাশ" : m === "nagad" ? "নগদ" : "bKash"})`); audit(d, "পেমেন্ট ক্লিয়ার", id, "pending", o.payStatus);
  });
}
export const clearBkash = (id: string) => update((d) => { const o = find(d, id); if (!o) return; o.payStatus = o.payMethod === "nagad" ? "paid_nagad" : "paid_bkash"; hist(o, staffName(d), "পেমেন্ট ক্লিয়ার"); audit(d, "পেমেন্ট ক্লিয়ার", id, "pending", o.payStatus); });
export function markFailed(id: string, reason: string) {
  update((d) => {
    const o = find(d, id); if (!o) return;
    o.status = "failed"; o.failReason = reason; o.payStatus = "failed";
    const u = d.users.find((x) => x.phone === o.userPhone); if (u) u.failStreak++;
    hist(o, staffName(d), `ডেলিভারি ব্যর্থ — ${reason} (খরচ কোম্পানির)`);
    audit(d, "ডেলিভারি ব্যর্থ", id, "", `${reason}; খরচ ${taka(o.deliveryCharge)}`);
  });
}

// ───── অ্যাডমিন: অভিযোগ ও রিফান্ড ─────
export const setComplaintResolution = (id: string, resolution: Complaint["resolution"], amount: number) => update((d) => { const c = d.complaints.find((x) => x.id === id); if (c) { c.resolution = resolution; c.amount = amount; } });
export const requestRefund = (id: string) => update((d) => { const c = d.complaints.find((x) => x.id === id); if (!c) return; c.status = "refund_requested"; audit(d, "রিফান্ড অনুরোধ", c.orderId, "open", "refund_requested"); });
export const approveRefund = (id: string) => update((d) => {
  const c = d.complaints.find((x) => x.id === id); if (!c) return;
  c.status = "approved"; const o = find(d, c.orderId); if (o && c.resolution === "refund") { o.status = "refund_processing"; hist(o, staffName(d), "রিফান্ড অনুমোদিত"); }
  audit(d, "রিফান্ড অনুমোদন", c.orderId, "refund_requested", `approved ${taka(c.amount)}`);
});
export const completeRefund = (id: string, txn: string) => update((d) => {
  const c = d.complaints.find((x) => x.id === id); if (!c) return;
  const o = find(d, c.orderId);
  if (c.resolution === "refund") { c.status = "refunded"; c.txn = txn; if (o) { o.status = "refunded"; o.payStatus = "refunded"; hist(o, staffName(d), `রিফান্ড সম্পন্ন (bKash ${txn})`); } }
  else { c.status = "adjusted"; if (o) hist(o, staffName(d), "পরের অর্ডারে সমন্বয়"); }
  audit(d, "রিফান্ড সম্পন্ন", c.orderId, "approved", txn);
});
export const rejectComplaint = (id: string) => update((d) => { const c = d.complaints.find((x) => x.id === id); if (c) { c.status = "rejected"; audit(d, "অভিযোগ প্রত্যাখ্যান", c.orderId, "", ""); } });

// ───── স্টাফ, স্টক, ডেমো ─────
export function upsertStaff(phoneRaw: string, name: string, role: Role): Res<null> {
  const phone = normalizePhone(phoneRaw);
  if (!isValidPhone(phone)) return fail("সঠিক নম্বর দিন");
  if (!name.trim()) return fail("নাম লিখুন");
  update((d) => { const u = d.users.find((x) => x.phone === phone); audit(d, "স্টাফ", phone, u?.role ?? "", role); if (u) { u.name = name; u.role = role; } else d.users.push({ phone, name, role, notif: { push: false, reminder: false, promo: false }, failStreak: 0, createdAt: Date.now() }); });
  return ok(null);
}
export const removeStaff = (phone: string) => update((d) => { const u = d.users.find((x) => x.phone === phone); if (u && !(u.role === "owner" && d.users.filter((x) => x.role === "owner").length === 1)) { audit(d, "স্টাফ সরানো", phone, u.role ?? "", ""); delete u.role; } });
export const setStock = (productId: string, qty: number, kind: "count" | "waste") => update((d) => {
  const p = d.products.find((x) => x.id === productId); if (!p) return;
  if (kind === "count") p.stock = qty; else p.stock = Math.max(0, (p.stock ?? 0) - qty);
  d.stockLogs.unshift({ id: uid("sl"), at: Date.now(), productId, kind, qty, by: staffName(d) });
});
export const resetDemo = () => { const dev = getDb().device; resetAll(); update((d) => { d.device = { ...d.device, staffPhone: dev.staffPhone }; }); };
export { orderSubtotal };
