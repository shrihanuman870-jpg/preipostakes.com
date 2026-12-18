import type { Metadata } from "next";
import Link from "next/link";
import { getLeaderboard } from "@/lib/data";
import { CompanyMark, Eyebrow } from "@/components/ui";

export const metadata: Metadata = {
  title: "Most upvoted unlisted companies",
  description: "The unlisted and pre-IPO companies investors are watching most this week and this month.",
  alternates: { canonical: "/leaderboard" },
};

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const sp = await searchParams;
  const window = sp.window === "month" ? "month" : "week";
  const rows = (await getLeaderboard(window)).slice(0, 10);
  return (
    <div className="mx-auto max-w-[860px] px-5 py-14">
      <Eyebrow>Leaderboard</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">Top companies {window === "week" ? "this week" : "this month"}</h1>
      <p className="mt-3 text-[16px] text-body">Ranked by member upvotes. Upvotes show interest, not quality; always do your own research.</p>
      <div className="mt-6 flex gap-2">
        {(["week", "month"] as const).map((w) => (
          <Link key={w} href={`/leaderboard?window=${w}`} className={`min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold ${w === window ? "bg-navy text-white" : "border border-line-2 bg-white"}`}>
            This {w}
          </Link>
        ))}
      </div>
      <ol className="mt-8 flex flex-col gap-3">
        {rows.map((c, i) => (
          <li key={c.id}>
            <Link href={`/companies/${c.slug}`} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 hover:border-navy">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full font-display font-bold ${i < 3 ? "bg-gold text-navy" : "bg-ivory text-ink"}`}>{i + 1}</span>
              <CompanyMark company={c} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{c.name}</span>
                <span className="block text-[14px] text-muted">{c.sector}</span>
              </span>
              <span className="text-right"><span className="block font-display text-xl font-bold">{c.votes}</span><span className="text-[12px] text-muted">upvotes</span></span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
