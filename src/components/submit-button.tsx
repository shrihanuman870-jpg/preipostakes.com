"use client";

import { useFormStatus } from "react-dom";

/** Submit button that shows a spinner and blocks double submits while the form's server action runs. */
export function SubmitButton({ children, pendingText = "Working…", className = "" }: { children: React.ReactNode; pendingText?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={`inline-flex items-center justify-center gap-2 disabled:cursor-wait disabled:opacity-70 ${className}`}>
      {pending && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {pending ? pendingText : children}
    </button>
  );
}
