import Link from "next/link";
import { Logo } from "./ui";

const CONTACT = {
  name: process.env.NEXT_PUBLIC_CONTACT_NAME ?? "Shri Hanuman",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "shrihanuman870@gmail.com",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "+91 91362 85358",
};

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
            Thane, Maharashtra
            <br />
            Contact: {CONTACT.name}
            <br />
            <a href={`mailto:${CONTACT.email}`} className="hover:text-gold">{CONTACT.email}</a> ·{" "}
            <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="hover:text-gold">{CONTACT.phone}</a>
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
          <span className="font-semibold text-white">Grievance officer</span>
          <span>{process.env.NEXT_PUBLIC_GRIEVANCE_NAME ?? CONTACT.name}</span>
          <a href={`mailto:${process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL ?? CONTACT.email}`} className="hover:text-gold">{process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL ?? CONTACT.email}</a>
          <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="hover:text-gold">{CONTACT.phone}</a>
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
