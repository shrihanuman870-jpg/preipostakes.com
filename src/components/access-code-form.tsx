"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { redeemAccessCode } from "@/app/actions";

export function AccessCodeForm({ dark = false }: { dark?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await redeemAccessCode(code);
          if (!res.ok && res.message === "login") return router.push("/login");
          setMsg({ ok: res.ok, text: res.message });
          if (res.ok) {
            setCode("");
            router.refresh();
          }
        });
      }}
    >
      <label htmlFor="access-code" className={`text-[13.5px] font-medium ${dark ? "text-mist" : "text-body"}`}>
        Have a team access code?
      </label>
      <div className="flex gap-2">
        <input
          id="access-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          placeholder="Enter code"
          className={`min-h-11 w-full min-w-0 flex-1 rounded-xl border px-3.5 text-[15px] ${dark ? "border-white/20 bg-white/10 text-white placeholder:text-mist" : "border-line-2 bg-white text-ink"}`}
        />
        <button disabled={pending || !code.trim()} className="min-h-11 shrink-0 rounded-xl bg-gold px-4 text-sm font-bold text-navy disabled:opacity-60">
          {pending ? "Checking…" : "Apply"}
        </button>
      </div>
      {msg && (
        <p role="status" className={`text-[13.5px] ${msg.ok ? (dark ? "text-[#7BE3A8]" : "text-good") : "text-[#E5484D]"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
