// Your store details. They are the first thing you will change.
export const STORE = {
  name: "My Store",
  city: "Cali",
  tagline: "Handmade, close to you.",
  delivery: "The price includes delivery in Cali.",
};

export const APP_NAME = STORE.name;

// The store sells in Colombia and in Colombian pesos.
export const LOCALE = "en-US";
export const TIME_ZONE = "America/Bogota";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function supabaseConnected(): boolean {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_KEY.length > 20;
}
