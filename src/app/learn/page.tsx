import type { Metadata } from "next";
import Link from "next/link";
import { getCourses } from "@/lib/data";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = { title: "Learn Academy", description: "Short courses on unlisted shares, demat transfers, DRHPs, lock-in and tax." };

export default async function LearnPage() {
  const courses = await getCourses();
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-14">
      <Eyebrow>Learn Academy</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">Learn before you invest</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-body">
        Short, plain-language courses. The first lesson of every course is free; Pro and Elite members get every lesson.
      </p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((c, i) => (
          <Link key={c.id} href={`/learn/${c.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white hover:border-navy">
            <div className="flex h-28 items-end p-5" style={{ background: c.color }}>
              <span className="font-display text-sm font-bold text-gold">Course {String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h2 className="font-display text-lg font-semibold group-hover:text-gold-deep">{c.title}</h2>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-body">{c.description}</p>
              <span className="mt-4 text-[13px] font-semibold text-muted">{c.lessons} lesson{c.lessons === 1 ? "" : "s"}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
