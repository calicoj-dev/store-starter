import { headers } from "next/headers";

// The link you share with the audience. On Vercel it is always the published one, even when looking at a preview:
// the preview asks people to sign in and the audience could not get in.
export async function publicLink(): Promise<string> {
  const published = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (published) return `https://${published}`;
  const host = (await headers()).get("host") ?? "localhost:3000";
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}
