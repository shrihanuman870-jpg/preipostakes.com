import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RiskNote } from "@/components/ui";

const PAGES: Record<string, { title: string; sections: [string, string][] }> = {
  terms: {
    title: "Customer Agreement (summary)",
    sections: [
      ["Who we are", "PreIPOStakes.com is run by Adv. Sachin Kokane as sole proprietor. It provides information about unlisted and pre-IPO companies and, where legally permissible, introduces prospective buyers and sellers."],
      ["What we are not", "We are not a recognised stock exchange, depository, clearing corporation, stockbroker, investment adviser, research analyst or merchant banker. We do not run a trading marketplace, display executable orders, match orders, or collect or pool money for buying shares."],
      ["Enquiries", "Buy and sell enquiries are requests for a call. Any transaction is agreed directly between buyer and seller under their own documents, and shares move only demat-to-demat. Never pay money for shares into a personal bank account."],
      ["Memberships", "Paid plans cover information, education and support services only. Fees, renewal and refund terms are shown before you pay."],
      ["Your responsibilities", "Verify the company, the ISIN, the share class, transfer restrictions and the seller's ownership. Seek independent legal, tax and financial advice where needed."],
      ["Law and jurisdiction", "This agreement is governed by the laws of India. Courts at [City], Maharashtra have jurisdiction. The full Customer Agreement is available on request."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["What we collect", "Your name, email and photo from Google sign-in, phone number, enquiries, watchlist and votes, payment records from Razorpay, and KYC documents only when you choose to upload them."],
      ["How we use it", "To run your account and membership, call you about your enquiries, send alerts and receipts, and meet legal obligations. We never sell your data."],
      ["Where it is stored", "In Supabase (database and private file storage) with access limited to you and authorised staff. Card and UPI details are handled by Razorpay and never reach our servers."],
      ["Your rights", "You can ask us to correct or delete your data by writing to the grievance officer named in the footer."],
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    sections: [
      ["Cancelling a plan", "You can cancel auto-renewal any time from your dashboard or by email. You keep access until the end of the period you paid for."],
      ["Refunds", "Membership fees are refundable within 7 days of first purchase if you have not booked an expert call or downloaded paid reports. Refunds go back to the original payment method within 7–10 working days."],
      ["One-time services", "Expert calls can be rescheduled up to 24 hours before the slot. Completed calls and delivered reports are not refundable."],
      ["Share transactions", "PreIPOStakes never receives money for shares, so refunds for share purchases are handled by the counterparty under your deal documents."],
    ],
  },
  risk: {
    title: "Risk Disclosure",
    sections: [
      ["Unlisted shares are high risk", "They have limited liquidity, uncertain valuation, limited public information and restrictions on transfer. An IPO may be delayed, priced below what you paid, or never happen. You can lose your entire investment."],
      ["No exchange protection", "Transactions in unlisted shares are not exchange-traded, so exchange investor-protection funds and grievance mechanisms do not apply. SEBI has cautioned investors about unauthorised platforms dealing in unlisted securities."],
      ["Indicative prices", "Prices on this site are indicative, entered manually, and are not live quotes or offers."],
      ["Stories and past results", "Investor stories describe past outcomes of real people. They are not a promise or prediction of your returns."],
      ["Lock-in", "Pre-IPO shareholders usually face a lock-in (commonly six months) after listing, during which shares cannot be sold."],
      ["Not advice", "Nothing on this site is investment, legal or tax advice. Make your own decisions and consult qualified advisers."],
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(PAGES).map((page) => ({ page }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[page]">): Promise<Metadata> {
  const { page } = await params;
  return { title: PAGES[page]?.title ?? "Legal", alternates: { canonical: `/legal/${page}` } };
}

export default async function LegalPage({ params }: PageProps<"/legal/[page]">) {
  const { page } = await params;
  const doc = PAGES[page];
  if (!doc) notFound();
  return (
    <article className="mx-auto max-w-[760px] px-5 py-14">
      <h1 className="font-display text-4xl font-bold tracking-tight">{doc.title}</h1>
      <p className="mt-3 text-[14px] text-muted">Draft for review by the proprietor&apos;s counsel before launch.</p>
      <div className="mt-10 flex flex-col gap-8">
        {doc.sections.map(([h, t]) => (
          <section key={h}>
            <h2 className="font-display text-xl font-semibold">{h}</h2>
            <p className="mt-2 text-[16px] leading-relaxed text-body">{t}</p>
          </section>
        ))}
      </div>
      {page === "risk" && (
        <div className="mt-10">
          <RiskNote />
        </div>
      )}
    </article>
  );
}
