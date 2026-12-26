import { createClient } from "@supabase/supabase-js";
import { STORE, SUPABASE_KEY, SUPABASE_URL, supabaseConnected } from "@/lib/config";

// Public status of the app, for the instructor's view. It returns no orders and no keys.
export const dynamic = "force-dynamic";
const TABLES = ["profiles", "products", "orders", "payments"];

export async function GET() {
  const tables: Record<string, boolean> = {};
  if (supabaseConnected()) {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    for (const t of TABLES) {
      // 42501 = the table exists, but asks for a session.
      const { error } = await supabase.from(t).select("id").limit(1);
      tables[t] = !error || error.code === "42501";
    }
  }
  return Response.json(
    { app: "store", store: STORE.name, version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local", supabase: supabaseConnected(), tables },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } },
  );
}
