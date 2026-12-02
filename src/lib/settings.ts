export type Slot = { id: string; label: string; active: boolean; areaIds: string[] };
export type EventKey = "order_placed" | "out_for_delivery" | "delivered" | "price_changed" | "cutoff_soon" | "cutoff_passed" | "cooking" | "delay";
export const EVENT_LABEL: Record<EventKey, string> = {
  order_placed: "অর্ডার গৃহীত", out_for_delivery: "পথে", delivered: "পৌঁছেছে", price_changed: "দাম বদলেছে", cutoff_soon: "cut-off ১ ঘণ্টা বাকি", cutoff_passed: "cut-off পার", cooking: "রান্নার সময়ের রিমাইন্ডার", delay: "দেরি হতে পারে",
};
export type Settings = {
  orderMode: "preorder" | "stock";
  outOfStockPolicy: "cancel" | "partial" | "ask" | "auto";
  cutoff: string; marketStart: string; marketEnd: string; dailyCapacity: number;
  minOrder: number; defaultDeliveryCharge: number;
  offWeekdays: number[]; holidays: { date: string; label: string }[];
  slots: Slot[]; areaSlots: boolean;
  payments: { cash: boolean; bkash: boolean; nagad: boolean; card: boolean };
  bkashMode: "personal" | "api"; bkashNumber: string; roundTotal: boolean; firstOrderLimit: number;
  channels: { push: boolean; onsite: boolean; calendar: boolean; whatsapp: boolean; sms: boolean };
  templates: Record<EventKey, string>; reminderTime: string; cookTime: string; promoPerDay: number;
  priceNotify: boolean; priceWarnMultiple: number;
  complaintWindowMin: number; refundMethods: { refund: boolean; adjust: boolean };
  failedConfirmThreshold: number; otpResendLimit: number; otpExpirySec: number; cartPriceLabel: string;
  numerals: "bn" | "en";
  delayBanner: { on: boolean; text: string };
  supportPhone: string; supportWhatsapp: string;
  features: { leadCapture: boolean; baskets: boolean; repeatOrder: boolean; calendarButton: boolean; mapPin: boolean; profitReport: boolean };
};
export const defaultSettings: Settings = {
  orderMode: "preorder", outOfStockPolicy: "partial",
  cutoff: "23:00", marketStart: "07:00", marketEnd: "10:00", dailyCapacity: 300,
  minOrder: 50, defaultDeliveryCharge: 0,
  offWeekdays: [5], holidays: [],
  slots: [
    { id: "s1", label: "সকাল ৭টা – ৯টা", active: true, areaIds: [] },
    { id: "s2", label: "সকাল ৯টা – ১১টা", active: true, areaIds: [] },
  ],
  areaSlots: false,
  payments: { cash: true, bkash: true, nagad: false, card: false },
  bkashMode: "personal", bkashNumber: "01700000000", roundTotal: true, firstOrderLimit: 0,
  channels: { push: true, onsite: true, calendar: true, whatsapp: false, sms: false },
  templates: {
    order_placed: "আপনার অর্ডার #{order} গৃহীত হয়েছে। {date}, {slot}-এ পাবেন।",
    out_for_delivery: "আপনার সবজি পথে আছে। রাইডার {rider} ({riderPhone})।",
    delivered: "অর্ডার #{order} পৌঁছেছে। ধন্যবাদ!",
    price_changed: "দাম বদলেছে: {items}। আনুমানিক মোট {diff}।",
    cutoff_soon: "আজকের অর্ডার নিতে আর ১ ঘণ্টা বাকি ({cutoff})। কাল সকালে সবজি পেতে এখনই অর্ডার করুন।",
    cutoff_passed: "আজকের অর্ডার বন্ধ হয়ে গেছে। {date} সকালের জন্য অর্ডার করুন।",
    cooking: "রান্নার আগে আগামীকালের সবজি ঠিক করে নিন — আজ রাত {cutoff}-এর মধ্যে অর্ডার করুন।",
    delay: "বৃষ্টি/যানজটের কারণে ডেলিভারি দেরি হতে পারে। অসুবিধার জন্য দুঃখিত।",
  },
  reminderTime: "18:00", cookTime: "17:30", promoPerDay: 2,
  priceNotify: true, priceWarnMultiple: 2,
  complaintWindowMin: 60, refundMethods: { refund: true, adjust: true },
  failedConfirmThreshold: 2, otpResendLimit: 3, otpExpirySec: 120, cartPriceLabel: "আনুমানিক",
  numerals: "bn",
  delayBanner: { on: false, text: "বৃষ্টির কারণে আজ ডেলিভারিতে দেরি হতে পারে।" },
  supportPhone: "01700000000", supportWhatsapp: "",
  features: { leadCapture: true, baskets: true, repeatOrder: true, calendarButton: true, mapPin: false, profitReport: false },
};
