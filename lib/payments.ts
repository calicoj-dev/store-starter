import "server-only";
import { createAppClient } from "@/lib/supabase/server";
import { askPayment, paymentsOf, type Payment } from "@/lib/wompi";

// Saves in the database what Wompi said. The database compares the amount and decides if the order is paid.
export async function record(payment: Payment): Promise<{ error?: string }> {
  const { error } = await createAppClient().rpc("confirm_wompi", {
    p_payment: payment.id, p_reference: payment.reference, p_cents: payment.cents, p_status: payment.status, p_method: payment.method,
  });
  return { error: error?.message };
}

// When the customer comes back from Wompi they bring their payment's code. We use it to ask Wompi.
export async function confirmPayment(id: string): Promise<void> {
  const payment = await askPayment(id);
  if (payment) await record(payment);
}

// For the owner: finds an order's payments even if the customer did not come back.
export async function findPayments(reference: string): Promise<{ count: number } | { error: string }> {
  const payments = await paymentsOf(reference);
  if (!payments) return { error: "Wompi did not answer. Try again in a minute." };
  for (const p of payments) {
    const { error } = await record(p);
    if (error) return { error: error === "PERMISSION" ? "Open “Payments” and press “Connect” again." : error };
  }
  return { count: payments.length };
}
