"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveProduct } from "@/app/products/actions";
import { shrink } from "@/lib/photo";

type Details = { id: string; name: string; description: string; price: number; photo: string; stock?: number | null };

// Used to create and to edit. The photo is made smaller on the phone before uploading it.
export function ProductForm({ product }: { product?: Details }) {
  const [notice, setNotice] = useState<{ bad: boolean; text: string } | null>(null);
  const [saving, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const field = (name: string) => `${name}-${product?.id ?? "fresh"}`;

  function save(data: FormData) {
    setNotice(null);
    start(async () => {
      try {
        const photo = data.get("photo");
        data.delete("photo");
        if (photo instanceof File && photo.size > 0) data.set("photo", await shrink(photo), "photo.jpg");
        const r = await saveProduct(data);
        if (r.error) return setNotice({ bad: true, text: r.error });
        if (!product) form.current?.reset();
        setNotice({ bad: false, text: "Saved." });
        router.refresh();
      } catch {
        setNotice({ bad: true, text: "I could not open that photo or there is no internet. Try again." });
      }
    });
  }

  return (
    <form ref={form} className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(new FormData(e.currentTarget)); }}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <div>
        <label className="label" htmlFor={field("name")}>Name</label>
        <input className="field" id={field("name")} name="name" defaultValue={product?.name} minLength={2} maxLength={60} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={field("price")}>Price in pesos</label>
          <input className="field" id={field("price")} name="price" inputMode="numeric" placeholder="25,000" defaultValue={product?.price} required />
        </div>
        <div>
          <label className="label" htmlFor={field("stock")}>How many do you have?</label>
          <input className="field" id={field("stock")} name="stock" type="number" min={0} max={100000} placeholder="No limit" defaultValue={product?.stock ?? ""} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor={field("description")}>Description</label>
        <textarea className="field" id={field("description")} name="description" rows={2} maxLength={300} defaultValue={product?.description} />
      </div>
      <div>
        <label className="label" htmlFor={field("photo")}>{product?.photo ? "Change the photo" : "Photo"}</label>
        <input className="field" id={field("photo")} name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      </div>
      {notice && <p role="status" className={notice.bad ? "error" : "rounded-lg bg-green-50 p-3 text-green-800"}>{notice.text}</p>}
      <button className="button w-full" disabled={saving}>{saving ? "Saving…" : "Save product"}</button>
    </form>
  );
}
