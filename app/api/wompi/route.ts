import { record } from "@/lib/payments";
import { readEvent } from "@/lib/wompi";

// Wompi's door: it tells us here when a payment changes, even if the customer closed their phone.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { signed, payment } = readEvent(await request.text());
  if (!signed) return new Response("Wrong signature.", { status: 401 });
  if (payment) {
    const { error } = await record(payment);
    // NOT_FOUND: the payment is from another page that uses the same account. With any other error, Wompi tries again later.
    if (error && error !== "NOT_FOUND") {
      console.error("wompi", error);
      return new Response("It could not be saved.", { status: 500 });
    }
  }
  return new Response("ok");
}
