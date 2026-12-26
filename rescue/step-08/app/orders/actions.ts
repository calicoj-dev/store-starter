"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { findPayments } from "@/lib/payments";
import { createClient } from "@/lib/supabase/server";

const MESSAGES: Record<string, string> = {
  PERMISSION: "Only the owner can move orders.",
  NOT_ALLOWED: "That order already changed. Look at how it is now.",
};

export async function moveOrder(form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("move_order", { p_id: String(form.get("id")), p_status: String(form.get("status")) });
  revalidatePath("/orders");
  redirect("/orders" + (error ? `?error=${encodeURIComponent(MESSAGES[error.message] ?? error.message)}` : ""));
}

// The customer paid and did not come back to the store: we ask Wompi about that order.
export async function askTheBank(form: FormData) {
  const supabase = await createClient();
  // Only the owner can read the table, so nobody else gets past here.
  const { data } = await supabase.from("orders").select("reference").eq("id", String(form.get("id"))).maybeSingle();
  if (!data) redirect(`/orders?error=${encodeURIComponent("Ese order existing no existe.")}`);
  const r = await findPayments(data.reference);
  revalidatePath("/orders");
  if ("error" in r) redirect(`/orders?error=${encodeURIComponent(r.error)}`);
  redirect(`/orders?done=${encodeURIComponent(r.count ? "Done: what Wompi said is now saved." : "Wompi says nobody has tried to pay for that order.")}`);
}
