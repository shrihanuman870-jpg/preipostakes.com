import Link from "next/link";
import type { Company } from "@/lib/types";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="32" height="32" viewBox="0 0 34 34" aria-hidden="true">
        <rect width="34" height="34" rx="9" fill={dark ? "#E9C46A" : "#0B1B2B"} />
        <path
          d="M9 24V18M15 24V14M21 24V11M26 9l-5 2"
          stroke={dark ? "#0B1B2B" : "#E9C46A"}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span className={`font-display text-[19px] font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
        PreIPO<span className={dark ? "text-gold" : "text-gold-deep"}>Stakes</span>
      </span>
    </span>
  );
}

export function CompanyMark({ company, size = 46 }: { company: Pick<Company, "short_name" | "brand_color" | "logo_url" | "name">; size?: number }) {
  if (company.logo_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={company.logo_url} alt="" width={size} height={size} className="rounded-xl object-contain bg-white" />;
  }
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-xl font-display font-bold text-white"
      style={{ width: size, height: size, background: company.brand_color, fontSize: size > 56 ? 20 : 14 }}
    >
      {company.short_name}
    </span>
  );
}

export function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <div className={`text-[13px] font-semibold tracking-[0.08em] uppercase ${light ? "text-gold" : "text-gold-deep"}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-[38px]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-2 bg-white/60 px-6 py-12 text-center">
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-muted">{text}</p>
      {action && (
        <Link href={action.href} className="mt-5 inline-block rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-navy-2">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function Paywall({ title = "For Pro and Elite members", text }: { title?: string; text: string }) {
  return (
    <div className="rounded-2xl bg-navy p-7 text-white">
      <Eyebrow light>Members only</Eyebrow>
      <h3 className="mt-2 font-display text-xl font-bold">{title}</h3>
      <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-mist">{text}</p>
      <Link href="/plans" className="mt-5 inline-block rounded-xl bg-gold px-5 py-3 text-sm font-bold text-navy hover:brightness-95">
        See plans
      </Link>
    </div>
  );
}

export function RiskNote({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`rounded-2xl border border-[#EBD9A6] bg-[#FFF8E6] ${compact ? "p-4 text-[13.5px]" : "p-6 text-[15px]"} leading-relaxed text-body`}>
      <strong className="text-ink">Risk disclosure. </strong>
      Unlisted shares carry high risk: limited liquidity, uncertain valuation, limited public information, transfer
      restrictions, and the chance that an IPO is delayed, priced lower or never happens. You may lose your entire
      investment. PreIPOStakes is an information and introduction service, not a stock exchange, broker or investment
      adviser. Nothing here is investment advice. Past results do not promise future returns.
    </div>
  );
}
