import { photoLink } from "@/lib/products";

// A product's photo. If it has none, it shows its first letter.
export function ProductPhoto({ photo, name, className = "" }: { photo: string; name: string; className?: string }) {
  if (!photo) {
    return <div aria-hidden className={`flex items-center justify-center bg-primary/10 text-4xl font-bold text-primary ${className}`}>{name.slice(0, 1).toUpperCase()}</div>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photoLink(photo)} alt={name} loading="lazy" className={`bg-stone-100 object-cover ${className}`} />;
}
