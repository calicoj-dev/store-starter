"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveCart, readCart, MAXIMUM } from "@/lib/cart";
import { tableMissing } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

const MESSAGES: Record<string, string> = {
  EMPTY: "Your cart is empty.",
  DETAILS: "Check your name, your phone and your address.",
  PRODUCT: "A product is no longer in the store. Check your cart.",
  PRICE: "A price changed while you were buying. Look at the new total and confirm again.",
  SOLD_OUT: "There are not that many units left. Check your cart.",
  TOO_MANY: "There are too many unpaid orders. Pay one or wait half an hour.",
};

export async function add(form: FormData) {
  const id = String(form.get("id") ?? "");
  const cart = await readCart();
  await saveCart({ ...cart, [id]: Math.min((cart[id] ?? 0) + 1, MAXIMUM) });
  revalidatePath("/", "layout");
}

export async function changeQuantity(form: FormData) {
  const id = String(form.get("id") ?? "");
  const quantity = Math.min(Math.trunc(Number(form.get("quantity"))) || 0, MAXIMUM);
  const { [id]: _, ...rest } = await readCart();
  await saveCart(quantity > 0 ? { ...rest, [id]: quantity } : rest);
  revalidatePath("/", "layout");
  redirect("/cart");
}

// The price never travels: the database looks it up. The total the customer saw is sent only to compare.
export async function placeOrder(form: FormData) {
  const text = (field: string) => String(form.get(field) ?? "").trim();
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_order", {
    p_lines: await readCart(),
    p_total: Number(text("total")),
    p_name: text("name"),
    p_phone: text("phone"),
    p_address: text("address"),
    p_note: text("note"),
  });
  if (error) {
    const message = tableMissing(error) ? "Run 02_orders.sql in Supabase first." : (MESSAGES[error.message] ?? error.message);
    redirect(`/cart?error=${encodeURIComponent(message)}`);
  }
  await saveCart({});
  redirect(`/order/${id}`);
}
