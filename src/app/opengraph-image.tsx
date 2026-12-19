import { ImageResponse } from "next/og";
import { OG_SIZE, OgFrame, ogFonts } from "@/lib/og";

export const alt = "preIPOstakes: learn and track India's unlisted and pre-IPO companies";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <OgFrame eyebrow="Learn • Invest • Grow" title="Understand a company before it lists." subtitle="Indicative prices, research, alerts and daily pre-IPO news for India's unlisted companies." />,
    { ...size, fonts: await ogFonts() },
  );
}
