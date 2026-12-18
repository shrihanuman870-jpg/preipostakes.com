import type { Metadata } from "next";
import Link from "next/link";
import { getAlerts, getMyWatchlist, getSession, isPaid } from "@/lib/data";
import { AlertList, SEVERITY } from "@/components/alert-list";
import { RiskNote } from "@/components/ui";

export const metadata: Metadata = {
  title: "Company alerts",
  description: "Results, IPO filings, funding rounds, price moves and red flags for every unlisted company we cover.",
  alternates: { canonical: "/alerts" },
};

const FILTERS = [
  ["all", "All"],
  ["critical", "Critical"],
  ["warning", "Caution"],
  ["positive", "Positive"],
  ["info", "Updates"],
] as const;

export default async function AlertsPage({ searchParams }: PageProps<"/alerts">) {
  const sp = await searchParams;
  const filter = typeof sp.show === "string" && sp.show in SEVERITY ? sp.show : "all";
  const mine = sp.mine === "1";
  const [all, session, watchlist] = await Promise.all([getAlerts(), getSession(), getMyWatchlist()]);
  const paid = isPaid(session.profile);
  const watchIds = new Set(watchlist.map((w) => w.id));

  let alerts = filter === "all" ? all : all.filter((a) => a.severity === filter);
  if (mine) alerts = alerts.filter((a) => a.company_id && watchIds.has(a.company_id));
  const counts = Object.fromEntries(FILTERS.map(([k]) => [k, k === "all" ? all.length : all.filter((a) => a.severity === k).length]));
  const critical = all.filter((a) => a.severity === "critical");

  const href = (show: string, m = mine) => {
    const q = new URLSearchParams();
    if (show !== "all") q.set("show", show);
    if (m) q.set("mine", "1");
    const s = q.toString();
    return s ? `/alerts?${s}` : "/alerts";
  };

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" className="mesh absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#D93025] opacity-25 blur-3xl" />
        <div aria-hidden="true" className="mesh absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-gold opacity-20 blur-3xl" />
        <div className="relative mx-auto max-w-[1240px] px-5 py-14">
          <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[.18em] text-gold">
            <span className="live-dot h-2 w-2 rounded-full bg-[#2BD07A]" aria-hidden="true" /> Alerts desk
          </div>
          <h1 className="rise mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">Every alert, every company</h1>
          <p className="rise-2 mt-4 max-w-[680px] text-[17px] leading-relaxed text-mist">
            Results, IPO filings, funding rounds, corporate actions, price moves and red flags for all the companies we cover, each linked to its source. Price moves of 5% or more are added automatically.
          </p>
          <div className="rise-3 mt-7 grid max-w-[720px] grid-cols-3 gap-3">
            {[
              ["Alerts tracked", String(all.length)],
              ["Critical right now", String(critical.length)],
              ["Companies covered", String(new Set(all.map((a) => a.company_id).filter(Boolean)).size)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-white/10 bg-white/[.06] p-4">
                <div className="font-display text-3xl font-bold text-gold">{v}</div>
                <div className="text-[13px] text-mist">{k}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] px-5 py-10">
        {critical.length > 0 && filter === "all" && !mine && (
          <section role="alert" className="mb-8 rounded-3xl border-2 border-[#F3B8B2] bg-[#FDECEA] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#A3231A]">
              <span className="live-dot h-2.5 w-2.5 rounded-full bg-[#D93025]" aria-hidden="true" /> Read these first
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5 text-[15px] text-[#5C1A14]">
              {critical.map((a) => (
                <li key={a.id}>
                  {a.company ? (
                    <Link href={`/companies/${a.company.slug}#alerts`} className="font-bold underline underline-offset-2">{a.company.name.replace(/\s*\(.*\)/, "")}</Link>
                  ) : (
                    <strong>Market</strong>
                  )}
                  : {a.title}
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav className="mb-6 flex flex-wrap items-center gap-2" aria-label="Filter alerts">
          {FILTERS.map(([k, label]) => (
            <Link
              key={k}
              href={href(k)}
              aria-current={filter === k ? "page" : undefined}
              className={`min-h-11 rounded-full border px-4 py-2.5 text-[14px] font-semibold ${filter === k ? "border-navy bg-navy text-white" : "border-line-2 bg-white hover:border-navy"}`}
            >
              {label} <span className="opacity-60">{counts[k]}</span>
            </Link>
          ))}
          {session.userId && (
            <Link
              href={href(filter, !mine)}
              aria-current={mine ? "page" : undefined}
              className={`min-h-11 rounded-full border px-4 py-2.5 text-[14px] font-semibold sm:ml-auto ${mine ? "border-gold bg-gold text-navy" : "border-line-2 bg-white hover:border-navy"}`}
            >
              ★ My watchlist only
            </Link>
          )}
        </nav>

        {mine && !paid ? (
          <div className="rounded-3xl border border-line bg-white p-7 text-center">
            <h2 className="font-display text-xl font-bold">Watchlist alerts are a Pro feature</h2>
            <p className="mt-2 text-muted">Follow the companies you care about and see only their alerts, on this page and on your dashboard.</p>
            <Link href="/plans" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-gold px-5 font-semibold text-navy">See plans</Link>
          </div>
        ) : mine && !alerts.length ? (
          <p className="text-muted">No alerts for your watchlist yet. <Link href="/companies" className="font-semibold text-ink underline">Add companies to your watchlist</Link>.</p>
        ) : (
          <AlertList alerts={alerts} />
        )}

        <div className="mt-10">
          <RiskNote compact />
        </div>
      </div>
    </>
  );
}
