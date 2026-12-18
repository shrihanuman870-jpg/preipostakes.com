import type { Metadata } from "next";
import Link from "next/link";
import { AccessCodeForm } from "@/components/access-code-form";
import { getSession, isPaid } from "@/lib/data";
import { Eyebrow } from "@/components/ui";
import { PlanPicker } from "@/components/plan-picker";

export const metadata: Metadata = {
  title: "Membership plans: Pro from ₹199/month",
  description: "PreIPOStakes Pro and Elite plans: full company research, all alerts, video lessons and expert calls. Pro from ₹199/month billed yearly.",
  alternates: { canonical: "/plans" },
};

export default async function PlansPage() {
  const { userId, email, profile } = await getSession();
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-16">
      <div className="text-center">
        <Eyebrow>Membership plans</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight md:text-[44px]">Learn more. Decide better.</h1>
        <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-body">
          Plans cover information, education and support services only. Money for buying shares is never paid to
          PreIPOStakes.
        </p>
      </div>
      <PlanPicker
        loggedIn={Boolean(userId)}
        email={email}
        name={profile?.full_name ?? null}
        currentPlan={isPaid(profile) ? profile!.plan : "free"}
      />
      <div className="mx-auto mt-8 max-w-[420px] rounded-2xl border border-line bg-white p-5">
        <AccessCodeForm />
      </div>
      <p className="mt-8 text-center text-[14px] text-muted">
        Secure checkout by Razorpay: UPI, cards, net banking and wallets. GST invoice by email. Cancel any time; see the{" "}
        <Link href="/legal/refund" className="font-semibold text-gold-deep underline">refund policy</Link>.
      </p>
    </div>
  );
}
