import { CopyButton } from "@/components/copy-button";
import { readSql } from "@/lib/sql";

// Notices shown while a step is missing. They say what to do next.

export function ConnectSupabaseNotice() {
  return (
    <div className="card border-amber-300 bg-amber-50">
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">One step missing</p>
      <h2 className="mt-1 text-lg font-semibold">Connect your database</h2>
      <p className="mt-2 text-sm text-stone-700">Your page is already live. To save products and orders it needs a database.</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-700">
        <li>In Vercel, open your project → <strong>Settings</strong> → <strong>Environment Variables</strong>.</li>
        <li>Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>.</li>
        <li>Go to <strong>Deployments</strong>, open the first one's menu and press <strong>Redeploy</strong>.</li>
      </ol>
    </div>
  );
}

export async function CreateTableNotice({ table, file }: { table: string; file: string }) {
  const sql = await readSql(file);
  return (
    <div className="card border-amber-300 bg-amber-50">
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">One step missing</p>
      <h2 className="mt-1 text-lg font-semibold">Create the “{table}” table</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-stone-700">
        <li>Copy the text with the button.</li>
        <li>In Supabase, open <strong>SQL Editor</strong>, paste it and press <strong>Run</strong>.</li>
        <li>Come back here and reload the page.</li>
      </ol>
      <div className="mt-4"><CopyButton text={sql} label="Copy SQL" /></div>
      <pre className="mt-4 max-h-72 overflow-auto rounded-lg bg-stone-900 p-4 text-xs text-stone-100">{sql}</pre>
      <p className="mt-2 text-xs text-stone-500">File: supabase/sql/{file}</p>
    </div>
  );
}

export function OwnerOnly() {
  return (
    <div className="card">
      <h1 className="text-lg font-semibold">This page is for the store owner</h1>
      <p className="mt-2 text-stone-700">The first account created in the app is the owner's. If that is you, sign out and sign in with that account.</p>
    </div>
  );
}
