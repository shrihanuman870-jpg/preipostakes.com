import Link from "next/link";
import type { CourseCard as Course } from "@/lib/data";

export function CourseCard({ c, index }: { c: Course; index: number }) {
  return (
    <Link href={`/learn/${c.slug}`} className="lift group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white">
      <div className="zoom relative aspect-video overflow-hidden" style={{ background: c.color }}>
        {c.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.cover_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${c.color}e6 0%, ${c.color}80 45%, transparent 100%)` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute left-5 top-5 flex items-center gap-2">
          <span className="rounded-full bg-gold px-3 py-1 text-[12px] font-bold text-navy">Course {String(index + 1).padStart(2, "0")}</span>
          {c.level && <span className="rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur">{c.level}</span>}
        </div>
        <span className="absolute bottom-5 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-white/95 shadow-xl transition group-hover:scale-110">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#0B1B2B" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        </span>
        <h3 className="absolute bottom-5 left-5 right-24 font-display text-[19px] font-bold leading-snug text-white drop-shadow">{c.title}</h3>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="flex-1 text-[15px] leading-relaxed text-body">{c.description}</p>
        <div className="mt-4 flex items-center gap-4 text-[13px] font-semibold text-muted">
          <span>▶ {c.lessons} video lesson{c.lessons === 1 ? "" : "s"}</span>
          {c.minutes ? <span>⏱ {c.minutes} min</span> : null}
          <span className="ml-auto text-good">First lesson free</span>
        </div>
      </div>
    </Link>
  );
}
