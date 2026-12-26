import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { ProductPhoto } from "@/components/product-photo";
import { ProductForm } from "@/components/product-form";
import { ConnectSupabaseNotice, CreateTableNotice, OwnerOnly } from "@/components/steps";
import { supabaseConnected } from "@/lib/config";
import { showMoney } from "@/lib/money";
import { tableMissing } from "@/lib/errors";
import { currentProfile } from "@/lib/profile";
import type { Product } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";
import { deleteProduct, showProduct, bringSamples } from "./actions";

// The owner runs what they sell from here.
export default async function Products({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!supabaseConnected()) return <ConnectSupabaseNotice />;
  const profile = await currentProfile();
  if (!profile) redirect("/sign-in");
  if (profile.missingTable) return <CreateTableNotice table="profiles" file="01_base.sql" />;
  if (!profile.isOwner) return <OwnerOnly />;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data, error: failure } = await supabase.from("products").select("*").order("created_at", { ascending: false });
  if (tableMissing(failure)) return <CreateTableNotice table="products" file="01_base.sql" />;
  const products = (data ?? []) as Product[];
  // Without the `stock` column, the stock SQL has not been run yet.
  if (products[0] && !("stock" in products[0])) return <CreateTableNotice table="stock" file="04_stock.sql" />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Products</h1>
      {(error || failure) && <p className="error" role="alert">{error ?? failure?.message}</p>}
      <section className="card">
        <h2 className="mb-4 text-lg font-semibold">New product</h2>
        <ProductForm />
      </section>
      {products.length === 0 && (
        <section className="card space-y-3">
          <p>You have no products yet. Create the first one above, or start with four samples.</p>
          <form action={bringSamples}><SubmitButton className="button-light" sending="Bringing…">Bring sample products</SubmitButton></form>
        </section>
      )}
      <ul className="space-y-4">
        {products.map((p) => (
          <li key={p.id} className="card space-y-4">
            <div className="flex gap-4">
              <ProductPhoto photo={p.photo} name={p.name} className="size-20 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <h2 className="break-words text-lg font-semibold">{p.name}</h2>
                <p>{showMoney(p.price)}</p>
                <p className="text-sm text-stone-600">{p.visible ? "Shown in the store" : "Hidden"}{p.stock != null && ` · ${p.stock} en inventario`}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <form action={showProduct}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="visible" value={p.visible ? "no" : "yes"} />
                <SubmitButton className="button-light">{p.visible ? "Hide" : "Show"}</SubmitButton>
              </form>
              <form action={deleteProduct}>
                <input type="hidden" name="id" value={p.id} />
                <SubmitButton className="button-light text-red-800" sending="Deleting…">Delete</SubmitButton>
              </form>
            </div>
            <details>
              <summary className="cursor-pointer text-primary underline">Edit</summary>
              <div className="mt-4"><ProductForm product={p} /></div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
