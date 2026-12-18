import type { Metadata } from "next";
import { ContentArticle } from "@/components/content-pages";
import { getPost } from "@/lib/data";

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { card } = await getPost(slug);
  if (!card) return {};
  return {
    title: card.title,
    description: card.summary.slice(0, 300),
    alternates: { canonical: `/stories/${slug}` },
    openGraph: { type: "article", url: `/stories/${slug}`, title: card.title, description: card.summary.slice(0, 300), publishedTime: card.published_at },
  };
}

export default async function StoryArticle({ params }: PageProps<"/stories/[slug]">) {
  const { slug } = await params;
  return <ContentArticle slug={slug} backHref="/stories" backLabel="Success stories" />;
}
