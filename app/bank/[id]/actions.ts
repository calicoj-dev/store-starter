"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const MESSAGES: Record<string, string> = {
  PERMISSION: "The practice bank is closed: this store already takes payments with Wompi.",
  EXPIRED: "This order can no longer be paid.",
};

export async function answer(form: FormData) {
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_practice", { p_order: id, p_approve: form.get("approve") === "yes" });
  redirect(`/order/${id}` + (error ? `?error=${encodeURIComponent(MESSAGES[error.message] ?? error.message)}` : ""));
}
