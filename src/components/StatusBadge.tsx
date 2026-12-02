import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus, PayStatus } from "@/lib/types";
import { PAY_LABEL, STATUS_LABEL, USER_STATUS_LABEL, effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";

const tone: Record<OrderStatus, "default" | "organic" | "sale" | "muted" | "warning"> = {
  placed: "warning", locked: "muted", sourcing: "default", packing: "default", out: "default", delivered: "organic", cancelled: "muted", partial: "warning", failed: "sale", refund_processing: "warning", refunded: "muted",
};
export function StatusBadge({ order, forUser }: { order: Order; forUser?: boolean }) {
  const s = useDb().settings;
  const st = effStatus(order, s);
  return <Badge variant={tone[st]}>{(forUser && USER_STATUS_LABEL[st]) || STATUS_LABEL[st]}</Badge>;
}
export function PayBadge({ status }: { status: PayStatus }) {
  return <Badge variant={status === "pending" ? "warning" : status === "failed" ? "sale" : status === "refunded" ? "muted" : "organic"}>{PAY_LABEL[status]}</Badge>;
}
