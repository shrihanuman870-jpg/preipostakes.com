import Link from "next/link";
import type { CompanyAlert } from "@/lib/types";
import { CompanyMark } from "./company-mark";

export const SEVERITY: Record<string, { label: string; dot: string; chip: string; ring: string }> = {
  critical: { label: "Critical", dot: "bg-[#D93025]", chip: "bg-[#FDECEA] text-[#A3231A]", ring: "border-[#F3B8B2]" },
  warning: { label: "Caution", dot: "bg-[#E8A33D]", chip: "bg-[#FFF4E0] text-[#8A5A00]", ring: "border-line" },
  positive: { label: "Positive", dot: "bg-[#1E9E5A]", chip: "bg-[#E7F6EE] text-[#146C3E]", ring: "border-line" },
  info: { label: "Update", dot: "bg-[#3D7BD9]", chip: "bg-[#EAF1FC] text-[#1F4F99]", ring: "border-line" },
};

export const KIND_LABEL: Record<string, string> = {
  results: "Results",
  ipo: "IPO",
  funding: "Funding",
  corporate_action: "Corporate action",
  regulatory: "Regulatory",
  price: "Price move",
  business: "Business",
  market: "Market-wide",
};

export function monthYear(d: string) {
  return new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function AlertList({ alerts, showCompany = true, compact = false }: { alerts: CompanyAlert[]; showCompany?: boolean; compact?: boolean }) {
  if (!alerts.length) return <p className="text-[15px] text-muted">No alerts yet. We add one whenever there&apos;s a result, IPO step, funding round or red flag.</p>;
  return (
    <ol className="relative flex flex-col gap-3">
      {alerts.map((a) => {
        const s = SEVERITY[a.severity] ?? SEVERITY.info;
        return (
          <li key={a.id} className={`lift rounded-2xl border bg-white ${s.ring} ${compact ? "p-4" : "p-5"}`}>
            <div className="flex items-start gap-3.5">
              {showCompany && a.company ? (
                <Link href={`/companies/${a.company.slug}`} className="shrink-0" aria-label={a.company.name}>
                  <CompanyMark company={a.company} size={compact ? 38 : 46} />
                </Link>
              ) : (
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${s.dot} ${a.severity === "critical" ? "live-dot" : ""}`} aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  <span className={`rounded-full px-2.5 py-0.5 font-semibold ${s.chip}`}>{s.label}</span>
                  <span className="text-muted">{KIND_LABEL[a.kind] ?? a.kind}</span>
                  <span className="text-muted">·</span>
                  <time className="text-muted" dateTime={a.alert_date}>{monthYear(a.alert_date)}</time>
                  {showCompany && a.company && (
                    <Link href={`/companies/${a.company.slug}`} className="font-semibold text-ink hover:text-gold-deep">
                      {a.company.name.replace(/\s*\(.*\)/, "")}
                    </Link>
                  )}
                  {showCompany && !a.company && <span className="font-semibold text-ink">Unlisted market</span>}
                </div>
                <h3 className={`mt-1.5 font-display font-bold leading-snug ${compact ? "text-[15.5px]" : "text-[17px]"}`}>{a.title}</h3>
                {a.body && !compact && <p className="mt-1 text-[14.5px] leading-relaxed text-body">{a.body}</p>}
                {a.source_url && !compact && (
                  <a href={a.source_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[13px] font-semibold text-gold-deep underline underline-offset-2">
                    Source: {a.source_name ?? "link"} ↗
                  </a>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
