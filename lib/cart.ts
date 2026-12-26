import { cookies } from "next/headers";

// The cart lives on the customer's phone: which products and how many. It does not keep prices.
export type Cart = Record<string, number>;
const NAME = "cart";
const SHAPE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const MAXIMUM = 20;

export async function readCart(): Promise<Cart> {
  try {
    const data: unknown = JSON.parse((await cookies()).get(NAME)?.value ?? "{}");
    const valid = Object.entries(data as object).filter(([id, n]) => SHAPE.test(id) && Number.isInteger(n) && n >= 1 && n <= MAXIMUM);
    return Object.fromEntries(valid.slice(0, MAXIMUM));
  } catch {
    return {};
  }
}

// Only from an action.
export async function saveCart(cart: Cart): Promise<void> {
  (await cookies()).set(NAME, JSON.stringify(cart), { httpOnly: true, sameSite: "lax", secure: process.env.VERCEL === "1", maxAge: 60 * 60 * 24 * 7, path: "/" });
}

export async function howManyInCart(): Promise<number> {
  return Object.values(await readCart()).reduce((sum, n) => sum + n, 0);
}
