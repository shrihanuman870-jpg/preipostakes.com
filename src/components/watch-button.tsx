"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toggleWatch } from "@/app/actions";

export function WatchButton({ companyId, watching }: { companyId: string; watching: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(watching);
  const [msg, setMsg] = useState("");
  const busy = useRef(false);

  return (
    <div>
      <button
        type="button"
        aria-pressed={on}
        onClick={async () => {
          if (busy.current) return;
          busy.current = true;
          const before = on;
          setOn(!before); // show the change instantly
          setMsg("");
          try {
            const res = await toggleWatch(companyId);
            if (!res.ok) {
              setOn(before);
              if (res.message === "login") return router.push("/login");
              return setMsg(res.message);
            }
            setOn(res.message === "added");
          } catch {
            setOn(before);
          } finally {
            busy.current = false;
          }
        }}
        className={`min-h-11 touch-manipulation select-none whitespace-nowrap rounded-xl transition active:scale-95 border px-4 text-sm font-semibold ${on ? "border-navy bg-navy text-white" : "border-line-2 bg-white text-ink hover:border-navy"}`}
      >
        {on ? "✓ Watching" : "+ Watchlist"}
      </button>
      {msg && <p className="mt-2 max-w-[220px] text-[13px] text-[#9B1C1C]">{msg}</p>}
    </div>
  );
}
