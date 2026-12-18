import type { MetadataRoute } from "next";
import { getCompanies, getCourse, getCourses, getPosts } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const u = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"], lastModified: Date = now) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });

  const [companies, news, insights, stories, cases, courses] = await Promise.all([
    getCompanies(),
    getPosts("news", { limit: 500 }),
    getPosts("insight", { limit: 500 }),
    getPosts("story", { limit: 500 }),
    getPosts("case_study", { limit: 500 }),
    getCourses(),
  ]);
  const courseDetails = await Promise.all(courses.map((c) => getCourse(c.slug)));

  return [
    u("", 1, "daily"),
    u("/companies", 0.9, "daily"),
    u("/alerts", 0.9, "daily"),
    u("/news", 0.8, "daily"),
    u("/insights", 0.8, "weekly"),
    u("/stories", 0.8, "weekly"),
    u("/learn", 0.8, "weekly"),
    u("/plans", 0.7, "monthly"),
    u("/calls", 0.6, "monthly"),
    u("/leaderboard", 0.5, "daily"),
    ...["terms", "privacy", "refund", "risk"].map((s) => u(`/legal/${s}`, 0.2, "yearly")),
    ...companies.map((c) => u(`/companies/${c.slug}`, 0.9, "daily", c.price_updated_at ? new Date(c.price_updated_at) : now)),
    ...news.map((p) => u(`/news/${p.slug}`, 0.6, "monthly", new Date(p.published_at))),
    ...insights.map((p) => u(`/insights/${p.slug}`, 0.7, "monthly", new Date(p.published_at))),
    ...[...stories, ...cases].map((p) => u(`/stories/${p.slug}`, 0.7, "monthly", new Date(p.published_at))),
    ...courses.map((c) => u(`/learn/${c.slug}`, 0.7, "monthly")),
    ...courseDetails.flatMap((c) => (c ? c.lessons.filter((l) => l.is_free).map((l) => u(`/learn/${c.course.slug}/${l.slug}`, 0.5, "monthly")) : [])),
  ];
}
