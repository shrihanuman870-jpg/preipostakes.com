"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleWatch } from "@/app/actions";

export function WatchButton({ companyId, watching }: { companyId: string; watching: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(watching);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        aria-pressed={on}
        onClick={() =>
          start(async () => {
            const res = await toggleWatch(companyId);
            if (!res.ok && res.message === "login") return router.push("/login");
            if (!res.ok) return setMsg(res.message);
            setOn(res.message === "added");
            setMsg("");
          })
        }
        className={`min-h-11 whitespace-nowrap rounded-xl border px-4 text-sm font-semibold ${on ? "border-navy bg-navy text-white" : "border-line-2 bg-white text-ink hover:border-navy"}`}
      >
        {on ? "✓ Watching" : "+ Watchlist"}
      </button>
      {msg && <p className="mt-2 max-w-[220px] text-[13px] text-[#9B1C1C]">{msg}</p>}
    </div>
  );
}
