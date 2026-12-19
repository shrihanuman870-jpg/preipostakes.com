import { articleOg } from "@/lib/article-og";
import { OG_SIZE } from "@/lib/og";

export const alt = "Article on preIPOstakes";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return articleOg((await params).slug);
}
