import type { Order, OrderStatus, PayStatus } from "@/lib/types";
import { PAY_LABEL, STATUS_LABEL, USER_STATUS_LABEL, effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { cn } from "@/lib/utils";

const base = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold";
const T = {
  blue: "bg-soft-blue text-blue-ink",
  violet: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  teal: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200",
  amber: "bg-soft-amber text-amber-ink",
  green: "bg-soft-green text-success",
  red: "bg-error-soft text-destructive",
  gray: "bg-muted text-muted-foreground",
};

const tone: Record<OrderStatus, string> = {
  placed: T.blue, locked: T.gray, sourcing: T.violet, packing: T.amber, out: T.teal, delivered: T.green, cancelled: T.gray, partial: T.amber, failed: T.red, refund_processing: T.amber, refunded: T.gray,
};
export function StatusBadge({ order, forUser }: { order: Order; forUser?: boolean }) {
  const s = useDb().settings;
  const st = effStatus(order, s);
  return <span className={cn(base, tone[st])}>{(forUser && USER_STATUS_LABEL[st]) || STATUS_LABEL[st]}</span>;
}
export function PayBadge({ status }: { status: PayStatus }) {
  return <span className={cn(base, status === "pending" ? T.amber : status === "failed" ? T.red : status === "refunded" ? T.gray : T.green)}>{PAY_LABEL[status]}</span>;
}
