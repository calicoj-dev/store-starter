import { SUPABASE_URL } from "@/lib/config";
import type { Base } from "@/lib/supabase/server";

export type Product = { id: string; name: string; description: string; price: number; photo: string; visible: boolean; stock?: number | null };

// Uploaded photos live in Supabase. The sample ones come with the app and start with “/”.
export function photoLink(photo: string): string {
  return !photo || photo.startsWith("/") ? photo : `${SUPABASE_URL}/storage/v1/object/public/products/${photo}`;
}

// How many units of each product are left to sell. Products not in the list have no limit.
export async function units(supabase: Base): Promise<{ left: Map<string, number>; error: { code?: string; message: string } | null }> {
  const { data, error } = await supabase.rpc("available");
  const rows = (data ?? []) as { product_id: string; remaining: number }[];
  return { left: new Map(rows.map((f) => [f.product_id, f.remaining])), error };
}
