import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AddressDialog } from "@/components/AddressDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteAddress } from "@/lib/actions";
import type { Address } from "@/lib/types";

/** Edit + delete (with confirmation) buttons for one saved address. Safe to place inside a clickable row. */
export function AddressActions({ a, onDeleted }: { a: Address; onDeleted?: () => void }) {
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); fn(); };
  return (
    <>
      <Button type="button" size="icon" variant="ghost" aria-label="ঠিকানা সম্পাদনা" className="size-10 text-foreground/70 hover:text-foreground" onClick={stop(() => setEdit(true))}><Pencil size={18} /></Button>
      <Button type="button" size="icon" variant="ghost" aria-label="ঠিকানা মুছুন" className="size-10 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={stop(() => setDel(true))}><Trash2 size={18} /></Button>
      <AddressDialog open={edit} onOpenChange={setEdit} initial={a} onSaved={() => { setEdit(false); toast.success("ঠিকানা সংরক্ষিত"); }} />
      <Dialog open={del} onOpenChange={setDel}>
        <DialogContent className="max-w-md" onClick={(e) => e.stopPropagation()}>
          <DialogHeader><DialogTitle>ঠিকানাটি মুছবেন?</DialogTitle><DialogDescription>{a.label} · {a.line}। আগের অর্ডারে কোনো প্রভাব পড়বে না।</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="ghost" onClick={() => setDel(false)}>না, থাক</Button>
            <Button variant="destructive" onClick={() => { deleteAddress(a.id); setDel(false); onDeleted?.(); toast.success("ঠিকানা মুছে ফেলা হয়েছে"); }}>মুছুন</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
