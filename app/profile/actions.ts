"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveProfile(form: FormData) {
  const name = String(form.get("name") ?? "").trim();
  if (!name) redirect(`/profile?error=${encodeURIComponent("Write your name.")}`);
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/sign-in");
  const { error } = await supabase.from("profiles").update({ name }).eq("id", data.user.id);
  if (error) redirect(`/profile?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect("/profile?saved=1");
}
