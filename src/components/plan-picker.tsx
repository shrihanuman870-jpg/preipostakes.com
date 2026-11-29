"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PLANS } from "@/lib/format";
import type { Plan } from "@/lib/types";
import { loadCheckout } from "@/lib/checkout";

type Cycle = "monthly" | "yearly";

const FEATURES: Record<Plan, string[]> = {
  free: ["Company feed, upvotes and comments", "Daily news headlines + 3 summaries a day", "3-company watchlist", "Buy / sell enquiries"],
  pro: ["Everything in Explorer", "Full company profiles and price history", "Every news summary + morning digest", "All video lessons, insights and success stories", "Unlimited watchlist + price alerts"],
  elite: ["Everything in Pro", "1 expert call (30 min) every month, worth ₹999", "Members-only WhatsApp group", "Priority call-back on enquiries", "Early access to new company coverage"],
};

export function PlanPicker({ loggedIn, email, name, currentPlan }: { loggedIn: boolean; email: string | null; name: string | null; currentPlan: Plan }) {
  const router = useRouter();
  const [cycle, setCycle] = useState<Cycle>("yearly");
  const [busy, setBusy] = useState<Plan | null>(null);
  const [error, setError] = useState("");

  async function buy(plan: "pro" | "elite") {
    if (!loggedIn) return router.push("/login?next=/plans");
    setError("");
    setBusy(plan);
    try {
      const res = await fetch("/api/razorpay/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, cycle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not start checkout.");
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error("Could not load Razorpay. Check your connection.");
      new window.Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "PreIPOStakes",
        description: `${PLANS[plan].name} plan (${cycle})`,
        prefill: { email: email ?? undefined, name: name ?? undefined },
        theme: { color: "#0B1B2B" },
        handler: async (r: Record<string, string>) => {
          await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(r),
          });
          router.push("/dashboard?welcome=1");
          router.refresh();
        },
        modal: { ondismiss: () => setBusy(null) },
      }).open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(null);
    }
  }

  const card = (plan: Plan, highlight: boolean) => {
        const isCurrent = currentPlan === plan;
    return (
      <div
        key={plan}
        className={`flex flex-col gap-5 rounded-3xl p-8 ${highlight ? "bg-navy text-white shadow-[0_24px_48px_rgba(11,27,43,0.22)]" : "border border-line bg-white"}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">{plan === "free" ? "Explorer" : PLANS[plan].name}</h2>
            <p className={`mt-1 text-[14.5px] ${highlight ? "text-mist" : "text-muted"}`}>
              {plan === "free" ? "Start exploring" : plan === "pro" ? "For regular learners" : "For serious investors"}
            </p>
          </div>
          {highlight && <span className="rounded-full bg-gold px-2.5 py-1 text-[12px] font-bold text-navy">POPULAR</span>}
        </div>
        {plan === "free" ? (
          <div className="font-display text-[44px] font-bold leading-none">Free</div>
        ) : (
          <div>
            <div className="font-display text-[44px] font-bold leading-none">
              ₹{(cycle === "yearly" ? PLANS[plan].yearlyPerMonth : PLANS[plan].monthly).toLocaleString("en-IN")}
              <span className={`ml-1 text-base font-medium ${highlight ? "text-mist" : "text-muted"}`}>/month</span>
            </div>
            <div className={`mt-2 text-[13.5px] ${highlight ? "text-mist" : "text-muted"}`}>
              {cycle === "yearly" ? (
                <>
                  Billed ₹{PLANS[plan].yearly.toLocaleString("en-IN")} yearly ·{" "}
                  <strong className={highlight ? "text-gold" : "text-good"}>
                    save {Math.round((1 - PLANS[plan].yearlyPerMonth / PLANS[plan].monthly) * 100)}%
                  </strong>
                </>
              ) : (
                "Billed monthly · cancel any time"
              )}
            </div>
          </div>
        )}
        <ul className={`flex flex-1 flex-col gap-2.5 text-[15px] ${highlight ? "text-[#DCE3EA]" : "text-body"}`}>
          {FEATURES[plan].map((f) => (
            <li key={f}>✓ {f}</li>
          ))}
        </ul>
        {plan === "free" ? (
          <Link href={loggedIn ? "/dashboard" : "/login"} className="rounded-xl border border-line-2 py-3.5 text-center font-semibold hover:border-navy">
            {loggedIn ? "Your dashboard" : "Join free"}
          </Link>
        ) : isCurrent ? (
          <span className={`rounded-xl py-3.5 text-center font-semibold ${highlight ? "bg-navy-2" : "bg-ivory"}`}>Your current plan</span>
        ) : (
          <button
            type="button"
            onClick={() => buy(plan)}
            disabled={busy !== null}
            className={`min-h-12 rounded-xl font-bold disabled:opacity-60 ${highlight ? "bg-gold text-navy hover:brightness-95" : "bg-navy text-white hover:bg-navy-2"}`}
          >
            {busy === plan ? "Opening checkout…" : `Get ${PLANS[plan].name}`}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="mt-10">
      <div className="mx-auto mb-10 flex w-fit rounded-xl border border-line bg-white p-1" role="group" aria-label="Billing cycle">
        {(["monthly", "yearly"] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cycle === c}
            onClick={() => setCycle(c)}
            className={`min-h-11 rounded-lg px-6 text-[14.5px] font-semibold ${cycle === c ? "bg-navy text-white" : "text-body"}`}
          >
            {c === "monthly" ? "Monthly" : "Yearly · save up to 60%"}
          </button>
        ))}
      </div>
      {error && <p className="mb-6 text-center text-[15px] text-[#9B1C1C]">{error}</p>}
      <div className="grid items-stretch gap-6 md:grid-cols-3">
        {card("free", false)}
        {card("pro", true)}
        {card("elite", false)}
      </div>
    </div>
  );
}
