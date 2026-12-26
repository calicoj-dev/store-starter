import Link from "next/link";
import { add } from "@/app/cart/actions";
import { SubmitButton } from "@/components/submit-button";
import { ProductPhoto } from "@/components/product-photo";
import { ConnectSupabaseNotice, CreateTableNotice } from "@/components/steps";
import { STORE, supabaseConnected } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { tableMissing } from "@/lib/errors";
import { units, type Product } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

// The store. Nobody needs an account to buy.
export default async function Home() {
  return (
    <div className="space-y-8">
      <section>
        <p className="text-stone-600">{STORE.city}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight text-primary">{STORE.name}</h1>
        <p className="mt-2 text-lg text-stone-700">{STORE.tagline}</p>
        <p className="mt-1 text-stone-600">{STORE.delivery}</p>
      </section>
      {supabaseConnected() ? <Shelf /> : <ConnectSupabaseNotice />}
      <p className="text-center text-sm text-stone-600">Practice store. Don't write real details.</p>
    </div>
  );
}

async function Shelf() {
  const supabase = await createClient();
  const [{ data, error }, { left }] = await Promise.all([
    supabase.from("products").select("*").eq("visible", true).order("created_at", { ascending: false }),
    units(supabase),
  ]);
  if (tableMissing(error)) return <CreateTableNotice table="products" file="01_base.sql" />;
  if (error) return <p className="error">{error.message}</p>;
  if (!data?.length) return <NoProducts />;

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {(data as Product[]).map((p) => {
        const inStock = left.get(p.id);
        return (
          <li key={p.id} className="card flex flex-col overflow-hidden p-0">
            <ProductPhoto photo={p.photo} name={p.name} className="aspect-square w-full" />
            <div className="flex flex-1 flex-col gap-2 p-4">
              <h2 className="break-words font-semibold">{p.name}</h2>
              {p.description && <p className="line-clamp-3 break-words text-sm text-stone-600">{p.description}</p>}
              <p className="mt-auto text-xl font-bold text-primary">{showMoney(p.price)}</p>
              {inStock !== undefined && inStock > 0 && inStock <= 5 && <p className="text-sm font-medium text-amber-800">{inStock === 1 ? "1 left" : `${inStock} left`}</p>}
              {inStock === 0 ? (
                <p className="rounded-lg bg-stone-100 px-3 py-2.5 text-center font-medium text-stone-600">Sold out</p>
              ) : (
                <form action={add}>
                  <input type="hidden" name="id" value={p.id} />
                  <SubmitButton sending="Adding…">Add</SubmitButton>
                </form>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function NoProducts() {
  const supabase = await createClient();
  const { data: hasOwner } = await supabase.rpc("has_owner");
  if (hasOwner === false) {
    return (
      <section className="card space-y-4">
        <p className="text-lg">This store has no owner yet.</p>
        <Link href="/sign-up" className="button">Create my owner account</Link>
      </section>
    );
  }
  return <p className="card text-lg">You will see the products here very soon.</p>;
}
