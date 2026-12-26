import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { APP_NAME, STORE } from "@/lib/config";
import { howManyInCart } from "@/lib/cart";
import { currentProfile } from "@/lib/profile";

// The app depends on who is visiting: it is never built ahead of time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: APP_NAME,
  description: STORE.tagline,
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [profile, inCart] = await Promise.all([currentProfile(), howManyInCart()]);
  return (
    <html lang="en">
      <body>
        <Header name={profile?.name} isOwner={profile?.isOwner} inCart={inCart} />
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
