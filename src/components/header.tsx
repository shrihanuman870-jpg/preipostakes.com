import Link from "next/link";
import { getSession } from "@/lib/data";
import { Logo } from "./ui";
import { MobileMenu, MobileTabBar } from "./mobile-nav";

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
      <div className="bg-navy-3 px-4 py-2 text-center text-[11.5px] leading-snug text-mist sm:text-[12.5px]">
        <span className="hidden sm:inline">Information &amp; introduction service. </span>Not a stock exchange, broker or SEBI-registered intermediary.{" "}
        <Link href="/legal/risk" className="text-gold underline underline-offset-2">
          Read risk disclosure
        </Link>
      </div>
      <header className="sticky top-0 z-40 border-b border-navy-line bg-navy">
        <div className="mx-auto flex max-w-[1240px] items-center gap-2.5 px-4 py-3 sm:gap-6 sm:px-5 sm:py-3.5">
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
            <Link href="/admin" className="hidden rounded-xl border border-gold px-4 py-2.5 sm:block text-sm font-semibold text-gold hover:bg-navy-2">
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
              <Link href="/login" className="whitespace-nowrap rounded-xl bg-gold px-3.5 py-2.5 text-sm font-semibold text-navy hover:brightness-95 sm:px-4">
                Get started
              </Link>
            </div>
          )}
          <MobileMenu nav={NAV} loggedIn={Boolean(userId)} isStaff={Boolean(profile && profile.role !== "member")} />
        </div>
      </header>
      <MobileTabBar loggedIn={Boolean(userId)} />
    </>
  );
}
