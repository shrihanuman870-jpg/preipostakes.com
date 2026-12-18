import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

/** Fonts for share images. Inter latin-ext carries the ₹ sign. */
export async function ogFonts() {
  const f = (n: string) => readFile(join(process.cwd(), "assets/fonts", n));
  const [sora, inter4, inter7, ext4, ext7] = await Promise.all([
    f("sora-latin-700-normal.woff"),
    f("inter-latin-400-normal.woff"),
    f("inter-latin-700-normal.woff"),
    f("inter-latin-ext-400-normal.woff"),
    f("inter-latin-ext-700-normal.woff"),
  ]);
  return [
    { name: "Sora", data: sora, weight: 700 as const, style: "normal" as const },
    { name: "Inter", data: inter4, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: inter7, weight: 700 as const, style: "normal" as const },
    { name: "InterExt", data: ext4, weight: 400 as const, style: "normal" as const },
    { name: "InterExt", data: ext7, weight: 700 as const, style: "normal" as const },
  ];
}

export function LogoMark({ size = 64 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.24, background: "#E9C46A", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: size * 0.07, paddingBottom: size * 0.24 }}>
      <div style={{ width: size * 0.11, height: size * 0.22, background: "#0B1B2B", borderRadius: 2 }} />
      <div style={{ width: size * 0.11, height: size * 0.34, background: "#0B1B2B", borderRadius: 2 }} />
      <div style={{ width: size * 0.11, height: size * 0.48, background: "#0B1B2B", borderRadius: 2 }} />
    </div>
  );
}

/** Shared frame for all share images. */
export function OgFrame({ eyebrow, title, subtitle, accent = "#E9C46A", right }: { eyebrow: string; title: string; subtitle?: string; accent?: string; right?: React.ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, color: "white", fontFamily: "Inter, InterExt", background: `radial-gradient(circle at 85% 15%, ${accent}55 0%, rgba(11,27,43,0) 45%), linear-gradient(135deg, #0B1B2B 0%, #12283D 100%)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <LogoMark size={56} />
        <div style={{ display: "flex", fontFamily: "Sora", fontSize: 34, fontWeight: 700 }}>
          PreIPO<span style={{ color: "#E9C46A" }}>Stakes</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: right ? 720 : 1040 }}>
          <div style={{ fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: "#E9C46A", fontWeight: 700 }}>{eyebrow}</div>
          <div style={{ fontFamily: "Sora", fontSize: title.length > 48 ? 54 : 66, fontWeight: 700, lineHeight: 1.08, marginTop: 14 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 28, color: "#A9B8C6", marginTop: 18, lineHeight: 1.35 }}>{subtitle}</div>}
        </div>
        {right}
      </div>
    </div>
  );
}
