import Link from "next/link";
import type { PostCard } from "@/lib/types";
import { shortDate } from "@/lib/format";
import { Cover } from "./cover";

export const POST_BASE: Record<PostCard["type"], string> = {
  news: "/news",
  insight: "/insights",
  story: "/stories",
  case_study: "/stories",
};

function Meta({ p, light = false }: { p: PostCard; light?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 text-[12.5px] ${light ? "text-white/70" : "text-muted"}`}>
      <span>{shortDate(p.published_at)}</span>
      {p.is_premium && <span className="rounded-full bg-gold px-2 py-0.5 font-semibold text-navy">Members</span>}
    </div>
  );
}

/** Big magazine-style lead story. */
export function FeaturedPost({ post }: { post: PostCard }) {
  return (
    <Link href={`${POST_BASE[post.type]}/${post.slug}`} className="lift group grid overflow-hidden rounded-3xl border border-line bg-white md:grid-cols-[1.25fr_1fr]">
      <Cover post={post} big className="min-h-[260px] md:min-h-[380px]" />
      <div className="flex flex-col justify-center gap-4 p-8">
        <Meta p={post} />
        <h2 className="font-display text-2xl font-bold leading-tight tracking-tight group-hover:text-gold-deep md:text-[32px]">{post.title}</h2>
        <p className="text-[16px] leading-relaxed text-body">{post.summary}</p>
        <span className="mt-2 text-[15px] font-semibold text-gold-deep">Read the full story →</span>
      </div>
    </Link>
  );
}

export function PostList({ posts, compact = false }: { posts: PostCard[]; compact?: boolean }) {
  if (compact) {
    return (
      <ul className="flex flex-col gap-4">
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={`${POST_BASE[p.type]}/${p.slug}`} className="group flex gap-4">
              <Cover post={{ ...p, highlight: null, source_name: null }} className="h-20 w-28 shrink-0 rounded-xl" />
              <span className="min-w-0">
                <Meta p={p} />
                <span className="mt-1 line-clamp-3 block font-display text-[15px] font-semibold leading-snug group-hover:text-gold-deep">{p.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => (
        <li key={p.id}>
          <Link href={`${POST_BASE[p.type]}/${p.slug}`} className="lift group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white">
            <Cover post={p} className="aspect-[16/10]" />
            <div className="flex flex-1 flex-col gap-2.5 p-6">
              <Meta p={p} />
              <h3 className="font-display text-[18px] font-semibold leading-snug group-hover:text-gold-deep">{p.title}</h3>
              <p className="line-clamp-3 text-[15px] leading-relaxed text-body">{p.summary}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
