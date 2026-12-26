import { readFile } from "node:fs/promises";
import path from "node:path";

// Reads a file from supabase/sql to show it on screen with a copy button.
export async function readSql(file: string): Promise<string> {
  return readFile(path.join(process.cwd(), "supabase", "sql", file), "utf8");
}
