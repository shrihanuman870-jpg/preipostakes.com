import Link from "next/link";
import { Logo } from "./ui";
import { SUPPORT_EMAIL } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-navy-3 text-[14px] text-mist">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo dark tagline />
          <p className="mt-5 max-w-sm leading-relaxed">
            Discover, understand and track India&apos;s unlisted and pre-IPO companies.
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Explore</span>
          <Link href="/companies" className="hover:text-gold">Companies</Link>
          <Link href="/learn" className="hover:text-gold">Learn Academy</Link>
          <Link href="/insights" className="hover:text-gold">Insights</Link>
          <Link href="/news" className="hover:text-gold">Daily news</Link>
          <Link href="/stories" className="hover:text-gold">Success stories</Link>
          <Link href="/plans" className="hover:text-gold">Plans</Link>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Legal</span>
          <Link href="/legal/terms" className="hover:text-gold">Customer agreement</Link>
          <Link href="/legal/privacy" className="hover:text-gold">Privacy policy</Link>
          <Link href="/legal/refund" className="hover:text-gold">Refund policy</Link>
          <Link href="/legal/risk" className="hover:text-gold">Risk disclosure</Link>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Support</span>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="break-all font-medium text-white hover:text-gold">{SUPPORT_EMAIL}</a>
          <span className="leading-relaxed">Questions, feedback or complaints: write to us and we&apos;ll reply within 2 working days.</span>
        </div>
      </div>
      <div className="border-t border-navy-line">
        <p className="mx-auto max-w-[1240px] px-5 py-5 text-[12.5px] leading-relaxed">
          © {new Date().getFullYear()} preIPOstakes.com. Prices shown are indicative, updated manually, and are not live
          quotes or offers. Investments in unlisted securities are risky; read the risk disclosure before acting.
        </p>
      </div>
    </footer>
  );
}
