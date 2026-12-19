import Link from "next/link";
import { getAlerts, getCompanies, getCourses, getMyUpvotes, getPosts } from "@/lib/data";
import { AlertList } from "@/components/alert-list";
import { Faq, SiteJsonLd } from "@/components/faq";
import { inr, PLANS } from "@/lib/format";
import { CompanyFeed } from "@/components/company-feed";
import { FeaturedPost, PostList } from "@/components/post-list";
import { CompanyMark, Eyebrow, RiskNote, SectionTitle } from "@/components/ui";
import { Marquee } from "@/components/marquee";
import { Reveal } from "@/components/reveal";
import { CourseCard } from "@/components/course-card";
import { VideoCard } from "@/components/video-card";
import type { Company } from "@/lib/types";

function Spark({ seed, up = true }: { seed: number; up?: boolean }) {
  const pts = Array.from({ length: 12 }, (_, i) => {
    const wobble = Math.sin(i * 1.3 + seed) * 8 + Math.cos(i * 0.7 + seed * 2) * 5;
    const trend = up ? -i * 2.2 : i * 1.6;
    return `${i * 14},${40 + wobble + trend}`;
  });
  return (
    <svg viewBox="0 0 154 70" className="h-12 w-full" aria-hidden="true">
      <polyline points={pts.join(" ")} fill="none" stroke={up ? "#2BD07A" : "#FF8A7A"} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function FloatCard({ c, cls, seed }: { c: Company; cls: string; seed: number }) {
  return (
    <Link href={`/companies/${c.slug}`} className={`${cls} block w-[270px] rounded-3xl border border-white/10 bg-white/[.07] p-5 text-white shadow-2xl backdrop-blur-xl`}>
      <div className="flex items-center gap-3">
        <CompanyMark company={c} size={46} />
        <div className="min-w-0">
          <div className="truncate font-display text-[16px] font-bold">{c.name.replace(/\s*\(.*\)/, "")}</div>
          <div className="text-[12.5px] text-mist">{c.sector}</div>
        </div>
      </div>
      <Spark seed={seed} />
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-mist">Indicative</div>
          <div className="font-display text-2xl font-bold">{inr(c.indicative_price) ?? "On request"}</div>
        </div>
        <span className="rounded-full bg-gold px-3 py-1 text-[12px] font-bold text-navy">View</span>
      </div>
    </Link>
  );
}

export default async function Home() {
  const [companies, voted, news, insights, stories, courses, alerts] = await Promise.all([
    getCompanies(),
    getMyUpvotes(),
    getPosts("news", { limit: 5 }),
    getPosts("insight", { limit: 4 }),
    getPosts("case_study", { limit: 3 }),
    getCourses(),
    getAlerts({ limit: 40 }),
  ]);
  const critical = alerts.filter((a) => a.severity === "critical");
  const latestAlerts = [...critical, ...alerts.filter((a) => a.severity !== "critical")].slice(0, 6);
  const priced = companies.filter((c) => c.indicative_price);
  const pick = (slug: string, i: number) => companies.find((c) => c.slug === slug) ?? priced[i] ?? companies[i];
  const floats = [pick("oravel-stays-oyo", 0), pick("zepto", 1), pick("garuda-aerospace", 2)].filter(Boolean);
  const lessons = courses.reduce((a, c) => a + c.lessons, 0);
  const [leadInsight, ...moreInsights] = insights;

  return (
    <>
      <SiteJsonLd />
      {/* ───────── Hero ───────── */}
      <section className="grain relative overflow-hidden bg-navy">
        <div aria-hidden="true" className="mesh pointer-events-none absolute -left-40 -top-40 h-[620px] w-[620px] rounded-full opacity-40 blur-3xl" style={{ background: "radial-gradient(circle, #1E4E8C 0%, transparent 65%)" }} />
        <div aria-hidden="true" className="mesh pointer-events-none absolute -right-40 top-20 h-[560px] w-[560px] rounded-full opacity-35 blur-3xl" style={{ background: "radial-gradient(circle, #E9C46A 0%, transparent 62%)", animationDelay: "-6s" }} />
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[.07]">
          <defs>
            <pattern id="g" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M48 0H0V48" fill="none" stroke="#fff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#g)" />
        </svg>

        <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pb-28 lg:pt-20">
          <div>
            <span className="rise inline-flex items-center gap-2 rounded-full border border-[#3A4E63] bg-white/5 px-4 py-1.5 text-[13px] font-semibold tracking-wide text-gold backdrop-blur">
              <span className="live-dot h-2 w-2 rounded-full bg-[#2BD07A]" /> LEARN · INVEST · GROW · INDIA&apos;S PRE-IPO DISCOVERY PLATFORM
            </span>
            <h1 className="rise-2 mt-6 font-display text-[44px] font-bold leading-[1.02] tracking-[-0.035em] text-white md:text-[68px]">
              Understand a company <span className="text-shine">before it lists.</span>
            </h1>
            <p className="rise-3 mt-6 max-w-[560px] text-[17px] leading-relaxed text-mist md:text-lg">
              Live indicative prices, daily pre-IPO news, video courses, real investor stories and expert calls. Everything
              you need to invest in unlisted shares with your eyes open.
            </p>
            <div className="rise-3 mt-9 grid gap-3 sm:flex sm:flex-wrap">
              <Link href="/login" className="rounded-2xl bg-gold px-7 py-4 text-center text-[16px] font-bold text-navy shadow-[0_12px_30px_-10px_#E9C46A] transition hover:-translate-y-0.5 hover:brightness-95">
                Join free
              </Link>
              <Link href="/companies" className="rounded-2xl border border-[#3A4E63] bg-white/5 px-7 py-4 text-center text-[16px] font-semibold text-white backdrop-blur transition hover:border-mist">
                Explore {companies.length} companies →
              </Link>
            </div>
            <dl className="rise-3 mt-10 grid max-w-[520px] grid-cols-3 gap-2.5 sm:mt-12 sm:gap-4">
              {[
                [String(companies.length), "companies tracked"],
                [String(lessons), "video lessons"],
                ["Daily", "pre-IPO news"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur sm:p-4">
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-2xl font-bold text-white sm:text-3xl">{n}</dd>
                  <dd className="mt-1 text-[12.5px] text-mist">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative hidden h-[520px] lg:block" aria-label="Featured companies">
            {floats[0] && <div className="absolute left-4 top-6"><FloatCard c={floats[0]} cls="float-a" seed={1} /></div>}
            {floats[1] && <div className="absolute right-0 top-44"><FloatCard c={floats[1]} cls="float-b" seed={4} /></div>}
            {floats[2] && <div className="absolute bottom-4 left-16"><FloatCard c={floats[2]} cls="float-c" seed={7} /></div>}
          </div>
        </div>
      </section>

      <Marquee companies={companies} dark />

      {/* ───────── Feed + news ───────── */}
      <section className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 lg:grid-cols-[1.7fr_1fr]">
        <Reveal>
          <SectionTitle eyebrow="Trending this week" title="Most upvoted companies">
            <Link href="/leaderboard" className="text-[15px] font-semibold text-gold-deep hover:underline">
              Leaderboard →
            </Link>
          </SectionTitle>
          <CompanyFeed companies={companies} voted={[...voted]} limit={8} />
        </Reveal>
        <aside>
          <Reveal delay={120}>
            <div className="sticky top-24 overflow-hidden rounded-3xl border border-line bg-white">
              <div className="bg-navy px-6 py-5 text-white">
                <div className="flex items-center gap-2">
                  <span className="live-dot h-2 w-2 rounded-full bg-[#2BD07A]" />
                  <Eyebrow light>Today in pre-IPO</Eyebrow>
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold">Daily news</h2>
              </div>
              <div className="p-6">
                {news.length ? (
                  <PostList posts={news} compact />
                ) : (
                  <p className="text-[15px] leading-relaxed text-muted">IPO filings, funding rounds, valuations and SEBI updates, summarised every morning.</p>
                )}
                <Link href="/news" className="mt-5 inline-block text-[15px] font-semibold text-gold-deep hover:underline">
                  All news →
                </Link>
              </div>
            </div>
          </Reveal>
        </aside>
      </section>

      {/* ───────── Alerts ───────── */}
      <section className="border-y border-line bg-white py-16">
        <div className="mx-auto max-w-[1240px] px-5">
          <Reveal>
            <SectionTitle eyebrow="Alerts desk" title="What changed this month">
              <Link href="/alerts" className="text-[15px] font-semibold text-gold-deep hover:underline">
                All {alerts.length} alerts →
              </Link>
            </SectionTitle>
            <p className="-mt-2 mb-6 max-w-[720px] text-[15.5px] text-muted">
              Results, IPO steps, funding, corporate actions and red flags across every company we cover, each with its source.
              {critical.length > 0 && <> <strong className="text-[#A3231A]">{critical.length} critical</strong> right now.</>}
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <AlertList alerts={latestAlerts.slice(0, 3)} compact />
              <AlertList alerts={latestAlerts.slice(3, 6)} compact />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── Learn ───────── */}
      <section className="grain relative overflow-hidden bg-navy py-20 text-white">
        <div aria-hidden="true" className="mesh pointer-events-none absolute -right-40 top-0 h-[520px] w-[520px] rounded-full opacity-25 blur-3xl" style={{ background: "radial-gradient(circle, #E9C46A 0%, transparent 65%)" }} />
        <div className="relative mx-auto max-w-[1240px] px-5">
          <Reveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
              <div>
                <Eyebrow light>Learn Academy</Eyebrow>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-[42px]">Learn from India&apos;s best explainers</h2>
                <p className="mt-3 max-w-xl text-[16px] text-mist">{courses.length} video courses · {lessons} lessons · first lesson of every course free</p>
              </div>
              <Link href="/learn" className="rounded-2xl bg-gold px-6 py-3.5 font-bold text-navy hover:brightness-95">All courses →</Link>
            </div>
          </Reveal>
          <div className="grid gap-7 text-ink sm:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 3).map((c, i) => (
              <Reveal key={c.id} delay={i * 100}>
                <CourseCard c={c} index={i} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Insights ───────── */}
      {leadInsight && (
        <section className="mx-auto max-w-[1240px] px-5 py-20">
          <Reveal>
            <SectionTitle eyebrow="Insights from India & the world" title="What smart investors are reading">
              <Link href="/insights" className="text-[15px] font-semibold text-gold-deep hover:underline">All insights →</Link>
            </SectionTitle>
          </Reveal>
          <Reveal>
            <FeaturedPost post={leadInsight} />
          </Reveal>
          {moreInsights.length > 0 && (
            <Reveal className="mt-8">
              <PostList posts={moreInsights.slice(0, 3)} />
            </Reveal>
          )}
        </section>
      )}

      {/* ───────── Stories ───────── */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-[1240px] px-5">
          <Reveal>
            <SectionTitle eyebrow="Success stories" title="The wins, and the lessons">
              <Link href="/stories" className="text-[15px] font-semibold text-gold-deep hover:underline">Read stories →</Link>
            </SectionTitle>
          </Reveal>
          {stories.length ? (
            <Reveal>
              <PostList posts={stories} />
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* ───────── Video spotlight + why ───────── */}
      <section className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-20 lg:grid-cols-2">
        <Reveal>
          <Eyebrow>Start here</Eyebrow>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-[42px]">New to unlisted shares? Watch this first.</h2>
          <ul className="mt-6 flex flex-col gap-4 text-[16px] text-body">
            {[
              ["Research", "Business model, investors, valuation history and risks for every company."],
              ["Daily news", "Only pre-IPO news, tagged to each company, every morning."],
              ["Expert calls", "Book 30 minutes with an expert to understand a company and the process."],
              ["Enquiries", "Interested? Send an enquiry; our team calls you and handles it offline."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy font-display font-bold text-gold">{i + 1}</span>
                <span><strong className="text-ink">{t}.</strong> {d}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={120}>
          <VideoCard id="zllbZXZfTnE" title="Unlisted shares explained" channel="Lesson 1 · What are unlisted & pre-IPO shares?" />
        </Reveal>
      </section>

      {/* ───────── Plans ───────── */}
      <section className="grain relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" className="mesh pointer-events-none absolute -left-40 bottom-0 h-[500px] w-[500px] rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(circle, #E9C46A 0%, transparent 65%)" }} />
        <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center gap-10 px-5 py-20">
          <Reveal className="min-w-[280px] flex-1">
            <Eyebrow light>Membership</Eyebrow>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-[42px]">Go deeper for less than a coffee a week</h2>
            <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-mist">
              Unlimited research, every news summary, all video lessons, watchlist alerts and expert calls. Paid securely with
              Razorpay. Fees cover information services only; we never collect money for shares.
            </p>
          </Reveal>
          <Reveal delay={120} className="flex flex-wrap gap-4">
            <div className="w-full rounded-3xl border border-navy-line bg-navy-2 p-6 sm:w-56">
              <div className="text-[14px] text-mist">Pro · billed yearly</div>
              <div className="mt-1 font-display text-4xl font-bold">₹{PLANS.pro.yearlyPerMonth}<span className="text-sm font-medium text-mist">/mo</span></div>
              <div className="mt-1 text-[13px] text-mist">or ₹{PLANS.pro.monthly} month-to-month</div>
            </div>
            <div className="w-full rounded-3xl bg-gold p-6 text-navy sm:w-56">
              <div className="text-[14px] font-semibold">Elite · billed yearly</div>
              <div className="mt-1 font-display text-4xl font-bold">₹{PLANS.elite.yearlyPerMonth}<span className="text-sm font-medium">/mo</span></div>
              <div className="mt-1 text-[13px]">includes a monthly expert call</div>
            </div>
            <Link href="/plans" className="self-center rounded-2xl bg-white px-6 py-4 text-[15px] font-bold text-navy hover:bg-ivory">Compare plans</Link>
          </Reveal>
        </div>
      </section>

      <Faq />
      <section className="mx-auto max-w-[1240px] px-5 py-14">
        <RiskNote />
      </section>
    </>
  );
}
