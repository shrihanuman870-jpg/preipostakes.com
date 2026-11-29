"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { hideComment, postComment } from "@/app/actions";
import type { CommentRow } from "@/lib/data";
import { shortDate } from "@/lib/format";

export function Comments({ companyId, comments, loggedIn, staff }: { companyId: string; comments: CommentRow[]; loggedIn: boolean; staff: boolean }) {
  const [state, action, pending] = useActionState(postComment, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <section className="rounded-3xl border border-line bg-white p-7">
      <h2 className="font-display text-xl font-bold">Discussion</h2>
      <p className="mt-1 text-[14px] text-muted">Share what you know about the company. No tips, return promises or phone numbers.</p>
      {loggedIn ? (
        <form ref={formRef} action={action} className="mt-4 flex flex-col gap-3">
          <input type="hidden" name="company_id" value={companyId} />
          <label htmlFor="comment" className="sr-only">Your comment</label>
          <textarea id="comment" name="body" rows={3} required placeholder="What do you think about this company?" className="rounded-xl border border-line-2 p-4 text-[15px]" />
          <div className="flex items-center gap-3">
            <button disabled={pending} className="min-h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white hover:bg-navy-2 disabled:opacity-60">
              {pending ? "Posting…" : "Post comment"}
            </button>
            {state && <span className={`text-[14px] ${state.ok ? "text-good" : "text-[#9B1C1C]"}`}>{state.message}</span>}
          </div>
        </form>
      ) : (
        <Link href="/login" className="mt-4 inline-block text-[15px] font-semibold text-gold-deep underline">Log in to join the discussion</Link>
      )}
      <ul className="mt-6 flex flex-col divide-y divide-line">
        {comments.map((c) => (
          <li key={c.id} className="py-4">
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <span className="font-semibold text-ink">{c.author}</span>
              {c.is_member && <span className="rounded-full bg-navy px-2 py-0.5 text-[11px] font-semibold text-gold">Member</span>}
              <span>· {shortDate(c.created_at)}</span>
              {staff && (
                <form action={hideComment} className="ml-auto">
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-[12px] text-[#9B1C1C] underline">Hide</button>
                </form>
              )}
            </div>
            <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-body">{c.body}</p>
          </li>
        ))}
        {comments.length === 0 && <li className="py-4 text-[15px] text-muted">No comments yet. Start the discussion.</li>}
      </ul>
    </section>
  );
}
