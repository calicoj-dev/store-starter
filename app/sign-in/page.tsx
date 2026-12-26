import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { signIn } from "./actions";

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      {error && <p className="error mt-4">{error}</p>}
      <form action={signIn} className="card mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="field" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="field" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        <SubmitButton sending="Signing in…">Sign in</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm">First time? <Link href="/sign-up" className="text-primary underline">Create your account</Link></p>
    </div>
  );
}
