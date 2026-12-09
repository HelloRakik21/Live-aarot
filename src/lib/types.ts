export type Role = "owner" | "procurement" | "manager" | "rider" | "support" | "accountant";
export const ROLE_LABEL: Record<Role, string> = { owner: "মালিক", procurement: "ক্রয়কারী", manager: "প্যাকিং/ডেলিভারি ম্যানেজার", rider: "রাইডার", support: "সাপোর্ট", accountant: "হিসাবরক্ষক" };

export type User = { phone: string; name: string; avatar?: string; whatsapp?: string; role?: Role; notif: { push: boolean; reminder: boolean; promo: boolean }; failStreak: number; createdAt: number };
export type Address = { id: string; phone: string; label: string; areaId: string; line: string; landmark: string; note: string; contactPhone: string };
export type Area = { id: string; bn: string; en: string; aliases: string[]; active: boolean; charge: number };
export type CategoryId = string;
export type Category = { id: string; bn: string; en: string; order: number; active: boolean };
export const CATEGORIES: { id: CategoryId; bn: string }[] = [
  { id: "essential", bn: "নিত্যপ্রয়োজনীয়" }, { id: "leafy", bn: "পাতার সবজি" }, { id: "fruit", bn: "ফল-মূল" }, { id: "seasonal", bn: "মৌসুমি" }, { id: "spice", bn: "মসলা-পেঁয়াজ-রসুন" },
];
export type Product = {
  id: string; bn: string; en: string; synonyms: string[]; category: CategoryId; unit: string; step: number; price: number; prevPrice: number;
  priceAt: number; priceBy: string; active: boolean; tags: string[]; stock?: number;
  /** Photo uploaded in the admin (data URL). Otherwise src/assets/products/<id>.jpg is used. */ image?: string;
  /** The usual price while an offer runs: shown struck through. The selling price is `price`. */ regularPrice?: number;
  /** Last day of the offer (YYYY-MM-DD); after it the price goes back to regularPrice. */ offerEnds?: string;
  /** Listing order: smaller comes first. */ priority?: number;
  /** First add-to-cart quantity (defaults to step). */ minQty?: number;
};
export type PriceEntry = { id: string; productId: string; price: number; at: number; by: string };
export type Basket = { id: string; bn: string; desc: string; items: { productId: string; qty: number }[]; active: boolean; editable: boolean };

export type OrderStatus = "placed" | "locked" | "sourcing" | "packing" | "out" | "delivered" | "cancelled" | "partial" | "failed" | "refund_processing" | "refunded";
export type PayStatus = "pending" | "paid_cash" | "paid_bkash" | "paid_nagad" | "failed" | "refunded";
export type ItemStatus = "ok" | "cancelled" | "unavailable" | "partial";
export type OrderItem = { productId: string; name: string; unit: string; qty: number; packedQty?: number; orderPrice: number; actualPrice?: number; status: ItemStatus };
export type Order = {
  id: string; idem: string; userPhone: string; userName: string; status: OrderStatus; deliveryDate: string; slotId: string; slotLabel: string;
  addr: { areaId: string; areaName: string; line: string; landmark: string; note: string; phone: string };
  payMethod: string; payStatus: PayStatus; items: OrderItem[]; deliveryCharge: number; subtotalEst: number; totalEst: number; finalTotal?: number;
  riderPhone?: string; createdAt: number; cancelReason?: string; cancelledBy?: "user" | "admin"; failReason?: string; confirmCall?: "pending" | "done";
  /** Coupon code used and the ৳ it took off the subtotal. */ coupon?: string; discount?: number; /** Customer note for the order. */ note?: string;
  reminder: boolean; packed?: boolean; deliveredAt?: number; cashReceived?: number;
  /** Rider is at the door; customer can now pay in the app. */ arrivedAt?: number;
  /** Customer's rating (1 = bad … 4 = great) after the payment was cleared; `feedbackSkipped` stops the popup from coming back. */ feedback?: { rating: 1 | 2 | 3 | 4; text?: string; at: number }; feedbackSkipped?: boolean;
  /** What the customer chose / sent at the door; the rider clears it. */ payClaim?: { method: "cash" | "bkash" | "nagad"; txn?: string; at: number }; history: { at: number; by: string; text: string }[];
};
export type Complaint = {
  id: string; orderId: string; userPhone: string; productId: string; productName: string; reason: string; note: string; hasPhoto: boolean;
  status: "open" | "refund_requested" | "approved" | "refunded" | "rejected" | "adjusted"; resolution: "refund" | "adjust"; amount: number; createdAt: number; txn?: string;
};
export type Lead = { id: string; kind: "area" | "restock"; contact: string; areaName: string; consent: boolean; at: number; note?: string };
export type NotifLog = { id: string; phone: string; channel: string; event: string; text: string; at: number; status: string; read: boolean; dismissed?: boolean };
export type AuditLog = { id: string; at: number; by: string; action: string; target: string; before: string; after: string };
export type EventLog = { name: string; at: number; phone?: string; meta?: string };
export type Procure = { bought: boolean; actual?: number; notFound?: boolean };
export type StockLog = { id: string; at: number; productId: string; kind: "count" | "waste"; qty: number; by: string };
export type Otp = { phone: string; code: string; expires: number; sent: number; windowStart: number; blockedUntil: number; tries: number };

import type { Settings } from "./settings";
export type Device = { cart: Record<string, number>; snap: Record<string, number>; areaId: string; phone: string; staffPhone: string };
export type Db = {
  v: number; settings: Settings; users: User[]; addresses: Address[]; areas: Area[]; products: Product[]; prices: PriceEntry[]; baskets: Basket[];
  orders: Order[]; complaints: Complaint[]; leads: Lead[]; notifs: NotifLog[]; audits: AuditLog[]; events: EventLog[]; procure: Record<string, Procure>;
  stockLogs: StockLog[]; otps: Record<string, Otp>; counter: number; device: Device; reminded: Record<string, boolean>;
};
