import { ImageResponse } from "next/og";
import { getCompany } from "@/lib/data";
import { inr } from "@/lib/format";
import { OG_SIZE, OgFrame, ogFonts } from "@/lib/og";

export const alt = "Company profile on preIPOstakes";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { company } = await getCompany(slug);
  const full = company?.name ?? "Unlisted company";
  const alias = full.match(/\((.*)\)/)?.[1];
  const name = alias ?? full.replace(/\s*\(.*\)/, "");
  const price = company ? inr(company.indicative_price) : null;
  return new ImageResponse(
    <OgFrame
      eyebrow={`${company?.sector ?? "Unlisted shares"} · profile & alerts`}
      title={`${name} unlisted shares`}
      subtitle={company?.tagline ?? undefined}
      accent={company?.brand_color ?? "#E9C46A"}
      right={
        price ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", padding: "24px 32px", borderRadius: 28, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
            <div style={{ fontSize: 22, color: "#A9B8C6", letterSpacing: 2, textTransform: "uppercase" }}>Indicative price</div>
            <div style={{ fontSize: 76, fontWeight: 700, color: "#E9C46A", fontFamily: "InterExt" }}>{price}</div>
          </div>
        ) : undefined
      }
    />,
    { ...size, fonts: await ogFonts() },
  );
}
