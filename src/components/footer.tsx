import Link from "next/link";
import { Logo } from "./ui";

export function Footer() {
  return (
    <footer className="bg-navy-3 text-[14px] text-mist">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo dark />
          <p className="mt-4 max-w-sm leading-relaxed">
            Learn &amp; Earn. Discover, understand and track India&apos;s unlisted and pre-IPO companies.
          </p>
          <p className="mt-4 leading-relaxed">
            Proprietor: Adv. Sachin Kokane · Thane, Maharashtra
            <br />
            {process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "[Email]"} · {process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "[Phone]"}
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Explore</span>
          <Link href="/companies" className="hover:text-gold">Companies</Link>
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
          <span className="font-semibold text-white">Grievance officer</span>
          <span>{process.env.NEXT_PUBLIC_GRIEVANCE_NAME ?? "[Name]"}</span>
          <span>{process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL ?? "[Email]"}</span>
        </div>
      </div>
      <div className="border-t border-navy-line">
        <p className="mx-auto max-w-[1240px] px-5 py-5 text-[12.5px] leading-relaxed">
          © {new Date().getFullYear()} PreIPOStakes.com. Prices shown are indicative, updated manually, and are not live
          quotes or offers. Investments in unlisted securities are risky; read the risk disclosure before acting.
        </p>
      </div>
    </footer>
  );
}
