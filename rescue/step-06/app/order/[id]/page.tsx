import Link from "next/link";
import { ConnectSupabaseNotice } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

type Order = { id: string; number: number; total: number; status: string; expired: boolean; lines: { name: string; price: number; quantity: number }[] };

// The customer's order. It opens with a link only the customer has.
export default async function SeeOrder({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const { id } = await params;
  const { data } = await (await createClient()).rpc("see_order", { p_id: id });
  const order = data as Order | null;
  if (!order) return <p className="card mx-auto max-w-xl text-lg">We did not find that order. Check the link.</p>;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <p className="text-stone-600">Order {order.number}</p>
        <h1 className="mt-1 text-3xl font-bold text-primary">{order.expired ? "This order expired" : "Payment pending"}</h1>
        <p className="mt-2 text-lg text-stone-700">{order.expired ? "More than half an hour went by without payment. Place another order." : "We got your order. Very soon you will be able to pay for it here."}</p>
      </div>
      <ul className="card divide-y divide-stone-200 py-0">
        {order.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-4 py-3"><span className="min-w-0 break-words">{l.quantity} × {l.name}</span><span>{showMoney(l.price * l.quantity)}</span></li>
        ))}
        <li className="flex justify-between py-4 text-xl font-bold"><span>Total</span><span>{showMoney(order.total)}</span></li>
      </ul>
      <Link href="/" className="button-light">Back to the store</Link>
    </div>
  );
}
