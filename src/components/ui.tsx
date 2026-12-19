import { BullMark } from "./brand";
import Link from "next/link";
export { CompanyMark } from "./company-mark";

export function Logo({ dark = false, tagline = false }: { dark?: boolean; tagline?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 sm:gap-3">
      <BullMark width={38} className={dark ? "text-white" : "text-ink"} />
      <span aria-hidden="true" className={`h-8 w-px ${dark ? "bg-white/40" : "bg-ink/25"}`} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[20px] font-bold tracking-tight sm:text-[21px] ${dark ? "text-white" : "text-ink"}`}>
          pre<span className={dark ? "text-gold" : "text-gold-deep"}>IPO</span>stakes
        </span>
        {tagline && (
          <span className={`mt-1.5 text-[10.5px] font-medium tracking-[.32em] ${dark ? "text-mist" : "text-muted"}`}>
            LEARN <span className="text-gold">•</span> INVEST <span className="text-gold">•</span> GROW
          </span>
        )}
      </span>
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
      investment. preIPOstakes is an information and introduction service, not a stock exchange, broker or investment
      adviser. Nothing here is investment advice. Past results do not promise future returns.
    </div>
  );
}
