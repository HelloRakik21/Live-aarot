import { CircleCheck, CircleDashed, CircleX, Clock5, Lock, Package, ScanSearch, Send, Truck, TriangleAlert, Undo2, type LucideIcon } from "lucide-react";
import type { Complaint, Order, OrderStatus, PayStatus } from "@/lib/types";
import { PAY_LABEL, STATUS_LABEL, USER_STATUS_LABEL, effStatus } from "@/lib/rules";
import { useDb } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CHIP_BASE as base, TONE as T } from "@/lib/tones";

type Look = { tone: string; Icon: LucideIcon; spin?: boolean };
const look: Record<OrderStatus, Look> = {
  placed: { tone: T.indigo, Icon: Send },
  locked: { tone: T.neutral, Icon: Lock },
  sourcing: { tone: T.violet, Icon: ScanSearch },
  packing: { tone: T.amber, Icon: Package },
  out: { tone: T.sky, Icon: Truck },
  delivered: { tone: T.emerald, Icon: CircleCheck },
  cancelled: { tone: T.neutral, Icon: CircleX },
  partial: { tone: T.amber, Icon: TriangleAlert },
  failed: { tone: T.rose, Icon: CircleX },
  refund_processing: { tone: T.sky, Icon: CircleDashed, spin: true },
  refunded: { tone: T.neutral, Icon: Undo2 },
};
const payLook: Record<PayStatus, Look> = {
  pending: { tone: T.amber, Icon: Clock5 },
  failed: { tone: T.rose, Icon: CircleX },
  refunded: { tone: T.neutral, Icon: Undo2 },
} as Record<PayStatus, Look>;
const paid: Look = { tone: T.emerald, Icon: CircleCheck };

function Chip({ l, children, quiet }: { l: Look; children: React.ReactNode; quiet?: boolean }) {
  return (
    <span className={cn(base, quiet ? T.neutral : l.tone)}>
      <l.Icon size={14} strokeWidth={2.25} aria-hidden className={cn("shrink-0", l.spin && "animate-spin [animation-duration:3s] motion-reduce:animate-none")} />
      {children}
    </span>
  );
}

export function StatusBadge({ order, forUser, quiet }: { order: Order; forUser?: boolean; quiet?: boolean }) {
  const s = useDb().settings;
  const st = effStatus(order, s);
  return <Chip l={look[st]} quiet={quiet && st === "delivered"}>{(forUser && USER_STATUS_LABEL[st]) || STATUS_LABEL[st]}</Chip>;
}
export function PayBadge({ status, quiet }: { status: PayStatus; quiet?: boolean }) {
  return <Chip l={payLook[status] ?? paid} quiet={quiet && !payLook[status]}>{PAY_LABEL[status]}</Chip>;
}

/** Order-status chip from a raw status key (no Order object needed), e.g. dashboard counts. */
export function OrderChip({ status, children }: { status: OrderStatus; children: React.ReactNode }) {
  return <Chip l={look[status]}>{children}</Chip>;
}

const complaintLook: Record<Complaint["status"], Look> = {
  open: { tone: T.indigo, Icon: Send },
  refund_requested: { tone: T.violet, Icon: ScanSearch },
  approved: { tone: T.sky, Icon: CircleDashed },
  refunded: { tone: T.emerald, Icon: CircleCheck },
  adjusted: { tone: T.emerald, Icon: CircleCheck },
  rejected: { tone: T.neutral, Icon: CircleX },
};
export function ComplaintBadge({ status, children, className }: { status: Complaint["status"]; children: React.ReactNode; className?: string }) {
  const l = complaintLook[status];
  return <span className={cn(base, l.tone, className)}><l.Icon size={14} strokeWidth={2.25} aria-hidden className="shrink-0" />{children}</span>;
}
