// Supabase answers with these codes while the table or the function does not exist yet.
export function tableMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error || error.code === "42703") return false; // 42703: the table exists, a column is missing.
  return error.code === "PGRST205" || error.code === "PGRST202" || error.code === "42P01" || /does not exist|could not find the (table|function)/i.test(error.message ?? "");
}
