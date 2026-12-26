"use client";

import { useFormStatus } from "react-dom";

// Turns off while the form is being sent, so two clicks don't post twice.
export function SubmitButton({ children, sending = "One moment…", className = "button w-full" }: { children: React.ReactNode; sending?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} disabled:opacity-50`} disabled={pending} aria-busy={pending}>
      {pending ? sending : children}
    </button>
  );
}
