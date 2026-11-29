"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
  }

  async function emailLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    setStatus(error ? "error" : "sent");
  }

  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={google}
        className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-line-2 bg-white text-[15.5px] font-semibold hover:border-navy"
      >
        <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M17.6 9.2c0-.6-.1-1.2-.2-1.7H9v3.3h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z" fill="#4285F4" />
          <path d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 0 0 9 18z" fill="#34A853" />
          <path d="M3.9 10.7a5.4 5.4 0 0 1 0-3.4V5H.9a9 9 0 0 0 0 8z" fill="#FBBC05" />
          <path d="M9 3.6c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" fill="#EA4335" />
        </svg>
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-3 text-[13px] text-muted">
        <span className="h-px flex-1 bg-line" />
        or use email
        <span className="h-px flex-1 bg-line" />
      </div>

      {status === "sent" ? (
        <p className="rounded-xl bg-[#E3F4EC] p-4 text-[15px] text-[#0E6A4A]">Check your inbox: we&apos;ve sent you a sign-in link.</p>
      ) : (
        <form onSubmit={emailLink} className="flex flex-col gap-3">
          <label htmlFor="email" className="text-[14px] font-medium">Email address</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-12 rounded-xl border border-line-2 bg-white px-4 text-[15px]"
          />
          {status === "error" && <p className="text-[14px] text-[#9B1C1C]">Could not send the link. Please try again.</p>}
          <button disabled={status === "sending"} className="min-h-12 rounded-xl bg-navy font-semibold text-white hover:bg-navy-2 disabled:opacity-60">
            {status === "sending" ? "Sending…" : "Email me a sign-in link"}
          </button>
        </form>
      )}
    </div>
  );
}
