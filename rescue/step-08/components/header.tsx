import Link from "next/link";
import { signOut } from "@/app/sign-in/actions";
import { APP_NAME } from "@/lib/config";

type Section = { name: string; href: string };

// What everybody sees.
const PUBLIC: Section[] = [
  { name: "Store", href: "/" },
];

// What only the owner sees. Add every new section here.
const OWNER: Section[] = [
  { name: "Products", href: "/products" },
  { name: "Orders", href: "/orders" },
  { name: "Payments", href: "/connection" },
];

export function Header({ name, isOwner, inCart }: { name?: string; isOwner?: boolean; inCart: number }) {
  const sections = [...PUBLIC, ...(isOwner ? OWNER : [])];
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="font-semibold text-primary">{APP_NAME}</Link>
        {sections.length > 1 && (
          <nav className="flex flex-wrap gap-4 text-sm">
            {sections.map((s) => (
              <Link key={s.href} href={s.href} className="text-stone-600 hover:text-stone-900">{s.name}</Link>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-4 text-sm">
          <Link href="/cart" className="font-medium text-primary">Cart{inCart > 0 && ` (${inCart})`}</Link>
          {name !== undefined ? (
            <>
              <Link href="/profile" className="text-stone-600 hover:text-stone-900">{name || "My profile"}</Link>
              <form action={signOut}><button className="text-stone-600 underline hover:text-stone-900">Sign out</button></form>
            </>
          ) : (
            <Link href="/sign-in" className="text-stone-600 underline hover:text-stone-900">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
