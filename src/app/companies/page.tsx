import type { Metadata } from "next";
import Link from "next/link";
import { getCompanies, getMyUpvotes } from "@/lib/data";
import { CompanyFeed } from "@/components/company-feed";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = {
  title: "Unlisted & pre-IPO companies",
  description: "Browse and upvote India's most-watched unlisted and pre-IPO companies.",
};

export default async function CompaniesPage() {
  const [companies, voted] = await Promise.all([getCompanies(), getMyUpvotes()]);
  return (
    <div className="mx-auto max-w-[1000px] px-5 py-14">
      <Eyebrow>Company library</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">Unlisted &amp; pre-IPO companies</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-body">
        Ranked by member upvotes. Upvote the companies you&apos;re watching; open any company for its full profile.
        Prices are indicative and updated manually.{" "}
        <Link href="/leaderboard" className="font-semibold text-gold-deep underline">See this week&apos;s leaderboard</Link>
      </p>
      <div className="mt-10">
        <CompanyFeed companies={companies} voted={[...voted]} />
      </div>
    </div>
  );
}
