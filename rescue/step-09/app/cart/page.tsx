import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { ProductPhoto } from "@/components/product-photo";
import { ConnectSupabaseNotice } from "@/components/steps";
import { readCart, MAXIMUM } from "@/lib/cart";
import { supabaseConnected, STORE } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { units, type Product } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";
import { changeQuantity, placeOrder } from "./actions";

export default async function Cart({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const { error } = await searchParams;
  const cart = await readCart();
  const supabase = await createClient();
  const [{ data }, { left }] = await Promise.all([
    supabase.from("products").select("*").in("id", Object.keys(cart)).eq("visible", true).order("name"),
    units(supabase),
  ]);
  // Prices are read now, not when the customer added the product.
  const lines = ((data ?? []) as Product[]).map((p) => ({ ...p, quantity: cart[p.id] ?? 1, inStock: left.get(p.id) ?? MAXIMUM }));
  const gone = Object.keys(cart).filter((id) => !lines.some((l) => l.id === id));
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const short = lines.some((l) => l.quantity > l.inStock);

  if (lines.length + gone.length === 0) {
    return (
      <div className="card mx-auto max-w-xl space-y-4">
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <Link href="/" className="button">See the store</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Your cart</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="card divide-y divide-stone-200 py-0">
        {lines.map((l) => (
          <li key={l.id} className="flex gap-4 py-4">
            <ProductPhoto photo={l.photo} name={l.name} className="size-16 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium">{l.name}</p>
              <p className="text-stone-600">{showMoney(l.price)}</p>
              {l.quantity > l.inStock && <p className="text-sm font-medium text-red-800">{l.inStock === 0 ? "Sold out. Remove it to go on." : `Only ${l.inStock} left.`}</p>}
              <div className="mt-2 flex items-center gap-3">
                <Change id={l.id} quantity={l.quantity - 1} name={`Remove one unit of ${l.name}`}>−</Change>
                <span className="min-w-6 text-center text-lg font-medium">{l.quantity}</span>
                <Change id={l.id} quantity={l.quantity + 1} name={`Add one unit of ${l.name}`} disabled={l.quantity >= Math.min(l.inStock, MAXIMUM)}>+</Change>
              </div>
            </div>
            <p className="font-semibold">{showMoney(l.price * l.quantity)}</p>
          </li>
        ))}
        {gone.map((id) => (
          <li key={id} className="flex items-center justify-between gap-4 py-4">
            <p className="text-stone-600">This product is no longer in the store.</p>
            <Change id={id} quantity={0} name="Remove the product that is gone">×</Change>
          </li>
        ))}
        <li className="flex justify-between py-4 text-xl font-bold"><span>Total</span><span>{showMoney(total)}</span></li>
      </ul>

      {short || gone.length > 0 ? (
        <p className="error">Fix what is in red or remove what is gone. Then you can order.</p>
      ) : (
        <form action={placeOrder} className="card space-y-4">
          <h2 className="text-lg font-semibold">Where do we send it?</h2>
          <p className="text-stone-600">{STORE.delivery}</p>
          <input type="hidden" name="total" value={total} />
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input className="field" id="name" name="name" required minLength={2} maxLength={60} autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input className="field" id="phone" name="phone" type="tel" required minLength={7} maxLength={20} autoComplete="tel" />
          </div>
          <div>
            <label className="label" htmlFor="address">Address</label>
            <input className="field" id="address" name="address" required minLength={5} maxLength={160} autoComplete="street-address" />
          </div>
          <div>
            <label className="label" htmlFor="note">Anything we should know?</label>
            <input className="field" id="note" name="note" maxLength={200} />
          </div>
          <p className="text-sm text-stone-600">This is a practice store: write made-up details.</p>
          <SubmitButton sending="Placing your order…">Place the order</SubmitButton>
        </form>
      )}
    </div>
  );
}

function Change({ id, quantity, name, disabled, children }: { id: string; quantity: number; name: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <form action={changeQuantity}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="quantity" value={quantity} />
      <button aria-label={name} disabled={disabled} className="button-light size-10 p-0 text-xl disabled:opacity-40">{children}</button>
    </form>
  );
}
