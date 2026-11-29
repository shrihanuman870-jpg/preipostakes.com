"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleUpvote } from "@/app/actions";

export function UpvoteButton({ companyId, count, voted }: { companyId: string; count: number; voted: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useOptimistic({ count, voted });

  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={state.voted}
      aria-label={`Upvote, ${state.count} votes`}
      onClick={() =>
        start(async () => {
          setState({ count: state.count + (state.voted ? -1 : 1), voted: !state.voted });
          const res = await toggleUpvote(companyId);
          if (!res.ok) router.push("/login");
        })
      }
      className={`flex min-h-11 min-w-14 flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 text-sm font-bold transition ${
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
