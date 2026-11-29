"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/actions";

export function ProfileForm({ fullName, phone }: { fullName: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="mt-4 flex flex-col gap-3">
      <label className="text-[13px] text-muted">
        Full name
        <input name="full_name" defaultValue={fullName} className="mt-1 min-h-11 w-full rounded-xl border border-line-2 px-4 text-[15px] text-ink" />
      </label>
      <label className="text-[13px] text-muted">
        Mobile number
        <input name="phone" type="tel" defaultValue={phone} placeholder="+91" className="mt-1 min-h-11 w-full rounded-xl border border-line-2 px-4 text-[15px] text-ink" />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="min-h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white hover:bg-navy-2 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </button>
        {state && <span className={`text-[14px] ${state.ok ? "text-good" : "text-[#9B1C1C]"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
