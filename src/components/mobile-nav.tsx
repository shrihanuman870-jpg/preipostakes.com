"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type NavItem = { href: string; label: string };

/** Full-screen menu for phones and tablets. Closes on navigation and Escape. */
export function MobileMenu({ nav, loggedIn, isStaff }: { nav: NavItem[]; loggedIn: boolean; isStaff: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label="Open menu"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-navy-line text-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[60] overflow-y-auto bg-navy px-5 pb-28 pt-3 text-white">
          <div className="mx-auto flex max-w-[560px] items-center justify-between pb-3">
            <span className="font-display text-lg font-bold">
              PreIPO<span className="text-gold">Stakes</span>
            </span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-xl border border-navy-line">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <nav aria-label="Main" className="mx-auto flex max-w-[560px] flex-col">
            {nav.map((n) => {
              const active = pathname === n.href || pathname.startsWith(n.href + "/");
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 items-center justify-between border-b border-navy-line text-[19px] font-semibold ${active ? "text-gold" : "text-white"}`}
                >
                  {n.label}
                  <span aria-hidden="true" className="text-mist">›</span>
                </Link>
              );
            })}
            <div className="mt-6 flex flex-col gap-3">
              {isStaff && (
                <Link href="/admin" className="flex min-h-12 items-center justify-center rounded-xl border border-gold font-semibold text-gold">
                  Admin panel
                </Link>
              )}
              {loggedIn ? (
                <Link href="/dashboard" className="flex min-h-12 items-center justify-center rounded-xl bg-gold font-bold text-navy">
                  My dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="flex min-h-12 items-center justify-center rounded-xl bg-gold font-bold text-navy">
                    Join free
                  </Link>
                  <Link href="/login" className="flex min-h-12 items-center justify-center rounded-xl border border-navy-line font-semibold">
                    Log in
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}

const TABS = [
  { href: "/", label: "Home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/companies", label: "Companies", icon: "M4 20V9l5-3v14M9 20V4l6 3v13M15 20v-9l5 2v7M3 20h18" },
  { href: "/alerts", label: "Alerts", icon: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" },
  { href: "/learn", label: "Learn", icon: "M3 7l9-4 9 4-9 4zM7 9.5V15c0 1.5 2.5 3 5 3s5-1.5 5-3V9.5M21 7v6" },
];

/** App-style bottom bar on phones. */
export function MobileTabBar({ loggedIn }: { loggedIn: boolean }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  const tabs = [
    ...TABS,
    loggedIn
      ? { href: "/dashboard", label: "Me", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" }
      : { href: "/login", label: "Log in", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" },
  ];
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-navy-line bg-navy/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11.5px] font-medium ${active ? "text-gold" : "text-mist"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={t.icon} />
                </svg>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
