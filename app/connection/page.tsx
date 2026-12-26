import { redirect } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice, CreateTableNotice, OwnerOnly } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { publicLink } from "@/lib/link";
import { tableMissing } from "@/lib/errors";
import { currentProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { keys, keysComplete, realMoney, appFingerprint } from "@/lib/wompi";
import { connect, backToPractice } from "./actions";

const KEYS = [
  { name: "WOMPI_PUBLIC_KEY", kind: "public", starts: "pub_test_" },
  { name: "WOMPI_PRIVATE_KEY", kind: "private", starts: "prv_test_" },
  { name: "WOMPI_INTEGRITY_SECRET", kind: "integrity", starts: "test_integrity_" },
] as const;

// How the store takes payments. It says what is missing, without ever showing the keys.
export default async function Connection({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const profile = await currentProfile();
  if (!profile) redirect("/sign-in");
  if (profile.missingTable) return <CreateTableNotice table="profiles" file="01_base.sql" />;
  if (!profile.isOwner) return <OwnerOnly />;
  const { error } = await searchParams;
  const { data: key, error: failure } = await (await createClient()).from("app_key").select("fingerprint").maybeSingle();
  if (tableMissing(failure)) return <CreateTableNotice table="payments" file="03_payments.sql" />;

  const found = keys();
  const complete = keysComplete();
  const connected = Boolean(key) && complete && key?.fingerprint === appFingerprint();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Payments</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <p className={`rounded-lg p-4 text-lg font-medium ${connected ? (realMoney ? "bg-red-100 text-red-900" : "bg-green-100 text-green-900") : key ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"}`}>
        {connected ? (realMoney ? "Your store takes real money with Wompi." : "Your store uses Wompi in test mode. No money moves.") : key ? "The Wompi keys changed. The store can't take payments until you connect again." : "Your store uses the practice bank. No money moves."}
      </p>

      <Part title="1. The Wompi keys" ready={complete}>
        <ul className="space-y-2">
          {KEYS.map((v) => (
            <li key={v.name}><code className="break-all font-semibold">{v.name}</code>: {found[v.kind] ? <span className="text-green-800">ready</span> : <span className="text-amber-900">missing or badly copied. The test one starts with <code>{v.starts}</code></span>}</li>
          ))}
        </ul>
        <p>They go only in Vercel → <strong>Settings</strong> → <strong>Environment Variables</strong>, with type <strong>Secret</strong>. Then press <strong>Redeploy</strong>.</p>
      </Part>

      <Part title="2. Take payments with Wompi" ready={connected}>
        <p>When you connect, the practice bank closes and the database believes only your app.</p>
        {connected
          ? <form action={backToPractice}><SubmitButton className="button-light">Go back to the practice bank</SubmitButton></form>
          : complete && <form action={connect}><SubmitButton className="button" sending="Connecting…">Connect</SubmitButton></form>}
      </Part>

      <Part title="3. Let Wompi tell you by itself" ready={found.events}>
        <p>This is for your own Wompi account. That way you hear about the payment even if the customer closes their phone.</p>
        <p>Paste this link in Wompi, as the events address, and save the events secret in Vercel with the name <code className="break-all font-semibold">WOMPI_EVENTS_SECRET</code>.</p>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-100 p-3">
          <code className="break-all">{await publicLink()}/api/wompi</code>
          <CopyButton text={`${await publicLink()}/api/wompi`} />
        </div>
      </Part>
    </div>
  );
}

function Part({ title, ready, children }: { title: string; ready: boolean; children: React.ReactNode }) {
  return (
    <section className="card space-y-3">
      <h2 className="flex flex-wrap items-center justify-between gap-2 text-lg font-semibold">{title}
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${ready ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}`}>{ready ? "Ready" : "Missing"}</span>
      </h2>
      {children}
    </section>
  );
}
