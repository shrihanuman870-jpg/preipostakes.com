"use client";

import { useEffect, useRef, useState } from "react";
import type { Company } from "@/lib/types";

type Props = { company: Pick<Company, "short_name" | "brand_color" | "logo_url" | "name">; size?: number; ring?: boolean };

/** Real company logo on a white tile when available; otherwise a premium brand-colour monogram. */
export function CompanyMark({ company, size = 46, ring = false }: Props) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // Images can fail before React hydrates (onError never fires), so check once after mount.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth <= 16) setFailed(true);
  }, []);
  const radius = Math.round(size * 0.28);
  const showLogo = company.logo_url && !failed;

  if (showLogo) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center bg-white ${ring ? "ring-1 ring-line" : ""}`}
        style={{ width: size, height: size, borderRadius: radius, boxShadow: "0 6px 16px -8px rgba(11,27,43,.35)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={img}
          src={company.logo_url!}
          alt=""
          width={Math.round(size * 0.62)}
          height={Math.round(size * 0.62)}
          loading="lazy"
          className="object-contain"
          onError={() => setFailed(true)}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth <= 16) setFailed(true);
          }}
        />
      </span>
    );
  }

  const c = company.brand_color || "#0B1B2B";
  return (
    <span
      aria-hidden="true"
      className="relative flex shrink-0 items-center justify-center overflow-hidden font-display font-bold text-white"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `linear-gradient(135deg, ${c} 0%, ${c} 45%, color-mix(in srgb, ${c} 55%, #000) 100%)`,
        boxShadow: `0 8px 18px -8px ${c}, inset 0 1px 0 rgba(255,255,255,.25)`,
        fontSize: size * (company.short_name.length > 3 ? 0.26 : 0.32),
        letterSpacing: "-0.02em",
      }}
    >
      <span className="absolute -right-1/4 -top-1/4 h-3/4 w-3/4 rounded-full bg-white/15" />
      <span className="relative">{company.short_name}</span>
    </span>
  );
}
