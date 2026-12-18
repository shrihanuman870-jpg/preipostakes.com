import { ImageResponse } from "next/og";
import { getPost } from "@/lib/data";
import { OG_SIZE, OgFrame, ogFonts } from "@/lib/og";

const LABEL = { news: "Daily pre-IPO news", insight: "Insight", story: "Investor story", case_study: "Case study" } as const;

export async function articleOg(slug: string) {
  const { card } = await getPost(slug);
  const right = card?.highlight ? (
    <div style={{ display: "flex", fontSize: 92, fontWeight: 700, color: "#E9C46A", fontFamily: "InterExt" }}>{card.highlight}</div>
  ) : undefined;
  return new ImageResponse(
    <OgFrame eyebrow={card ? (LABEL[card.type as keyof typeof LABEL] ?? "PreIPOStakes") : "PreIPOStakes"} title={card?.title ?? "PreIPOStakes"} right={right} />,
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}
