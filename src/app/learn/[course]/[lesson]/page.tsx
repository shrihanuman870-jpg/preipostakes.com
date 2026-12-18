import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse, getLesson, getMyCompletedLessons, getSession } from "@/lib/data";
import { Paywall } from "@/components/ui";
import { VideoEmbed } from "@/components/video-embed";
import { CompleteButton } from "@/components/complete-button";

export async function generateMetadata({ params }: PageProps<"/learn/[course]/[lesson]">): Promise<Metadata> {
  const { course, lesson } = await params;
  const data = await getCourse(course);
  const card = data?.lessons.find((l) => l.slug === lesson);
  if (!card || !data) return { title: "Lesson" };
  return {
    title: `${card.title} · ${data.course.title}`,
    description: `Video lesson: ${card.title}. Part of the free "${data.course.title}" course on unlisted and pre-IPO shares.`,
    alternates: { canonical: `/learn/${course}/${lesson}` },
    openGraph: { type: "video.other", url: `/learn/${course}/${lesson}`, images: card.thumb ? [card.thumb] : undefined },
    robots: card.is_free ? undefined : { index: false, follow: true },
  };
}

export default async function LessonPage({ params }: PageProps<"/learn/[course]/[lesson]">) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const [data, lesson, session, done] = await Promise.all([
    getCourse(courseSlug),
    getLesson(courseSlug, lessonSlug),
    getSession(),
    getMyCompletedLessons(),
  ]);
  if (!data) notFound();
  const index = data.lessons.findIndex((l) => l.slug === lessonSlug);
  if (index < 0) notFound();
  const card = data.lessons[index];
  const next = data.lessons[index + 1];

  return (
    <article className="mx-auto max-w-[860px] px-5 py-14">
      <Link href={`/learn/${data.course.slug}`} className="text-[14px] text-muted hover:text-ink">← {data.course.title}</Link>
      <p className="mt-6 text-[13px] font-semibold text-gold-deep">Lesson {index + 1} of {data.lessons.length}</p>
      <h1 className="mt-1 font-display text-3xl font-bold tracking-tight md:text-4xl">{card.title}</h1>

      {!lesson ? (
        <div className="mt-8">
          <Paywall text="This lesson is for Pro and Elite members. The first lesson of every course is free." />
        </div>
      ) : (
        <>
          {lesson.video_url && (
            <div className="mt-8">
              <VideoEmbed url={lesson.video_url} title={lesson.title} />
            </div>
          )}
          <div className="mt-8 flex flex-col gap-5 text-[16.5px] leading-[1.75] text-body">
            {(lesson.body ?? "").split(/\n{2,}/).filter(Boolean).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            {session.userId && <CompleteButton lessonId={lesson.id} done={done.has(lesson.id)} />}
            {next && (
              <Link href={`/learn/${data.course.slug}/${next.slug}`} className="min-h-11 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-navy-2">
                Next: {next.title} →
              </Link>
            )}
          </div>
        </>
      )}
    </article>
  );
}
