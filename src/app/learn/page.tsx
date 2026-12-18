import type { Metadata } from "next";
import { getCourses } from "@/lib/data";
import { Eyebrow } from "@/components/ui";
import { CourseCard } from "@/components/course-card";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Free video courses on unlisted & pre-IPO shares",
  description: "Free video courses on unlisted shares: how pre-IPO shares work, demat transfers, reading a DRHP, lock-in rules, tax and red flags.",
  alternates: { canonical: "/learn" },
};

export default async function LearnPage() {
  const courses = await getCourses();
  const lessons = courses.reduce((a, c) => a + c.lessons, 0);
  return (
    <div>
      <section className="grain relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" className="mesh pointer-events-none absolute -left-32 top-0 h-[480px] w-[480px] rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(circle, #1E4E8C 0%, transparent 65%)" }} />
        <div aria-hidden="true" className="mesh pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(circle, #E9C46A 0%, transparent 65%)" }} />
        <div className="relative mx-auto max-w-[1240px] px-5 py-16 md:py-24">
          <div className="rise"><Eyebrow light>Learn Academy</Eyebrow></div>
          <h1 className="rise-2 mt-3 max-w-3xl font-display text-4xl font-bold tracking-tight md:text-6xl">
            Learn before you <span className="text-shine">invest.</span>
          </h1>
          <p className="rise-3 mt-4 max-w-2xl text-[17px] leading-relaxed text-mist">
            {courses.length} video courses, {lessons} lessons, hand-picked from India&apos;s best finance educators and explained
            in plain words. The first lesson of every course is free.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-5 py-14">
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c, i) => (
            <Reveal key={c.id} delay={(i % 3) * 90}>
              <CourseCard c={c} index={i} />
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-[13px] text-muted">Lesson videos are embedded from YouTube and belong to their creators.</p>
      </div>
    </div>
  );
}
