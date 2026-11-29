import { ContentArticle } from "@/components/content-pages";

export default async function StoryArticle({ params }: PageProps<"/stories/[slug]">) {
  const { slug } = await params;
  return <ContentArticle slug={slug} backHref="/stories" backLabel="Success stories" />;
}
