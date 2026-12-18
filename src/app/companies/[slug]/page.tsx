import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAlerts, getComments, getCompany, getCompanyProfile, getMyUpvotes, getMyWatchlist, getPosts, getSession, isPaid } from "@/lib/data";
import { AlertList } from "@/components/alert-list";
import { abs, jsonLd, SITE_NAME } from "@/lib/site";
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
  const short = company.name.replace(/\s*\(.*\)/, "");
  const alias = company.name.match(/\((.*)\)/)?.[1];
  const label = alias ? `${alias} (${short})` : short;
  const price = inr(company.indicative_price);
  const title = `${label} unlisted share price, profile & alerts`;
  const description = `${label} unlisted shares${price ? `: indicative price ${price}` : ""}. ${company.tagline}. Key numbers, risks, IPO status, latest alerts and news.`;
  return {
    title,
    description,
    alternates: { canonical: `/companies/${slug}` },
    openGraph: { type: "website", url: `/companies/${slug}`, title, description },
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
  const [news, comments, profile, alerts] = await Promise.all([
    getPosts("news", { companyId: company.id, limit: 5 }),
    getComments(company.id),
    getCompanyProfile(company.id, company.slug),
    getAlerts({ companyId: company.id }),
  ]);
  const critical = alerts.filter((a) => a.severity === "critical");
  const paid = isPaid(session.profile);

  const glance: [string, string | null][] = [
    ["Founded", profile?.founded ?? null],
    ["Headquarters", profile?.headquarters ?? null],
    ["Sector", company.sector],
    ["ISIN", company.isin],
  ];
  const metrics = profile?.key_metrics ?? [];
  const shownMetrics = paid ? metrics : metrics.slice(0, 3);
  const shownAlerts = paid ? alerts : alerts.slice(0, 3);

  const facts: [string, string][] = [
    ["Indicative price", inr(company.indicative_price) ?? "On request"],
    ["Minimum investment", company.indicative_price && company.min_lot ? inr(company.indicative_price * company.min_lot)! : "On request"],
    ["Minimum lot", company.min_lot ? `${company.min_lot} shares` : "On request"],
    ["Valuation", company.valuation_text ?? "—"],
    ["IPO status", company.ipo_status ?? "—"],
  ];

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: company.name,
      description: company.about ?? company.tagline,
      url: profile?.website ? `https://${profile.website.replace(/^https?:\/\//, "")}` : undefined,
      foundingDate: profile?.founded ?? undefined,
      address: profile?.headquarters ? { "@type": "PostalAddress", addressLocality: profile.headquarters, addressCountry: "IN" } : undefined,
      identifier: company.isin ? { "@type": "PropertyValue", propertyID: "ISIN", value: company.isin } : undefined,
      founder: people.length ? people.map((p) => ({ "@type": "Person", name: p.name, jobTitle: p.role })) : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: abs("/") },
        { "@type": "ListItem", position: 2, name: "Companies", item: abs("/companies") },
        { "@type": "ListItem", position: 3, name: company.name, item: abs(`/companies/${company.slug}`) },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <nav className="mb-6 text-[14px] text-muted" aria-label="Breadcrumb">
        <Link href="/companies" className="hover:text-ink">Companies</Link> / {company.sector}
      </nav>

      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-6">
          <section className="rise relative overflow-hidden rounded-3xl text-white" style={{ background: `linear-gradient(120deg, #0B1B2B 0%, #0B1B2B 40%, ${company.brand_color} 140%)` }}>
            <div aria-hidden="true" className="mesh absolute -right-20 -top-20 h-72 w-72 rounded-full opacity-40 blur-3xl" style={{ background: company.brand_color }} />
            <div className="relative flex flex-wrap items-center gap-4 p-5 sm:gap-5 sm:p-7 md:p-9">
              <span className="sm:hidden"><CompanyMark company={company} size={60} /></span>
              <span className="hidden sm:block"><CompanyMark company={company} size={84} /></span>
              <div className="min-w-0 flex-[1_1_220px]">
                <h1 className="font-display text-[23px] font-bold sm:text-[28px] leading-tight tracking-tight md:text-[34px]">{company.name}</h1>
                <p className="mt-1 text-[15.5px] text-mist">{company.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
                  <span className="rounded-full bg-white/10 px-3 py-1">{company.sector}</span>
                  {company.isin && <span className="rounded-full bg-white/10 px-3 py-1">ISIN {company.isin}</span>}
                  {company.ipo_status && <span className="rounded-full bg-gold px-3 py-1 font-semibold text-navy">{company.ipo_status}</span>}
                </div>
              </div>
              <div className="w-full border-t border-white/10 pt-4 sm:w-auto sm:border-0 sm:pt-0 sm:text-right">
                <div className="text-[12px] uppercase tracking-wider text-mist">Indicative price</div>
                <div className="font-display text-[32px] font-bold text-gold sm:text-4xl">{inr(company.indicative_price) ?? "On request"}</div>
                {company.price_updated_at && <div className="text-[12.5px] text-mist">Updated {shortDate(company.price_updated_at)} · not a live quote</div>}
              </div>
            </div>
            <div className="relative flex flex-wrap items-center gap-3 border-t border-white/10 px-5 py-4 sm:px-7 md:px-9">
              <WatchButton companyId={company.id} watching={watchlist.some((w) => w.id === company.id)} />
              <UpvoteButton companyId={company.id} count={company.upvotes ?? 0} voted={voted.has(company.id)} />
              <span className="hidden text-[13px] text-mist sm:ml-auto sm:inline">Upvote if you&apos;re watching this company</span>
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

          {critical.length > 0 && (
            <section role="alert" className="rounded-3xl border-2 border-[#F3B8B2] bg-[#FDECEA] p-6">
              <div className="flex items-center gap-2 font-display text-lg font-bold text-[#A3231A]">
                <span className="live-dot h-2.5 w-2.5 rounded-full bg-[#D93025]" aria-hidden="true" /> Critical alert
              </div>
              <ul className="mt-2 flex flex-col gap-1.5 text-[15px] text-[#5C1A14]">
                {critical.map((a) => (
                  <li key={a.id}><strong>{a.title}.</strong> {a.body}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Company profile</h2>
              {profile?.profile_updated_at && <span className="text-[13px] text-muted">Research updated {shortDate(profile.profile_updated_at)}</span>}
            </div>
            <p className="mt-3 text-[15.5px] leading-relaxed text-body">
              {company.about ?? `${company.name}: ${company.tagline}. The full profile is being prepared by our research team.`}
            </p>
            {company.business_model && (
              <>
                <h3 className="mt-6 font-display text-lg font-semibold">How it makes money</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-body">{company.business_model}</p>
              </>
            )}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-[14.5px] md:grid-cols-4">
              {glance.filter(([, v]) => v).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[12.5px] uppercase tracking-wider text-muted">{k}</dt>
                  <dd className="mt-0.5 font-semibold">{v}</dd>
                </div>
              ))}
              {profile?.website && (
                <div>
                  <dt className="text-[12.5px] uppercase tracking-wider text-muted">Website</dt>
                  <dd className="mt-0.5 font-semibold">
                    <a href={`https://${profile.website.replace(/^https?:\/\//, "")}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{profile.website}</a>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {metrics.length > 0 && (
            <section className="rounded-3xl bg-navy p-5 text-white sm:p-7">
              <h2 className="font-display text-xl font-bold">Key numbers</h2>
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
                {shownMetrics.map((m) => (
                  <div key={m.label} className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                    <div className="text-[12.5px] uppercase tracking-wider text-mist">{m.label}</div>
                    <div className="mt-1 font-display text-[19px] font-bold leading-tight text-gold sm:text-2xl">{m.value}</div>
                    {m.note && <div className="mt-0.5 text-[13px] text-mist">{m.note}</div>}
                  </div>
                ))}
              </div>
              {!paid && metrics.length > 3 && (
                <p className="mt-4 text-[14px] text-mist">
                  + {metrics.length - 3} more numbers for members. <Link href="/plans" className="font-semibold text-gold underline underline-offset-2">See plans</Link>
                </p>
              )}
            </section>
          )}

          {profile && (profile.risks.length > 0 || profile.strengths.length > 0) && (
            <section className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-line bg-white p-5 sm:p-7">
                <h2 className="font-display text-xl font-bold">What looks good</h2>
                {paid ? (
                  profile.strengths.length ? (
                    <ul className="mt-3 flex flex-col gap-2.5 text-[15px] leading-relaxed text-body">
                      {profile.strengths.map((t) => (
                        <li key={t} className="flex gap-2.5"><span className="mt-0.5 font-bold text-good">+</span>{t}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-[15px] text-muted">We don&apos;t see clear positives right now.</p>
                  )
                ) : (
                  <p className="mt-3 text-[15px] text-muted">
                    Our analysts&apos; view of the strengths is for members. <Link href="/plans" className="font-semibold text-ink underline underline-offset-2">Unlock with Pro</Link>
                  </p>
                )}
              </div>
              <div className="rounded-3xl border border-[#F3D9B0] bg-[#FFFaF1] p-5 sm:p-7">
                <h2 className="font-display text-xl font-bold">Risks to know</h2>
                <ul className="mt-3 flex flex-col gap-2.5 text-[15px] leading-relaxed text-body">
                  {profile.risks.map((t) => (
                    <li key={t} className="flex gap-2.5"><span className="mt-0.5 font-bold text-[#B26B00]">!</span>{t}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <section id="alerts" className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Alerts</h2>
              <Link href="/alerts" className="text-[14px] font-semibold text-ink underline underline-offset-2">All company alerts →</Link>
            </div>
            <AlertList alerts={shownAlerts} showCompany={false} />
            {!paid && alerts.length > 3 && (
              <p className="mt-4 text-[14px] text-muted">
                {alerts.length - 3} older alerts for members. Pro members also see alerts for their watchlist on the dashboard.{" "}
                <Link href="/plans" className="font-semibold text-ink underline underline-offset-2">See plans</Link>
              </p>
            )}
          </section>

          {paid ? (
            <>
              <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
                <h2 className="mb-4 font-display text-xl font-bold">Indicative price history</h2>
                <PriceChart points={prices} />
              </section>
              <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
                <h2 className="mb-4 font-display text-xl font-bold">Leadership</h2>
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
              title="Price history and leadership"
              text="Pro and Elite members see the indicative price history, leadership, all key numbers, our view of the strengths and the full alert history."
            />
          )}

          <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <h2 className="font-display text-xl font-bold">Latest news</h2>
            {news.length ? <PostList posts={news} compact /> : <p className="mt-3 text-[15px] text-muted">No news on this company yet.</p>}
          </section>

          {profile && profile.profile_sources.length > 0 && (
            <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
              <h2 className="font-display text-lg font-bold">Sources for this profile</h2>
              <ul className="mt-3 flex flex-col gap-1.5 text-[14.5px]">
                {profile.profile_sources.map((src) => (
                  <li key={src.url}>
                    <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-body underline underline-offset-2 hover:text-ink">{src.name} ↗</a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] text-muted">Figures come from public reports and may be unaudited or out of date. This is information, not investment advice.</p>
            </section>
          )}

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
