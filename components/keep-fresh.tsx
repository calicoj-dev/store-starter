"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Reads the page again every 4 seconds, so new things show up by themselves.
export function KeepFresh() {
  const router = useRouter();
  useEffect(() => {
    const clock = setInterval(() => document.visibilityState === "visible" && router.refresh(), 4_000);
    return () => clearInterval(clock);
  }, [router]);
  return null;
}
