import type { Role } from "./types";
export type Perm = "dashboard" | "prices" | "products" | "procurement" | "packing" | "orders" | "complaints" | "refundApprove" | "settings" | "areas" | "leads" | "reports" | "staff" | "stock" | "rider" | "social";
const MAP: Record<Perm, Role[]> = {
  dashboard: ["manager", "procurement", "support", "accountant"], prices: ["procurement"], products: [], procurement: ["procurement"], packing: ["manager"],
  orders: ["manager", "support"], complaints: ["support", "accountant"], refundApprove: [], settings: [], areas: [], leads: ["manager"], reports: ["accountant", "manager"],
  staff: [], stock: ["procurement", "manager"], rider: ["rider"], social: ["manager"],
};
export const can = (role: Role | undefined, p: Perm) => !!role && (role === "owner" || MAP[p].includes(role));
