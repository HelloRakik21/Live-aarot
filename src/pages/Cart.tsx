import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { CartPanel } from "@/components/CartPanel";
export default function Cart() {
  return <main className="mx-auto max-w-xl px-4 py-8"><Card><CardContent className="flex flex-col gap-4"><CardTitle>আপনার কার্ট</CardTitle><CartPanel /></CardContent></Card></main>;
}
