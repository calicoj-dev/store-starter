import { LOCALE } from "@/lib/config";

// 25000 -> "$25,000". Prices are saved in Colombian pesos, without cents.
export function showMoney(n: number): string {
  return "$" + new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(n);
}

// Reads what the person types: "$ 25,000", "25000", "25.000" or "25,000.00".
export function readMoney(text: string): number | null {
  if (text.includes("-")) return null;
  const n = Number(text.trim().replace(/[.,]\d{1,2}$/, "").replace(/\D/g, ""));
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
