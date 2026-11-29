import Link from "next/link";
import { getSession } from "@/lib/data";
import { Logo } from "./ui";

const NAV = [
  { href: "/companies", label: "Companies" },
  { href: "/alerts", label: "Alerts" },
  { href: "/news", label: "Daily news" },
  { href: "/insights", label: "Insights" },
  { href: "/stories", label: "Success stories" },
  { href: "/learn", label: "Learn" },
  { href: "/calls", label: "Expert calls" },
  { href: "/plans", label: "Plans" },
];

export async function Header() {
  const { userId, profile } = await getSession();
  const initials = (profile?.full_name ?? profile?.email ?? "Me")
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  return (
    <>
      <div className="bg-navy-3 px-4 py-2 text-center text-[12.5px] leading-snug text-mist">
        Information &amp; introduction service. Not a stock exchange, broker or SEBI-registered intermediary.{" "}
        <Link href="/legal/risk" className="text-gold underline underline-offset-2">
          Read risk disclosure
        </Link>
      </div>
      <header className="sticky top-0 z-40 border-b border-navy-line bg-navy">
        <div className="mx-auto flex max-w-[1240px] items-center gap-6 px-5 py-3.5">
          <Link href="/" aria-label="PreIPOStakes home" className="mr-auto">
            <Logo dark />
          </Link>
          <nav className="hidden items-center gap-4 text-[14.5px] xl:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-[#DCE3EA] hover:text-gold">
                {n.label}
              </Link>
            ))}
          </nav>
          {profile && profile.role !== "member" && (
            <Link href="/admin" className="rounded-xl border border-gold px-4 py-2.5 text-sm font-semibold text-gold hover:bg-navy-2">
              Admin
            </Link>
          )}
          {userId ? (
            <Link
              href="/dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-sm font-bold text-navy"
              aria-label="My dashboard"
            >
              {initials}
            </Link>
          ) : (
            <div className="flex gap-2">
              <Link href="/login" className="hidden rounded-xl border border-navy-line px-4 py-2.5 text-sm font-semibold text-white hover:border-mist sm:block">
                Log in
              </Link>
              <Link href="/login" className="rounded-xl bg-gold px-4 py-2.5 text-sm font-semibold text-navy hover:brightness-95">
                Get started
              </Link>
            </div>
          )}
          <details className="relative xl:hidden">
            <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-navy-line text-white" aria-label="Menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <nav className="absolute right-0 mt-2 flex w-56 flex-col rounded-2xl border border-line bg-white p-2 shadow-xl">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-lg px-3 py-3 text-[15px] hover:bg-ivory">
                  {n.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
