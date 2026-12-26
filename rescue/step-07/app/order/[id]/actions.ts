"use server";

import { redirect } from "next/navigation";
import { publicLink } from "@/lib/link";
import { createClient } from "@/lib/supabase/server";
import { keysComplete, paymentLink } from "@/lib/wompi";

// Takes the customer to pay. The total comes from the saved order, not from the form.
export async function pay(form: FormData) {
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const [{ data: order }, { data: mode }] = await Promise.all([supabase.rpc("see_order", { p_id: id }), supabase.rpc("payment_mode")]);
  if (!order || order.status !== "pending" || order.expired) redirect(`/order/${id}`);
  if (mode !== "wompi") redirect(`/bank/${id}`);
  if (!keysComplete()) redirect(`/order/${id}?error=${encodeURIComponent("The store can't take payments now. Tell the owner.")}`);
  redirect(paymentLink({ reference: order.reference, total: order.total, expiresAt: order.expires_at, returnTo: `${await publicLink()}/order/${id}` }));
}
