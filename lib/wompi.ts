import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// The Wompi door, the Colombian company that takes the payments. The keys live in Vercel and never reach the customer's phone.
const PUBLIC = (process.env.WOMPI_PUBLIC_KEY ?? "").trim();
const PRIVATE = (process.env.WOMPI_PRIVATE_KEY ?? "").trim();
const INTEGRITY = (process.env.WOMPI_INTEGRITY_SECRET ?? "").trim();
const EVENTS = (process.env.WOMPI_EVENTS_SECRET ?? "").trim();

// Test keys say “test” and real ones say “prod”. They must all be the same kind.
const KIND = /^pub_(test|prod)_/.exec(PUBLIC)?.[1] ?? "test";
const API = KIND === "prod" ? "https://production.wompi.co/v1" : "https://sandbox.wompi.co/v1";
const PAGE = "https://checkout.wompi.co/p/";

export const realMoney = KIND === "prod";
export const keys = () => ({
  public: /^pub_(test|prod)_\w{10,}$/.test(PUBLIC),
  private: new RegExp(`^prv_${KIND}_\\w{10,}$`).test(PRIVATE),
  integrity: new RegExp(`^${KIND}_integrity_\\w{10,}$`).test(INTEGRITY),
  events: new RegExp(`^${KIND}_events_\\w{10,}$`).test(EVENTS),
});
export function keysComplete(): boolean {
  const c = keys();
  return c.public && c.private && c.integrity;
}

const fingerprint = (text: string) => createHash("sha256").update(text).digest("hex");
// The key your app uses to enter the database and confirm payments, and its fingerprint.
export const appKey = () => (keys().private ? createHmac("sha256", PRIVATE).update("database").digest("hex") : "");
export const appFingerprint = () => fingerprint(appKey());

// The link to Wompi's payment page. The signature stops anyone from changing the amount on the way.
export function paymentLink(p: { reference: string; total: number; expiresAt: string; returnTo: string }): string {
  const cents = String(p.total * 100);
  const expires = new Date(p.expiresAt).toISOString();
  const data = new URLSearchParams({
    "public-key": PUBLIC,
    currency: "COP",
    "amount-in-cents": cents,
    reference: p.reference,
    "signature:integrity": fingerprint(`${p.reference}${cents}COP${expires}${INTEGRITY}`),
    "redirect-url": p.returnTo,
    "expiration-time": expires,
  });
  return `${PAGE}?${data}`;
}

export type Payment = { id: string; reference: string; cents: number; status: string; method: string };
type Transaction = { id: string; reference: string; amount_in_cents: number; currency: string; status: string; payment_method_type?: string };

const STATUSES: Record<string, string> = { PENDING: "pending", APPROVED: "approved", DECLINED: "declined", VOIDED: "voided", ERROR: "error" };

function read(t: Transaction | undefined): Payment | null {
  const status = STATUSES[t?.status ?? ""];
  if (!t || !status || t.currency !== "COP") return null;
  return { id: t.id, reference: t.reference, cents: t.amount_in_cents, status, method: t.payment_method_type ?? "" };
}

async function ask(path: string): Promise<{ data?: Transaction | Transaction[] } | null> {
  try {
    const r = await fetch(API + path, { headers: { Authorization: `Bearer ${PRIVATE}` }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    return r.ok ? await r.json() : null;
  } catch {
    return null; // No answer: the order stays pending and we ask again later.
  }
}

// Asks Wompi about a payment. What the link says does not count: what Wompi answers does.
export async function askPayment(id: string): Promise<Payment | null> {
  if (!/^[\w-]{5,80}$/.test(id)) return null;
  const r = await ask(`/transactions/${id}`);
  return Array.isArray(r?.data) ? null : read(r?.data);
}

// Every attempt to pay an order. Useful when the customer paid and did not come back to the store.
export async function paymentsOf(reference: string): Promise<Payment[] | null> {
  const r = await ask(`/transactions?reference=${encodeURIComponent(reference)}`);
  if (!r) return null;
  return [r.data ?? []].flat().map((t) => read(t)).filter((p): p is Payment => p?.reference === reference);
}

type Event = { event?: string; data?: { transaction?: Transaction }; signature?: { properties?: string[]; checksum?: string }; timestamp?: number };

// Wompi signs each notice with the events secret. Without a correct signature, the notice is fake.
export function readEvent(body: string): { signed: boolean; payment: Payment | null } {
  const nothing = { signed: false, payment: null };
  let e: Event;
  try {
    e = JSON.parse(body);
  } catch {
    return nothing;
  }
  const fields = e?.signature?.properties;
  if (!keys().events || !Array.isArray(fields) || typeof e.signature?.checksum !== "string") return nothing;
  // The signature must cover the three facts that matter.
  if (!["transaction.id", "transaction.status", "transaction.amount_in_cents"].every((c) => fields.includes(c))) return nothing;
  const value = (field: string) => field.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], e.data);
  const expected = Buffer.from(fingerprint(fields.map((c) => String(value(c))).join("") + String(e.timestamp) + EVENTS));
  const received = Buffer.from(e.signature.checksum.toLowerCase());
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return nothing;
  return { signed: true, payment: e.event === "transaction.updated" ? read(e.data?.transaction) : null };
}
