"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Slot } from "@/lib/data";
import { loadCheckout } from "@/lib/checkout";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

export function CallBooker({ slots, included, price, email, name, phone: savedPhone }: { slots: Slot[]; included: number; price: number; email: string | null; name: string | null; phone: string | null }) {
  const router = useRouter();
  const [slotId, setSlotId] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [phone, setPhone] = useState(savedPhone ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const days = [...new Set(slots.map((s) => day(s.starts_at)))];

  async function book() {
    if (!slotId || topic.trim().length < 5 || phone.trim().length < 10) return setMsg("Pick a slot, add your question and a mobile number.");
    setBusy(true);
    setMsg("");
    const payload = { slotId, topic, phone };
    try {
      if (included > 0) {
        const r = await fetch("/api/calls/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        router.push("/dashboard?booked=1");
        return router.refresh();
      }
      const r = await fetch("/api/calls/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error("Could not load Razorpay.");
      new window.Razorpay({
        key: d.keyId,
        order_id: d.orderId,
        amount: d.amount,
        currency: "INR",
        name: "PreIPOStakes",
        description: "Expert call (30 min)",
        prefill: { email: email ?? undefined, name: name ?? undefined, contact: phone },
        theme: { color: "#0B1B2B" },
        handler: async (res: Record<string, string>) => {
          const v = await fetch("/api/calls/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(res) });
          const vd = await v.json();
          if (!v.ok) { setMsg(vd.error); setBusy(false); return; }
          router.push("/dashboard?booked=1");
          router.refresh();
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  if (!slots.length) {
    return <p className="rounded-2xl border border-dashed border-line-2 bg-white p-8 text-center text-muted">No open slots right now. New slots are added every week.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="flex flex-col gap-5">
        {days.map((d) => (
          <div key={d}>
            <h3 className="mb-2 font-display font-semibold">{d}</h3>
            <div className="flex flex-wrap gap-2">
              {slots.filter((s) => day(s.starts_at) === d).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={slotId === s.id}
                  onClick={() => setSlotId(s.id)}
                  className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${slotId === s.id ? "border-navy bg-navy text-white" : "border-line-2 bg-white hover:border-navy"}`}
                >
                  {time(s.starts_at)} · {s.expert_name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-6">
        <label className="text-[13.5px] font-medium text-body">
          What would you like to discuss?
          <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={4} placeholder="e.g. How does the NSE lock-in work, and what documents do I need?" className="mt-1 w-full rounded-xl border border-line-2 p-3 text-[15px]" />
        </label>
        <label className="text-[13.5px] font-medium text-body">
          Mobile number
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="+91" className="mt-1 min-h-11 w-full rounded-xl border border-line-2 px-3 text-[15px]" />
        </label>
        <p className="text-[13px] leading-relaxed text-muted">Calls are educational: how the market works, process, documents and risks. They are not personal buy/sell advice.</p>
        {msg && <p className="text-[14px] text-[#9B1C1C]">{msg}</p>}
        <button type="button" onClick={book} disabled={busy} className="min-h-12 rounded-xl bg-gold font-bold text-navy hover:brightness-95 disabled:opacity-60">
          {busy ? "Booking…" : included > 0 ? "Book (included in Elite)" : `Pay ₹${price.toLocaleString("en-IN")} & book`}
        </button>
      </div>
    </div>
  );
}
