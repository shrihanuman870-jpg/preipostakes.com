import { ContentArticle } from "@/components/content-pages";

export default async function NewsArticle({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params;
  return <ContentArticle slug={slug} backHref="/news" backLabel="Daily news" />;
}
