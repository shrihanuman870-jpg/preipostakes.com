import Link from "next/link";
import type { PostCard } from "@/lib/types";
import { shortDate } from "@/lib/format";

const BASE: Record<PostCard["type"], string> = {
  news: "/news",
  insight: "/insights",
  story: "/stories",
  case_study: "/stories",
};

export function PostList({ posts, compact = false }: { posts: PostCard[]; compact?: boolean }) {
  return (
    <ul className={compact ? "flex flex-col divide-y divide-line" : "grid gap-4 md:grid-cols-2"}>
      {posts.map((p) => (
        <li key={p.id} className={compact ? "py-4" : "rounded-2xl border border-line bg-white p-6"}>
          <div className="flex items-center gap-2 text-[12.5px] text-muted">
            <span>{shortDate(p.published_at)}</span>
            {p.is_premium && <span className="rounded-full bg-navy px-2 py-0.5 font-semibold text-gold">Members</span>}
            {p.source_name && <span>· {p.source_name}</span>}
          </div>
          <Link href={`${BASE[p.type]}/${p.slug}`} className="mt-1.5 block font-display text-[17px] font-semibold leading-snug hover:text-gold-deep">
            {p.title}
          </Link>
          {!compact && <p className="mt-2 text-[15px] leading-relaxed text-body">{p.summary}</p>}
        </li>
      ))}
    </ul>
  );
}
