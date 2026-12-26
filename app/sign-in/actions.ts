"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Turns Supabase's most common errors into clear messages.
function message(error: { message: string }): string {
  const m = error.message.toLowerCase();
  if (m.includes("invalid login")) return "Wrong email or password.";
  if (m.includes("already registered")) return 'That email already has an account. Use "Sign in".';
  if (m.includes("not confirmed")) return "The email is not confirmed. In Supabase, turn off “Confirm email”.";
  if (m.includes("password")) return "The password needs at least 6 characters.";
  return error.message;
}

const text = (form: FormData, field: string) => String(form.get(field) ?? "").trim();

export async function signIn(form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
  });
  if (error) redirect(`/sign-in?error=${encodeURIComponent(message(error))}`);
  redirect("/profile");
}

export async function signUp(form: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
    options: { data: { name: text(form, "name") } },
  });
  if (error) redirect(`/sign-up?error=${encodeURIComponent(message(error))}`);
  if (!data.session) {
    redirect(`/sign-in?error=${encodeURIComponent("Your account was created, but Supabase asks to confirm the email. In Supabase, turn off “Confirm email” and create another account.")}`);
  }
  redirect("/profile");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
