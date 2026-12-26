import Link from "next/link";
import { redirect } from "next/navigation";
import { KeepFresh } from "@/components/keep-fresh";
import { SubmitButton } from "@/components/submit-button";
import { ConnectSupabaseNotice, CreateTableNotice, OwnerOnly } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { tableMissing } from "@/lib/errors";
import { showMoment } from "@/lib/dates";
import { currentProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { moveOrder, askTheBank } from "./actions";

type Line = { id: number; order_id: string; name: string; quantity: number };
type Payment = { order_id: string; status: string; method: string };
type Order = { id: string; number: number; total: number; status: string; name: string; phone: string; address: string; note: string; notice: string; created_at: string; expires_at: string };

const GROUPS = [
  { status: "paid", title: "To send", color: "bg-green-100 text-green-900", button: "I sent it", next: "sent" },
  { status: "sent", title: "On the way", color: "bg-sky-100 text-sky-900", button: "I delivered it", next: "delivered" },
  { status: "pending", title: "Not paid", color: "bg-amber-100 text-amber-900", button: "Cancel", next: "cancelled" },
  { status: "delivered", title: "Delivered", color: "bg-stone-200 text-stone-800" },
  { status: "cancelled", title: "Cancelled", color: "bg-stone-200 text-stone-800" },
];

// The owner's orders. First what needs doing.
export default async function Orders({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const profile = await currentProfile();
  if (!profile) redirect("/sign-in");
  if (profile.missingTable) return <CreateTableNotice table="profiles" file="01_base.sql" />;
  if (!profile.isOwner) return <OwnerOnly />;
  const { error, done } = await searchParams;
  const supabase = await createClient();
  const { data, error: failure } = await supabase.from("orders").select("*").order("number", { ascending: false }).limit(100);
  if (tableMissing(failure)) return <CreateTableNotice table="orders" file="02_orders.sql" />;
  const orders = (data ?? []) as Order[];
  const ids = orders.map((p) => p.id);
  const [{ data: lines }, { data: payments, error: noPayments }, { data: mode }] = await Promise.all([
    supabase.from("lines").select("id, order_id, name, quantity").in("order_id", ids).order("id"),
    supabase.from("payments").select("order_id, status, method").in("order_id", ids),
    supabase.rpc("payment_mode"),
  ]);
  if (tableMissing(noPayments)) return <CreateTableNotice table="payments" file="03_payments.sql" />;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <KeepFresh />
      <h1 className="text-2xl font-semibold">Orders</h1>
      {(error || failure) && <p className="error" role="alert">{error ?? failure?.message}</p>}
      {done && <p className="rounded-lg bg-green-50 p-3 text-green-800">{done}</p>}
      {orders.length === 0 && <p className="card">There are no orders yet. Place a test one in <Link href="/" className="text-primary underline">the store</Link>.</p>}
      {GROUPS.map((g) => {
        const theirs = orders.filter((p) => p.status === g.status);
        if (theirs.length === 0) return null;
        return (
          <section key={g.status} className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold">{g.title}<span className={`rounded-full px-2.5 py-0.5 text-sm ${g.color}`}>{theirs.length}</span></h2>
            {theirs.map((p) => {
              const payment = (payments as Payment[] | null)?.find((x) => x.order_id === p.id && x.status === "approved");
              return (
                <article key={p.id} className="card space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-semibold">Order {p.number} · {showMoney(p.total)}</h3>
                    <p className="text-sm text-stone-600">{showMoment(p.created_at)}</p>
                  </div>
                  {p.notice && <p className="error" role="alert"><strong>Look at this:</strong> {p.notice}</p>}
                  <ul>{(lines as Line[] | null)?.filter((l) => l.order_id === p.id).map((l) => <li key={l.id} className="break-words">{l.quantity} × {l.name}</li>)}</ul>
                  <p className="break-words text-stone-700">{p.name} · {p.phone}<br />{p.address}{p.note && <><br />Note: {p.note}</>}</p>
                  {payment && <p className="text-sm text-stone-600">Approved payment: {payment.method || "Wompi"}</p>}
                  <div className="flex flex-wrap gap-3">
                    {g.next && (
                      <form action={moveOrder}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="status" value={g.next} />
                        <SubmitButton className={g.status === "pending" ? "button-light" : "button"}>{g.button}</SubmitButton>
                      </form>
                    )}
                    {g.status === "pending" && mode === "wompi" && (
                      <form action={askTheBank}>
                        <input type="hidden" name="id" value={p.id} />
                        <SubmitButton className="button-light" sending="Asking…">Ask Wompi</SubmitButton>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
