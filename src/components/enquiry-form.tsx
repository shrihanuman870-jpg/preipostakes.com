"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitEnquiry } from "@/app/actions";

export function EnquiryForm({ companyId, loggedIn }: { companyId: string; loggedIn: boolean }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [state, action, pending] = useActionState(submitEnquiry, null);

  const field = "w-full rounded-xl border border-[#2C4157] bg-navy-2 px-4 py-3 text-[15px] text-white placeholder:text-[#8FA1B3]";

  return (
    <div className="rounded-3xl bg-navy p-6 text-white">
      <h2 className="font-display text-xl font-bold">Interested in this company?</h2>
      <p className="mt-1.5 text-[14px] leading-relaxed text-mist">
        Send an enquiry. No payment is taken on this website; our team calls you and takes it forward offline.
      </p>

      {!loggedIn ? (
        <Link href="/login" className="mt-5 block rounded-xl bg-gold py-3.5 text-center font-bold text-navy hover:brightness-95">
          Log in to send an enquiry
        </Link>
      ) : state?.ok ? (
        <p className="mt-5 rounded-xl bg-navy-2 p-4 text-[15px] text-gold">{state.message}</p>
      ) : (
        <form action={action} className="mt-5 flex flex-col gap-4">
          <input type="hidden" name="company_id" value={companyId} />
          <input type="hidden" name="side" value={side} />
          <div className="flex rounded-xl bg-navy-2 p-1" role="group" aria-label="Buy or sell">
            {(["buy", "sell"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSide(s)}
                aria-pressed={side === s}
                className={`min-h-11 flex-1 rounded-lg text-sm font-semibold ${side === s ? "bg-white text-navy" : "text-mist"}`}
              >
                I want to {s}
              </button>
            ))}
          </div>
          <label className="text-[13px] text-mist">
            Number of shares
            <input name="quantity" type="number" min="1" required placeholder="e.g. 500" className={`mt-1.5 ${field}`} />
          </label>
          <label className="text-[13px] text-mist">
            Preferred price per share (optional)
            <input name="preferred_price" type="number" min="0" step="0.01" placeholder="₹" className={`mt-1.5 ${field}`} />
          </label>
          <label className="text-[13px] text-mist">
            Mobile number
            <input name="phone" type="tel" required placeholder="+91" className={`mt-1.5 ${field}`} />
          </label>
          <label className="text-[13px] text-mist">
            Best time to call
            <select name="call_time" className={`mt-1.5 ${field}`} defaultValue="">
              <option value="">Any time</option>
              <option>Morning (10–1)</option>
              <option>Afternoon (1–4)</option>
              <option>Evening (4–7)</option>
            </select>
          </label>
          <label className="flex gap-3 text-[13px] leading-relaxed text-mist">
            <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 shrink-0" />
            <span>
              I have read the <Link href="/legal/risk" className="text-gold underline">risk disclosure</Link> and understand
              no returns are guaranteed. I will never pay into a personal bank account.
            </span>
          </label>
          {state && !state.ok && <p className="text-[14px] text-[#FFB4A8]">{state.message}</p>}
          <button disabled={pending} className="min-h-12 rounded-xl bg-gold font-bold text-navy hover:brightness-95 disabled:opacity-60">
            {pending ? "Sending…" : `Send ${side} enquiry`}
          </button>
        </form>
      )}
    </div>
  );
}
