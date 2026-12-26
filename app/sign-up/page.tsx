import Link from "next/link";
import { signUp } from "@/app/sign-in/actions";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";

export default async function SignUp({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Create my account</h1>
      <p className="mt-2 text-stone-700">The first account is the store owner's. Customers do not need an account.</p>
      {error && <p className="error mt-4">{error}</p>}
      <form action={signUp} className="card mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input className="field" id="name" name="name" required autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="field" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="field" id="password" name="password" type="password" required minLength={6} autoComplete="new-password" />
          <p className="mt-1 text-xs text-stone-500">At least 6 characters. Don't reuse one from another account.</p>
        </div>
        <SubmitButton sending="Creating…">Create account</SubmitButton>
      </form>
      <p className="mt-4 text-center text-sm">Already have an account? <Link href="/sign-in" className="text-primary underline">Sign in</Link></p>
    </div>
  );
}
