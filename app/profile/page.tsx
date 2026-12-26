import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice, CreateTableNotice } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { currentProfile } from "@/lib/profile";
import { saveProfile } from "./actions";

export default async function MyProfile({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const profile = await currentProfile();
  if (!profile) redirect("/sign-in");
  if (profile.missingTable) return <CreateTableNotice table="profiles" file="01_base.sql" />;
  const { error, saved } = await searchParams;

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1 className="text-2xl font-semibold">My profile</h1>
      <p className="text-stone-700">{profile.isOwner ? "This is the owner's account. It runs the products, the orders and the payments." : "This account is not the store owner's."}</p>
      {error && <p className="error">{error}</p>}
      {saved && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">Saved.</p>}
      <form action={saveProfile} className="card space-y-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input className="field" id="name" name="name" defaultValue={profile.name} required />
        </div>
        <p className="text-base text-stone-700">Email: {profile.email}</p>
        <SubmitButton sending="Saving…">Save</SubmitButton>
      </form>
    </div>
  );
}
