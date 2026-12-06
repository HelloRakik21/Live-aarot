import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { CartPanel } from "@/components/CartPanel";
export default function Cart() {
  return <main className="mx-auto max-w-xl px-4 py-8"><Breadcrumbs className="mb-4" items={[{ label: "কার্ট" }]} /><Card><CardContent className="flex flex-col gap-4"><CardTitle>আপনার কার্ট</CardTitle><CartPanel /></CardContent></Card></main>;
}
