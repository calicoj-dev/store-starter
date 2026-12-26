import Link from "next/link";
import { KeepFresh } from "@/components/keep-fresh";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice, CreateTableNotice } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { tableMissing } from "@/lib/errors";
import { confirmPayment } from "@/lib/payments";
import { createClient } from "@/lib/supabase/server";
import { pay } from "./actions";

type Order = { id: string; number: number; total: number; status: string; expired: boolean; lines: { name: string; price: number; quantity: number }[] };

const STATUSES: Record<string, { title: string; text: string }> = {
  paid: { title: "Payment received", text: "We are getting your order ready." },
  sent: { title: "Your order is on its way", text: "It has left for your address." },
  delivered: { title: "Order delivered", text: "Thank you for buying." },
  cancelled: { title: "Order cancelled", text: "This order can no longer be paid." },
};

// The customer's order. It opens with a link only the customer has.
export default async function SeeOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ id?: string | string[]; error?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const { id } = await params;
  const { id: code, error } = await searchParams;
  const supabase = await createClient();
  const read = async () => (await supabase.rpc("see_order", { p_id: id })).data as Order | null;

  let order = await read();
  const { data: mode, error: failure } = await supabase.rpc("payment_mode");
  if (order && tableMissing(failure)) return <CreateTableNotice table="payments" file="03_payments.sql" />;
  if (!order) return <p className="card mx-auto max-w-xl text-lg">We did not find that order. Check the link.</p>;

  // The customer came back from Wompi with their payment's code. The link proves nothing: we ask Wompi.
  if (mode === "wompi" && order.status === "pending" && typeof code === "string") {
    await confirmPayment(code);
    order = (await read()) ?? order;
  }
  const { data: payment } = await supabase.rpc("see_payment", { p_order: id });
  const waiting = order.status === "pending" && payment === "pending";
  const status = STATUSES[order.status];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {order.status !== "delivered" && order.status !== "cancelled" && <KeepFresh />}
      <div>
        <p className="text-stone-600">Order {order.number}</p>
        <h1 className="mt-1 text-3xl font-bold text-primary">{status?.title ?? (waiting ? "The bank is confirming" : order.expired ? "This order expired" : "Payment pending")}</h1>
        <p className="mt-2 text-lg text-stone-700">{status?.text ?? (waiting ? "It can take a few minutes. Leave this page open and don't pay again." : order.expired ? "More than half an hour went by without payment. Place another order." : "You have half an hour to pay for it.")}</p>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {order.status === "pending" && (payment === "declined" || payment === "error") && <p className="error" role="alert">The bank did not approve that payment. It did not charge you. You can try again.</p>}

      <ul className="card divide-y divide-stone-200 py-0">
        {order.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-4 py-3"><span className="min-w-0 break-words">{l.quantity} × {l.name}</span><span>{showMoney(l.price * l.quantity)}</span></li>
        ))}
        <li className="flex justify-between py-4 text-xl font-bold"><span>Total</span><span>{showMoney(order.total)}</span></li>
      </ul>

      {order.status === "pending" && !waiting && !order.expired && (
        <form action={pay} className="space-y-2">
          <input type="hidden" name="id" value={order.id} />
          <SubmitButton sending="Opening the payment…" className="button w-full py-4 text-lg">Pay {showMoney(order.total)}</SubmitButton>
          <p className="text-center text-sm text-stone-600">{mode === "wompi" ? "You pay on Wompi's page. This store never sees your card details." : "It opens the practice bank. No money moves."}</p>
        </form>
      )}
      {(order.expired || order.status === "cancelled") && !status?.title.startsWith("Payment") && <Link href="/" className="button-light">Back to the store</Link>}
      <p className="text-sm text-stone-600">Keep this page's link: here you see how your order is going.</p>
    </div>
  );
}
