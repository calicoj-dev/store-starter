"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { keysComplete, appFingerprint } from "@/lib/wompi";

const back = (error?: string) => redirect("/connection" + (error ? `?error=${encodeURIComponent(error === "PERMISSION" ? "Only the owner can change this." : error)}` : ""));

// Saves the key's fingerprint in the database. From then on, payments go through Wompi.
export async function connect() {
  if (!keysComplete()) back("Wompi keys are missing in Vercel.");
  const { error } = await (await createClient()).rpc("connect_wompi", { p_fingerprint: appFingerprint() });
  back(error?.message);
}

export async function backToPractice() {
  const { error } = await (await createClient()).rpc("connect_wompi", { p_fingerprint: null });
  back(error?.message);
}
