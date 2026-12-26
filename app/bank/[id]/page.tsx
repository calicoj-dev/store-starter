import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice, CreateTableNotice } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { tableMissing } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { answer } from "./actions";

// A pretend bank to practice with. It closes when the owner connects Wompi.
export default async function Bank({ params }: { params: Promise<{ id: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: order }, { data: mode, error }] = await Promise.all([supabase.rpc("see_order", { p_id: id }), supabase.rpc("payment_mode")]);
  if (tableMissing(error)) return <CreateTableNotice table="payments" file="03_payments.sql" />;
  if (!order || mode !== "practice" || order.status !== "pending" || order.expired) redirect(`/order/${id}`);

  return (
    <div className="mx-auto max-w-sm space-y-5 rounded-xl border-2 border-dashed border-stone-400 bg-white p-6">
      <p className="rounded-lg bg-amber-100 p-3 text-center font-medium text-amber-900">Practice bank: it is not real and no money moves</p>
      <div className="text-center">
        <p className="text-stone-600">You are about to pay order {order.number}</p>
        <p className="mt-1 text-4xl font-bold">{showMoney(order.total)}</p>
      </div>
      <p className="text-stone-700">Here you are the bank. Choose what it answers:</p>
      <Answer id={id} approve="yes" style="button w-full py-3">Approve the payment</Answer>
      <Answer id={id} approve="no" style="button-light w-full py-3">Decline the payment</Answer>
    </div>
  );
}

function Answer({ id, approve, style, children }: { id: string; approve: string; style: string; children: React.ReactNode }) {
  return (
    <form action={answer}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="approve" value={approve} />
      <SubmitButton className={style}>{children}</SubmitButton>
    </form>
  );
}
