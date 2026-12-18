import type { Metadata } from "next";
import Link from "next/link";
import { getOpenSlots, getSession, includedCallsLeft } from "@/lib/data";
import { CALL_PRICE_INR } from "@/lib/razorpay";
import { CallBooker } from "@/components/call-booker";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = {
  title: "Book an expert call on unlisted shares",
  description: "Book a 30-minute call with an expert to understand an unlisted company, the buying process, documents and risks.",
  alternates: { canonical: "/calls" },
};

export default async function CallsPage() {
  const { userId, email, profile } = await getSession();
  const [slots, included] = await Promise.all([userId ? getOpenSlots() : Promise.resolve([]), includedCallsLeft(userId)]);
  return (
    <div className="mx-auto max-w-[1100px] px-5 py-14">
      <Eyebrow>Expert calls</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">Talk to an expert</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-body">
        A 30-minute call on Google Meet to understand a company, the buying and transfer process, documents, tax and risks.
        Elite members get one call a month included; anyone else can book for ₹{CALL_PRICE_INR.toLocaleString("en-IN")}.
      </p>
      <div className="mt-10">
        {userId ? (
          <CallBooker slots={slots} included={included} price={CALL_PRICE_INR} email={email} name={profile?.full_name ?? null} phone={profile?.phone ?? null} />
        ) : (
          <Link href="/login?next=/calls" className="inline-block rounded-xl bg-navy px-6 py-3.5 font-semibold text-white">Log in to see available slots</Link>
        )}
      </div>
    </div>
  );
}
