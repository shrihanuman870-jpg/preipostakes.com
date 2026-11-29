import Link from "next/link";
import type { Company } from "@/lib/types";
import { inr } from "@/lib/format";
import { CompanyMark } from "./company-mark";

/** Endless ticker of every company we cover, scrolling left → right. Pauses on hover. */
export function Marquee({ companies, dark = false }: { companies: Company[]; dark?: boolean }) {
  const items = [...companies, ...companies];
  return (
    <div className={`marquee relative overflow-hidden border-y ${dark ? "border-navy-line bg-navy-3" : "border-line bg-white"}`}>
      <div className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r ${dark ? "from-navy-3" : "from-white"} to-transparent`} />
      <div className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l ${dark ? "from-navy-3" : "from-white"} to-transparent`} />
      <ul className="marquee-track flex w-max gap-3 py-4" aria-label="Companies we cover">
        {items.map((c, i) => (
          <li key={`${c.id}-${i}`} aria-hidden={i >= companies.length}>
            <Link
              href={`/companies/${c.slug}`}
              tabIndex={i >= companies.length ? -1 : undefined}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 transition ${dark ? "border-navy-line bg-navy-2 hover:border-gold" : "border-line bg-ivory hover:border-navy"}`}
            >
              <CompanyMark company={c} size={34} />
              <span className={`whitespace-nowrap text-[14px] font-semibold ${dark ? "text-white" : "text-ink"}`}>{c.name.replace(/\s*\(.*\)/, "")}</span>
              <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold ${dark ? "bg-gold/15 text-gold" : "bg-white text-gold-deep"}`}>
                {inr(c.indicative_price) ?? "On request"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
