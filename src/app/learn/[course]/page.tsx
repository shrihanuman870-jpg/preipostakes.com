import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse, getMyCompletedLessons, getSession, isPaid } from "@/lib/data";
import { Eyebrow } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/learn/[course]">): Promise<Metadata> {
  const { course } = await params;
  const data = await getCourse(course);
  return { title: data?.course.title ?? "Course" };
}

export default async function CoursePage({ params }: PageProps<"/learn/[course]">) {
  const { course: slug } = await params;
  const [data, session, done] = await Promise.all([getCourse(slug), getSession(), getMyCompletedLessons()]);
  if (!data) notFound();
  const paid = isPaid(session.profile);
  const { course, lessons } = data;

  return (
    <div className="mx-auto max-w-[860px] px-5 py-14">
      <Link href="/learn" className="text-[14px] text-muted hover:text-ink">← Learn Academy</Link>
      <div className="mt-5 rounded-3xl p-8 text-white" style={{ background: course.color }}>
        <Eyebrow light>Course</Eyebrow>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-4xl">{course.title}</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-white/85">{course.description}</p>
      </div>
      <ol className="mt-8 flex flex-col gap-3">
        {lessons.map((l, i) => {
          const open = l.is_free || paid;
          return (
            <li key={l.id}>
              <Link
                href={open ? `/learn/${course.slug}/${l.slug}` : "/plans"}
                className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 hover:border-navy"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${done.has(l.id) ? "bg-good text-white" : "bg-ivory text-ink"}`}>
                  {done.has(l.id) ? "✓" : i + 1}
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
