import { ContentArticle } from "@/components/content-pages";

export default async function InsightArticle({ params }: PageProps<"/insights/[slug]">) {
  const { slug } = await params;
  return <ContentArticle slug={slug} backHref="/insights" backLabel="Insights" />;
}
