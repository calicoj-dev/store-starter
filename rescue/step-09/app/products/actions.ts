"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

const text = (f: FormData, field: string) => String(f.get(field) ?? "").trim();

export async function saveProduct(form: FormData): Promise<{ error?: string }> {
  const id = text(form, "id");
  const name = text(form, "name");
  const price = readMoney(text(form, "price"));
  if (name.length < 2) return { error: "Write the product's name." };
  if (price === null || price < 2000 || price > 20_000_000) return { error: "The price goes from $2,000 to $20,000,000. Example: 25,000" };
  const values: Record<string, unknown> = { name, price, description: text(form, "description").slice(0, 300) };
  if (form.has("stock")) {
    const howMany = text(form, "stock");
    if (howMany && !/^\d{1,5}$/.test(howMany)) return { error: "Write how many units you have, or leave it empty." };
    values.stock = howMany ? Number(howMany) : null;
  }

  const supabase = await createClient();
  const photo = form.get("photo");
  let fresh = "";
  if (photo instanceof File && photo.size > 0) {
    fresh = `${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("products").upload(fresh, photo, { contentType: "image/jpeg" });
    if (error) return { error: `The photo could not be saved: ${error.message}` };
    values.photo = fresh;
  }

  const { data: before } = id && fresh ? await supabase.from("products").select("photo").eq("id", id).maybeSingle() : { data: null };
  const table = supabase.from("products");
  const { data, error } = await (id ? table.update(values).eq("id", id) : table.insert(values)).select("id");
  if (error || !data?.length) {
    if (fresh) await supabase.storage.from("products").remove([fresh]);
    if (error?.code === "PGRST204") return { error: "Run 04_stock.sql in Supabase first." };
    return { error: error?.message ?? "It was not saved. Sign in with the owner's account." };
  }
  await removePhoto(before?.photo);
  revalidatePath("/", "layout");
  return {};
}

// The sample photos come with the app and are not deleted.
async function removePhoto(photo: string | undefined) {
  if (photo && !photo.startsWith("/")) await (await createClient()).storage.from("products").remove([photo]);
}

const back = (error?: string | null) => redirect("/products" + (error ? `?error=${encodeURIComponent(error)}` : ""));

export async function showProduct(form: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").update({ visible: form.get("visible") === "yes" }).eq("id", text(form, "id")).select("id");
  revalidatePath("/", "layout");
  back(error?.message ?? (data?.length ? null : "That product no longer exists."));
}

export async function deleteProduct(form: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").delete().eq("id", text(form, "id")).select("photo");
  await removePhoto(data?.[0]?.photo);
  revalidatePath("/", "layout");
  back(error?.message ?? (data?.length ? null : "That product no longer exists."));
}

const SAMPLES = [
  { name: "Clay mug", description: "For your morning coffee. It holds a quarter of a liter.", price: 28000, photo: "/samples/mug.svg" },
  { name: "Woven bag", description: "Woven by hand, with lining and a pocket.", price: 85000, photo: "/samples/bag.svg" },
  { name: "Coffee candle", description: "It smells like fresh coffee. It lasts 30 hours.", price: 22000, photo: "/samples/candle.svg" },
  { name: "Small planter", description: "With a succulent that hardly needs water.", price: 35000, photo: "/samples/planter.svg" },
];

export async function bringSamples() {
  const supabase = await createClient();
  const { error } = await supabase.from("products").insert(SAMPLES);
  revalidatePath("/", "layout");
  back(error?.message);
}
