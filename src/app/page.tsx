import Link from "next/link";
import { getCompanies, getMyUpvotes, getPosts } from "@/lib/data";
import { inr } from "@/lib/format";
import { CompanyFeed } from "@/components/company-feed";
import { PostList } from "@/components/post-list";
import { CompanyMark, EmptyState, Eyebrow, RiskNote, SectionTitle } from "@/components/ui";

export default async function Home() {
  const [companies, voted, news] = await Promise.all([getCompanies(), getMyUpvotes(), getPosts("news", { limit: 6 })]);
  const featured = companies.find((c) => c.is_featured) ?? companies[0];

  return (
    <>
      {/* Hero */}
      <section className="bg-navy">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 pt-14 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
          <div>
            <span className="inline-block rounded-full border border-[#3A4E63] px-3.5 py-1.5 text-[13px] font-semibold tracking-wide text-gold">
              LEARN &amp; EARN · UNLISTED &amp; PRE-IPO
            </span>
            <h1 className="mt-6 font-display text-[40px] font-bold leading-[1.06] tracking-[-0.03em] text-white md:text-[58px]">
              Understand a company <span className="text-gold">before it lists.</span>
            </h1>
            <p className="mt-5 max-w-[560px] text-[17px] leading-relaxed text-mist md:text-lg">
              The discovery platform for India&apos;s pre-IPO market. Daily pre-IPO news, company research, real investor
              stories and expert calls, so you invest with your eyes open.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="rounded-xl bg-gold px-6 py-3.5 text-[15.5px] font-bold text-navy hover:brightness-95">
                Join free
              </Link>
              <Link href="/companies" className="rounded-xl border border-[#3A4E63] px-6 py-3.5 text-[15.5px] font-semibold text-white hover:border-mist">
                Explore companies →
              </Link>
            </div>
            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-mist">
              <li>✓ {companies.length} companies covered</li>
              <li>✓ Daily pre-IPO news</li>
              <li>✓ No assured-return claims, ever</li>
            </ul>
          </div>

          {featured && (
            <div className="rounded-3xl border border-navy-line bg-navy-2 p-6">
              <div className="flex items-center justify-between">
                <Eyebrow light>Company of the day</Eyebrow>
                <span className="text-[12px] text-[#8FA1B3]">Indicative · not live</span>
              </div>
              <div className="mt-5 flex items-center gap-4">
                <CompanyMark company={featured} size={64} />
                <div className="min-w-0">
                  <div className="font-display text-xl font-bold text-white">{featured.name}</div>
                  <div className="text-[14px] text-mist">{featured.sector}</div>
                </div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-[#DCE3EA]">{featured.tagline}</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-navy p-4">
                  <div className="text-[12px] text-[#8FA1B3]">Indicative price</div>
                  <div className="mt-1 font-display text-xl font-bold text-white">{inr(featured.indicative_price) ?? "On request"}</div>
                </div>
                <div className="rounded-xl bg-navy p-4">
                  <div className="text-[12px] text-[#8FA1B3]">Upvotes</div>
                  <div className="mt-1 font-display text-xl font-bold text-gold">{featured.upvotes ?? 0}</div>
                </div>
              </div>
              <Link href={`/companies/${featured.slug}`} className="mt-5 block rounded-xl bg-white py-3.5 text-center text-[15px] font-semibold text-navy hover:bg-ivory">
                Read the full profile
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Feed + news */}
      <section className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 lg:grid-cols-[1.7fr_1fr]">
        <div>
          <SectionTitle eyebrow="Trending this week" title="Most upvoted companies">
            <Link href="/companies" className="text-[15px] font-semibold text-gold-deep hover:underline">
              See all →
            </Link>
          </SectionTitle>
          <CompanyFeed companies={companies} voted={[...voted]} limit={8} />
        </div>
        <aside>
          <div className="sticky top-24 rounded-3xl border border-line bg-white p-6">
            <Eyebrow>Today in pre-IPO</Eyebrow>
            <h2 className="mt-2 font-display text-2xl font-bold">Daily news</h2>
            {news.length ? (
              <PostList posts={news} compact />
            ) : (
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                IPO filings, funding rounds, valuation changes and SEBI updates on unlisted companies, summarised every
                morning. Coming soon.
              </p>
            )}
            <Link href="/news" className="mt-4 inline-block text-[15px] font-semibold text-gold-deep hover:underline">
              All news →
            </Link>
          </div>
        </aside>
      </section>

      {/* What you get */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1240px] px-5 py-20">
          <SectionTitle eyebrow="Why PreIPOStakes" title="Everything you need to understand pre-IPO investing" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Company research", "Business model, promoters, investors, valuation history and the risks, on one page."],
              ["Daily pre-IPO news", "Only unlisted and IPO-pipeline news, summarised in plain words, tagged to each company."],
              ["Investor success stories", "Real investors share what they bought, when, and what they learned, with proof."],
              ["Learn Academy", "Short courses: demat transfers, DRHPs, lock-in rules and tax on unlisted shares."],
              ["Expert calls", "Book a 30-minute call to understand a company, the process and the risks."],
              ["Buy or sell enquiries", "Interested in a company? Send an enquiry and our team calls you to take it forward offline."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-line p-6">
                <h3 className="font-display text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-body">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stories teaser */}
      <section className="mx-auto max-w-[1240px] px-5 py-20">
        <SectionTitle eyebrow="Success stories" title="Investors who got in early">
          <Link href="/stories" className="text-[15px] font-semibold text-gold-deep hover:underline">
            Read stories →
          </Link>
        </SectionTitle>
        <EmptyState
          title="First stories publishing soon"
          text="Every story is from a real investor, shared with consent and verified with a deal note or demat statement."
        />
      </section>

      {/* Plans */}
      <section className="bg-navy text-white">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-10 px-5 py-20">
          <div className="min-w-[280px] flex-1">
            <Eyebrow light>Membership</Eyebrow>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-[38px]">Go deeper with Pro or Elite</h2>
            <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-mist">
              Unlimited research, every news summary, alerts on your watchlist, investor stories and expert calls. Paid
              securely with Razorpay. Fees cover information services only; we never collect money for shares.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="w-48 rounded-2xl border border-navy-line bg-navy-2 p-6">
              <div className="text-[14px] text-mist">Pro</div>
              <div className="mt-1 font-display text-3xl font-bold">₹499<span className="text-sm font-medium text-mist">/mo</span></div>
            </div>
            <div className="w-48 rounded-2xl bg-gold p-6 text-navy">
              <div className="text-[14px] font-semibold">Elite</div>
              <div className="mt-1 font-display text-3xl font-bold">₹1,499<span className="text-sm font-medium">/mo</span></div>
            </div>
            <Link href="/plans" className="self-center rounded-xl bg-white px-6 py-3.5 text-[15px] font-semibold text-navy hover:bg-ivory">
              Compare plans
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-14">
        <RiskNote />
      </section>
    </>
  );
}
