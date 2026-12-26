import { LOCALE, TIME_ZONE } from "@/lib/config";

// "Dec 26, 2:05 PM"
export function showMoment(f: string): string {
  return new Date(f).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TIME_ZONE });
}
