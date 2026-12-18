import type { Metadata } from "next";
import { ContentArticle } from "@/components/content-pages";
import { getPost } from "@/lib/data";

export async function generateMetadata({ params }: PageProps<"/insights/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { card } = await getPost(slug);
  if (!card) return {};
  return {
    title: card.title,
    description: card.summary.slice(0, 300),
    alternates: { canonical: `/insights/${slug}` },
    openGraph: { type: "article", url: `/insights/${slug}`, title: card.title, description: card.summary.slice(0, 300), publishedTime: card.published_at },
  };
}

export default async function InsightArticle({ params }: PageProps<"/insights/[slug]">) {
  const { slug } = await params;
  return <ContentArticle slug={slug} backHref="/insights" backLabel="Insights" />;
}
