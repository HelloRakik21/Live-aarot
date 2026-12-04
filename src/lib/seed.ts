import { defaultSettings } from "./settings";
import type { Address, Area, Basket, Db, Order, OrderItem, Product, User, CategoryId } from "./types";
import { addDays, todayISO } from "./time";

const areas: Area[] = [
  { id: "dhanmondi", bn: "ধানমন্ডি", en: "Dhanmondi", aliases: ["ধানমণ্ডি", "dhanmondi"], active: true, charge: 0 },
  { id: "lalmatia", bn: "লালমাটিয়া", en: "Lalmatia", aliases: ["লালমাটিয়া", "lalmatia"], active: true, charge: 0 },
  { id: "mohammadpur", bn: "মোহাম্মদপুর", en: "Mohammadpur", aliases: ["মোহাম্মাদপুর", "mohammadpur", "mohammedpur"], active: true, charge: 0 },
  { id: "basila", bn: "বসিলা", en: "Basila", aliases: ["basila"], active: true, charge: 0 },
  { id: "adabor", bn: "আদাবর", en: "Adabor", aliases: ["adabor"], active: true, charge: 0 },
  { id: "shyamoli", bn: "শ্যামলী", en: "Shyamoli", aliases: ["শ্যামলি", "shyamoli", "shamoli"], active: true, charge: 0 },
  { id: "rayerbazar", bn: "রায়ের বাজার", en: "Rayer Bazar", aliases: ["রায়েরবাজার", "rayerbazar", "rayer bazar"], active: true, charge: 0 },
  { id: "jigatola", bn: "জিগাতলা", en: "Jigatola", aliases: ["জিগাতলা", "jigatola", "zigatola"], active: true, charge: 0 },
];

type P = [string, string, string, string[], CategoryId, string, number, number, string, string[], number?];
const P: P[] = [
  ["potato", "আলু (দেশি)", "Potato", ["আলু", "potato"], "essential", "১ কেজি", 40, 42, "🥔", ["আজকের সেরা"]],
  ["onion", "পেঁয়াজ", "Onion", ["পিঁয়াজ", "onion"], "spice", "১ কেজি", 70, 70, "🧅", []],
  ["garlic", "রসুন", "Garlic", ["garlic"], "spice", "৫০০ গ্রাম", 110, 120, "🧄", ["দাম কমেছে"]],
  ["ginger", "আদা", "Ginger", ["ginger"], "spice", "৫০০ গ্রাম", 90, 90, "🫚", []],
  ["tomato", "টমেটো", "Tomato", ["tomato"], "essential", "১ কেজি", 60, 70, "🍅", ["দাম কমেছে"]],
  ["brinjal", "বেগুন", "Brinjal", ["বাইগন", "eggplant", "begun"], "essential", "১ কেজি", 80, 80, "🍆", []],
  ["carrot", "গাজর", "Carrot", ["carrot"], "essential", "১ কেজি", 60, 60, "🥕", []],
  ["cucumber", "শসা", "Cucumber", ["cucumber"], "essential", "১ কেজি", 50, 55, "🥒", []],
  ["gourd", "লাউ", "Bottle gourd", ["কদু", "lau"], "essential", "১ পিস", 50, 50, "🥬", ["মৌসুমি"]],
  ["pumpkin", "মিষ্টি কুমড়া", "Pumpkin", ["কুমড়া", "pumpkin"], "seasonal", "১ কেজি", 45, 40, "🎃", ["মৌসুমি"]],
  ["chili", "কাঁচা মরিচ", "Green chili", ["মরিচ", "chili"], "spice", "২৫০ গ্রাম", 30, 30, "🌶️", []],
  ["cauli", "ফুলকপি", "Cauliflower", ["কপি", "cauliflower"], "seasonal", "১ পিস", 40, 45, "🥦", ["মৌসুমি", "আজকের সেরা"]],
  ["cabbage", "বাঁধাকপি", "Cabbage", ["cabbage"], "seasonal", "১ পিস", 35, 35, "🥬", ["মৌসুমি"]],
  ["spinach", "পালং শাক", "Spinach", ["palong", "spinach"], "leafy", "১ আঁটি", 20, 20, "🌿", ["আজকের সেরা"]],
  ["redspinach", "লাল শাক", "Red amaranth", ["লালশাক"], "leafy", "১ আঁটি", 15, 15, "🌿", []],
  ["pui", "পুঁইশাক", "Malabar spinach", ["pui"], "leafy", "১ আঁটি", 25, 25, "🌿", []],
  ["coriander", "ধনেপাতা", "Coriander", ["ধনে পাতা", "coriander"], "leafy", "১০০ গ্রাম", 20, 25, "🌿", ["দাম কমেছে"]],
  ["bean", "শিম", "Bean", ["bean", "sheem"], "seasonal", "৫০০ গ্রাম", 45, 50, "🫘", ["মৌসুমি"]],
  ["okra", "ঢেঁড়স", "Okra", ["ভেন্ডি", "okra"], "essential", "৫০০ গ্রাম", 35, 35, "🥬", []],
  ["pointed", "পটল", "Pointed gourd", ["potol"], "essential", "১ কেজি", 60, 60, "🥒", []],
  ["banana", "কলা (সাগর)", "Banana", ["কলা", "banana"], "fruit", "১ হালি", 50, 50, "🍌", []],
  ["papaya", "পেঁপে", "Papaya", ["papaya"], "fruit", "১ কেজি", 40, 40, "🍈", []],
  ["lemon", "লেবু", "Lemon", ["লেবু", "lemon"], "fruit", "১ হালি", 30, 40, "🍋", ["দাম কমেছে"]],
  ["apple", "আপেল", "Apple", ["apple"], "fruit", "১ কেজি", 260, 250, "🍎", []],
  ["guava", "পেয়ারা", "Guava", ["guava"], "fruit", "১ কেজি", 90, 90, "🍐", ["মৌসুমি"]],
  ["radish", "মুলা", "Radish", ["মূলা", "radish"], "seasonal", "১ কেজি", 30, 30, "🥕", ["মৌসুমি"]],
  ["capsicum", "ক্যাপসিকাম", "Capsicum", ["capsicum"], "essential", "২৫০ গ্রাম", 50, 50, "🫑", []],
  ["corn", "ভুট্টা", "Corn", ["corn"], "seasonal", "১ কোড়ি", 60, 60, "🌽", ["মৌসুমি"]],
];

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function makeSeed(): Db {
  const now = Date.now();
  const products: Product[] = P.map(([id, bn, en, synonyms, category, unit, price, prevPrice, emoji, tags, step]) => ({
    id, bn, en, synonyms, category, unit, step: step ?? 1, price, prevPrice, priceAt: now - 3 * 36e5, priceBy: "ক্রয়কারী", active: true, tags: tags.filter((t) => t !== "দাম কমেছে"), emoji,
  }));
  const baskets: Basket[] = [
    { id: "bachelor", bn: "ব্যাচেলর বক্স", desc: "একজনের এক সপ্তাহের প্রয়োজনীয় সবজি", active: true, editable: true, items: [["potato", 1], ["onion", 1], ["tomato", 1], ["chili", 1], ["brinjal", 1], ["spinach", 2]].map(([productId, qty]) => ({ productId: productId as string, qty: qty as number })) },
    { id: "family", bn: "ছোট পরিবার বক্স", desc: "৩–৪ জনের পরিবারের জন্য", active: true, editable: true, items: [["potato", 2], ["onion", 2], ["tomato", 2], ["carrot", 1], ["gourd", 1], ["okra", 2], ["chili", 1], ["garlic", 1], ["ginger", 1]].map(([productId, qty]) => ({ productId: productId as string, qty: qty as number })) },
  ];
  const staff: User[] = ([["01700000001", "মালিক", "owner"], ["01700000002", "রহিম (ক্রয়কারী)", "procurement"], ["01700000003", "করিম (ম্যানেজার)", "manager"], ["01700000004", "সুমন (রাইডার)", "rider"], ["01700000005", "নাজমা (সাপোর্ট)", "support"], ["01700000006", "হিসাবরক্ষক", "accountant"]] as const).map(([phone, name, role]) => ({ phone, name, role, notif: { push: false, reminder: false, promo: false }, failStreak: 0, createdAt: now }));
  const custs = ["আয়েশা সিদ্দিকা", "তানভীর হাসান", "মিতা রহমান", "ফারহান কবির", "সাবিনা ইয়াসমিন", "রাশেদুল ইসলাম", "নুসরাত জাহান", "মাহমুদ হোসেন", "শামীমা আক্তার", "কামরুল হাসান"];
  const users: User[] = [...staff, ...custs.map((name, i) => ({ phone: `0171111${String(1000 + i)}`, name, notif: { push: false, reminder: i % 2 === 0, promo: false }, failStreak: 0, createdAt: now - 20 * 864e5 }))];
  const lines = ["বাড়ি ১২, রোড ৫, ৩য় তলা", "ফ্ল্যাট ৪বি, রোড ২৭", "হাউজ ৭৮, ব্লক সি", "বাসা ৩৩, লেন ৪, ২য় তলা", "বাড়ি ৯, রোড ১১"];
  const landmarks = ["মসজিদের পাশের গলি, সবুজ গেট", "স্কুলের উল্টো দিকে", "ফার্মেসির পাশে, লিফট আছে", "দারোয়ানের কাছে দিন", "নীল রঙের বিল্ডিং"];
  const addresses: Address[] = users.filter((u) => !u.role).map((u, i) => ({ id: "ad" + i, phone: u.phone, label: "বাসা", areaId: areas[i % 7].id, line: lines[i % 5], landmark: landmarks[i % 5], note: "", contactPhone: u.phone }));

  const R = rng(42);
  const today = todayISO();
  const orders: Order[] = [];
  let counter = 1000;
  const slotLabels = defaultSettings.slots.map((s) => [s.id, s.label] as const);
  const mk = (dayOffset: number, ui: number): Order => {
    const u = users.filter((x) => !x.role)[ui];
    const a = addresses.find((x) => x.phone === u.phone)!;
    const area = areas.find((x) => x.id === a.areaId)!;
    const n = 3 + Math.floor(R() * 4);
    const picked = [...products].sort(() => R() - 0.5).slice(0, n);
    const items: OrderItem[] = picked.map((p) => ({ productId: p.id, name: p.bn, unit: p.unit, qty: p.step < 1 ? 1 : 1 + Math.floor(R() * 2), orderPrice: p.price, status: "ok" }));
    const subtotal = items.reduce((s, i) => s + i.orderPrice * i.qty, 0);
    const [slotId, slotLabel] = slotLabels[Math.floor(R() * 2)];
    const deliveryDate = addDays(today, dayOffset);
    const o: Order = {
      id: "AR-" + ++counter, idem: "seed" + counter, userPhone: u.phone, userName: u.name, status: "placed", deliveryDate, slotId, slotLabel,
      addr: { areaId: area.id, areaName: area.bn, line: a.line, landmark: a.landmark, note: "", phone: u.phone },
      payMethod: R() > 0.45 ? "cash" : "bkash", payStatus: "pending", items, deliveryCharge: area.charge, subtotalEst: subtotal, totalEst: subtotal + area.charge,
      createdAt: new Date(deliveryDate + "T00:00:00Z").getTime() - 36e5 * 8 - Math.floor(R() * 36e5 * 5), reminder: u.notif.reminder, history: [{ at: now, by: "সিস্টেম", text: "অর্ডার গৃহীত" }],
    };
    return o;
  };
  for (let d = -10; d <= 1; d++) {
    if (new Date(addDays(today, d) + "T00:00:00Z").getUTCDay() === 5) continue;
    const count = d === 1 ? 6 : d === 0 ? 7 : 3 + Math.floor(R() * 4);
    const order = [...Array(10).keys()].sort(() => R() - 0.5).slice(0, count);
    for (const ui of order) {
      const o = mk(d, ui);
      if (d < 0) {
        const r = R();
        if (r < 0.07) { o.status = "cancelled"; o.cancelReason = ["ভুল অর্ডার", "পরিবর্তন", "বাসা থাকবে না"][Math.floor(R() * 3)]; o.cancelledBy = "user"; }
        else if (r < 0.1) { o.status = "failed"; o.failReason = "কেউ নেই"; o.payStatus = "failed"; }
        else {
          o.status = "delivered"; o.riderPhone = "01700000004"; o.payStatus = o.payMethod === "cash" ? "paid_cash" : "paid_bkash";
          o.items.forEach((i) => { i.actualPrice = Math.max(1, i.orderPrice + Math.round((R() - 0.4) * 6)); i.packedQty = i.qty; });
          o.finalTotal = o.items.reduce((s, i) => s + (i.actualPrice ?? i.orderPrice) * i.qty, 0) + o.deliveryCharge;
        }
      } else if (d === 0) {
        const r = R();
        o.status = r < 0.35 ? "out" : r < 0.7 ? "packing" : "sourcing"; o.packed = o.status === "out";
        if (o.status === "out") { o.riderPhone = "01700000004"; o.items.forEach((i) => { i.actualPrice = i.orderPrice; i.packedQty = i.qty; }); }
      }
      orders.push(o);
    }
  }
  const prices = products.map((p) => ({ id: "pe_" + p.id, productId: p.id, price: p.price, at: now - 3 * 36e5, by: "ক্রয়কারী" }));
  return {
    v: 1, settings: structuredClone(defaultSettings), users, addresses, areas, products, prices, baskets, orders, complaints: [], leads: [
      { id: "l1", kind: "area", contact: "01811112222", areaName: "উত্তরা", consent: true, at: now - 864e5 }, { id: "l2", kind: "area", contact: "tania@example.com", areaName: "মিরপুর", consent: true, at: now - 2 * 864e5 }, { id: "l3", kind: "area", contact: "01922223333", areaName: "মিরপুর", consent: true, at: now - 3 * 864e5 },
    ], notifs: [], audits: [], events: [], procure: {}, stockLogs: [], otps: {}, counter, device: { cart: {}, snap: {}, areaId: "", phone: "", staffPhone: "" }, reminded: {},
  };
}
