import type { Metadata } from "next";
import { abs, jsonLd, SITE_NAME } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse, getMyCompletedLessons, getSession, isPaid } from "@/lib/data";
import { Eyebrow } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/learn/[course]">): Promise<Metadata> {
  const { course } = await params;
  const data = await getCourse(course);
  if (!data) return { title: "Course" };
  const description = `${data.course.description} Free video course on unlisted and pre-IPO shares: ${data.lessons.length} lessons.`;
  return {
    title: `${data.course.title}: free video course`,
    description,
    alternates: { canonical: `/learn/${course}` },
    openGraph: { type: "website", url: `/learn/${course}`, title: data.course.title, description, images: data.course.cover_url ? [data.course.cover_url] : undefined },
  };
}

export default async function CoursePage({ params }: PageProps<"/learn/[course]">) {
  const { course: slug } = await params;
  const [data, session, done] = await Promise.all([getCourse(slug), getSession(), getMyCompletedLessons()]);
  if (!data) notFound();
  const paid = isPaid(session.profile);
  const { course, lessons } = data;

  const structured = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: abs(`/learn/${course.slug}`),
    inLanguage: "en-IN",
    isAccessibleForFree: true,
    provider: { "@type": "Organization", name: SITE_NAME, url: abs("/") },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: `PT${Math.max(1, lessons.length) * 10}M` },
    offers: { "@type": "Offer", price: 0, priceCurrency: "INR", category: "Free" },
  };

  return (
    <div className="mx-auto max-w-[860px] px-5 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <Link href="/learn" className="text-[14px] text-muted hover:text-ink">← Learn Academy</Link>
      <div className="relative mt-5 overflow-hidden rounded-3xl p-8 text-white md:p-10" style={{ background: course.color }}>
        {course.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        )}
        <div className="absolute inset-0" style={{ background: `linear-gradient(100deg, ${course.color} 30%, transparent 100%)` }} />
        <div className="relative">
        <Eyebrow light>Course</Eyebrow>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-4xl">{course.title}</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-white/85">{course.description}</p>
        </div>
      </div>
      <ol className="mt-8 flex flex-col gap-3">
        {lessons.map((l, i) => {
          const open = l.is_free || paid;
          return (
            <li key={l.id}>
              <Link
                href={open ? `/learn/${course.slug}/${l.slug}` : "/plans"}
                className="lift flex items-center gap-4 rounded-2xl border border-line bg-white p-4 hover:border-navy"
              >
                <span className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-navy">
                  {l.thumb && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                  )}
                  <span className={`absolute inset-0 flex items-center justify-center font-display text-sm font-bold text-white ${done.has(l.id) ? "bg-good/80" : "bg-black/30"}`}>
                    {done.has(l.id) ? "✓" : `▶ ${i + 1}`}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{l.title}</span>
                  <span className="block text-[13px] text-muted">{l.has_video ? "Video + notes" : "Reading"}</span>
                </span>
                {l.is_free ? (
                  <span className="rounded-full bg-[#E3F4EC] px-2.5 py-1 text-[12px] font-semibold text-[#0E6A4A]">Free</span>
                ) : !paid ? (
                  <span className="rounded-full bg-navy px-2.5 py-1 text-[12px] font-semibold text-gold">Members</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
