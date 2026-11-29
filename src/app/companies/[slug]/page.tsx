import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getComments, getCompany, getMyUpvotes, getMyWatchlist, getPosts, getSession, isPaid } from "@/lib/data";
import { Comments } from "@/components/comments";
import { inr, shortDate } from "@/lib/format";
import { CompanyMark, Paywall, RiskNote } from "@/components/ui";
import { UpvoteButton } from "@/components/upvote-button";
import { WatchButton } from "@/components/watch-button";
import { EnquiryForm } from "@/components/enquiry-form";
import { PriceChart } from "@/components/price-chart";
import { PostList } from "@/components/post-list";

export async function generateMetadata({ params }: PageProps<"/companies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { company } = await getCompany(slug);
  if (!company) return {};
  return {
    title: `${company.name} unlisted shares`,
    description: `${company.name}: ${company.tagline}. Indicative price, profile, news and risks.`,
  };
}

export default async function CompanyPage({ params }: PageProps<"/companies/[slug]">) {
  const { slug } = await params;
  const [{ company, people, prices }, session, voted, watchlist] = await Promise.all([
    getCompany(slug),
    getSession(),
    getMyUpvotes(),
    getMyWatchlist(),
  ]);
  if (!company) notFound();
  const [news, comments] = await Promise.all([getPosts("news", { companyId: company.id, limit: 5 }), getComments(company.id)]);
  const paid = isPaid(session.profile);

  const facts: [string, string][] = [
    ["Indicative price", inr(company.indicative_price) ?? "On request"],
    ["Minimum investment", company.indicative_price && company.min_lot ? inr(company.indicative_price * company.min_lot)! : "On request"],
    ["Minimum lot", company.min_lot ? `${company.min_lot} shares` : "On request"],
    ["Valuation", company.valuation_text ?? "—"],
    ["IPO status", company.ipo_status ?? "—"],
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-10">
      <nav className="mb-6 text-[14px] text-muted" aria-label="Breadcrumb">
        <Link href="/companies" className="hover:text-ink">Companies</Link> / {company.sector}
      </nav>

      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-6">
          <section className="rise relative overflow-hidden rounded-3xl text-white" style={{ background: `linear-gradient(120deg, #0B1B2B 0%, #0B1B2B 40%, ${company.brand_color} 140%)` }}>
            <div aria-hidden="true" className="mesh absolute -right-20 -top-20 h-72 w-72 rounded-full opacity-40 blur-3xl" style={{ background: company.brand_color }} />
            <div className="relative flex flex-wrap items-center gap-5 p-7 md:p-9">
              <CompanyMark company={company} size={84} />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight md:text-[34px]">{company.name}</h1>
                <p className="mt-1 text-[15.5px] text-mist">{company.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
                  <span className="rounded-full bg-white/10 px-3 py-1">{company.sector}</span>
                  {company.isin && <span className="rounded-full bg-white/10 px-3 py-1">ISIN {company.isin}</span>}
                  {company.ipo_status && <span className="rounded-full bg-gold px-3 py-1 font-semibold text-navy">{company.ipo_status}</span>}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[12px] uppercase tracking-wider text-mist">Indicative price</div>
                <div className="font-display text-4xl font-bold text-gold">{inr(company.indicative_price) ?? "On request"}</div>
                {company.price_updated_at && <div className="text-[12.5px] text-mist">Updated {shortDate(company.price_updated_at)} · not a live quote</div>}
              </div>
            </div>
            <div className="relative flex items-center gap-3 border-t border-white/10 px-7 py-4 md:px-9">
              <WatchButton companyId={company.id} watching={watchlist.some((w) => w.id === company.id)} />
              <UpvoteButton companyId={company.id} count={company.upvotes ?? 0} voted={voted.has(company.id)} />
              <span className="ml-auto text-[13px] text-mist">Upvote if you&apos;re watching this company</span>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {facts.map(([k, v]) => (
              <div key={k} className="lift rounded-2xl border border-line bg-white p-4">
                <div className="text-[13px] text-muted">{k}</div>
                <div className="mt-1 text-[17px] font-bold">{v}</div>
              </div>
            ))}
          </section>

          <section className="rounded-3xl border border-line bg-white p-7">
            <h2 className="font-display text-xl font-bold">About</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-body">
              {company.about ?? `${company.name}: ${company.tagline}. The full profile is being prepared by our research team.`}
            </p>
            {company.business_model && (
              <>
                <h3 className="mt-6 font-display text-lg font-semibold">Business model</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-body">{company.business_model}</p>
              </>
            )}
          </section>

          {paid ? (
            <>
              <section className="rounded-3xl border border-line bg-white p-7">
                <h2 className="mb-4 font-display text-xl font-bold">Indicative price history</h2>
                <PriceChart points={prices} />
              </section>
              <section className="rounded-3xl border border-line bg-white p-7">
                <h2 className="mb-4 font-display text-xl font-bold">Board &amp; key people</h2>
                {people.length ? (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {people.map((p) => (
                      <li key={p.name} className="rounded-xl border border-line p-4">
                        <div className="font-semibold">{p.name}</div>
                        <div className="text-[14px] text-muted">{p.role}</div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[15px] text-muted">Being added by our research team.</p>
                )}
              </section>
            </>
          ) : (
            <Paywall
              title="Price history, board, investors and research"
              text="Pro and Elite members see the full profile: indicative price history, board and investors, research notes and documents."
            />
          )}

          <section className="rounded-3xl border border-line bg-white p-7">
            <h2 className="font-display text-xl font-bold">Latest news</h2>
            {news.length ? <PostList posts={news} compact /> : <p className="mt-3 text-[15px] text-muted">No news on this company yet.</p>}
          </section>

          <Comments
            companyId={company.id}
            comments={comments}
            loggedIn={Boolean(session.userId)}
            staff={Boolean(session.profile && session.profile.role !== "member")}
          />

          <RiskNote compact />
        </div>

        <aside className="min-w-0 flex-[1_1_340px] lg:sticky lg:top-24">
          <EnquiryForm companyId={company.id} loggedIn={Boolean(session.userId)} />
        </aside>
      </div>
    </div>
  );
}
