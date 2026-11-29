"use client";

import Link from "next/link";
import { useState } from "react";
import type { Company } from "@/lib/types";
import { inr, SECTOR_GROUPS } from "@/lib/format";
import { CompanyMark } from "./ui";
import { UpvoteButton } from "./upvote-button";

export function CompanyFeed({ companies, voted, limit }: { companies: Company[]; voted: string[]; limit?: number }) {
  const [group, setGroup] = useState<(typeof SECTOR_GROUPS)[number]>("All");
  const [query, setQuery] = useState("");
  const votedSet = new Set(voted);

  let shown = group === "All" ? companies : companies.filter((c) => c.sector_group === group);
  if (query) shown = shown.filter((c) => (c.name + c.sector).toLowerCase().includes(query.toLowerCase()));
  if (limit) shown = shown.slice(0, limit);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {SECTOR_GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            aria-pressed={g === group}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${
              g === group ? "border-navy bg-navy text-white" : "border-line-2 bg-white text-ink hover:border-navy"
            }`}
          >
            {g}
          </button>
        ))}
        {!limit && (
          <label className="ml-auto w-full sm:w-64">
            <span className="sr-only">Search companies</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search companies"
              className="min-h-11 w-full rounded-xl border border-line-2 bg-white px-4 text-[15px]"
            />
          </label>
        )}
      </div>

      <ol className="flex flex-col gap-3">
        {shown.map((c, i) => (
          <li key={c.id} className="lift flex items-center gap-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
            <span className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold sm:flex ${i < 3 ? "bg-gold text-navy" : "bg-ivory text-muted"}`}>{i + 1}</span>
            <CompanyMark company={c} size={54} ring />
            <Link href={`/companies/${c.slug}`} className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-semibold">{c.name}</span>
              <span className="block truncate text-[14px] text-muted">{c.tagline}</span>
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[12px] text-body">{c.sector}</span>
                {c.ipo_status && <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[12px] text-[#7A5A00]">{c.ipo_status}</span>}
              </span>
            </Link>
            <div className="hidden text-right sm:block">
              <div className="text-[12px] text-muted">Indicative</div>
              <div className="font-display text-[18px] font-bold">{inr(c.indicative_price) ?? <span className="text-[14px] font-semibold text-muted">On request</span>}</div>
            </div>
            <UpvoteButton companyId={c.id} count={c.upvotes ?? 0} voted={votedSet.has(c.id)} />
          </li>
        ))}
      </ol>
      {shown.length === 0 && <p className="py-10 text-center text-muted">No companies match.</p>}
    </div>
  );
}
