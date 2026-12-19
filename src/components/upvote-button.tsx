"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toggleUpvote } from "@/app/actions";

export function UpvoteButton({ companyId, count, voted }: { companyId: string; count: number; voted: boolean }) {
  const router = useRouter();
  // Local state: the tap shows instantly, the server saves in the background, and we roll back if it fails.
  const [state, setState] = useState({ count, voted });
  const busy = useRef(false);

  return (
    <button
      type="button"
      aria-pressed={state.voted}
      aria-label={`Upvote, ${state.count} votes`}
      onClick={async () => {
        if (busy.current) return;
        busy.current = true;
        const before = state;
        setState({ count: state.count + (state.voted ? -1 : 1), voted: !state.voted });
        try {
          const res = await toggleUpvote(companyId);
          if (!res.ok) {
            setState(before);
            if (res.message === "login") router.push("/login");
          }
        } catch {
          setState(before);
        } finally {
          busy.current = false;
        }
      }}
      className={`flex min-h-11 min-w-14 touch-manipulation select-none active:scale-95 flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 text-sm font-bold transition ${
        state.voted ? "border-navy bg-navy text-gold" : "border-line-2 bg-white text-ink hover:border-navy"
      }`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 4l9 14H3z" />
      </svg>
      {state.count}
    </button>
  );
}
