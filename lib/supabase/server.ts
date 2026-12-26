import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";
import { appKey } from "@/lib/wompi";

export type Base = SupabaseClient;

// Supabase client for server pages and actions. It uses the user's session (cookies).
export async function createClient(): Promise<Base> {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a page (not an action): the middleware already renews the session.
        }
      },
    },
  });
}

// Client for confirming payments, where nobody is signed in. It identifies itself with the app's key.
export function createAppClient(): Base {
  return createSupabaseClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { "x-app-key": appKey() } } });
}
