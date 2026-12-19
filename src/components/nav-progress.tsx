"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Thin gold bar at the top of the screen that appears the moment an internal link is tapped
 * and finishes when the new page arrives, so a tap never feels ignored.
 * Drives the bar's style directly (no React state) to stay cheap.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const bar = useRef<HTMLDivElement>(null);
  const width = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const paint = (w: number, visible: boolean) => {
    width.current = w;
    if (!bar.current) return;
    bar.current.style.width = `${w}%`;
    bar.current.style.opacity = visible ? "1" : "0";
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      paint(12, true);
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => {
        if (width.current < 85) paint(width.current + (90 - width.current) * 0.12, true);
      }, 180);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  // New page arrived: finish the bar, then hide it.
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (width.current === 0) return;
    paint(100, true);
    const t = setTimeout(() => paint(0, false), 250);
    return () => clearTimeout(t);
  }, [pathname, search]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
      <div ref={bar} className="h-full w-0 bg-gold opacity-0 shadow-[0_0_8px_rgba(233,196,106,.8)] transition-[width,opacity] duration-200 ease-out" />
    </div>
  );
}
