import type { Metadata } from "next";
import Link from "next/link";
import { getCompanies, getMyUpvotes } from "@/lib/data";
import { CompanyFeed } from "@/components/company-feed";
import { Eyebrow } from "@/components/ui";
import { Marquee } from "@/components/marquee";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Unlisted & pre-IPO companies",
  description: "Indicative share prices, profiles, key numbers, risks and alerts for India's top unlisted and pre-IPO companies: OYO, Zepto, PharmEasy, MSE and more.",
  alternates: { canonical: "/companies" },
};

export default async function CompaniesPage() {
  const [companies, voted] = await Promise.all([getCompanies(), getMyUpvotes()]);
  return (
    <div>
      <section className="grain relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" className="mesh pointer-events-none absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(circle, #E9C46A 0%, transparent 65%)" }} />
        <div className="relative mx-auto max-w-[1240px] px-5 py-16 md:py-20">
          <div className="rise"><Eyebrow light>Company library</Eyebrow></div>
          <h1 className="rise-2 mt-3 max-w-3xl font-display text-4xl font-bold tracking-tight md:text-6xl">
            {companies.length} unlisted companies, <span className="text-shine">one place.</span>
          </h1>
          <p className="rise-3 mt-4 max-w-2xl text-[17px] leading-relaxed text-mist">
            Ranked by member upvotes. Indicative prices from dealer quotes, updated by our team.{" "}
            <Link href="/leaderboard" className="font-semibold text-gold underline">See this week&apos;s leaderboard</Link>
          </p>
        </div>
      </section>
      <Marquee companies={companies} />
      <div className="mx-auto max-w-[1000px] px-5 py-12">
        <Reveal>
          <CompanyFeed companies={companies} voted={[...voted]} />
        </Reveal>
      </div>
    </div>
  );
}
