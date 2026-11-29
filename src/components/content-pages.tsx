import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getPosts, getSession, isPaid } from "@/lib/data";
import { shortDate } from "@/lib/format";
import type { PostType } from "@/lib/types";
import { PostList } from "./post-list";
import { EmptyState, Eyebrow, Paywall, RiskNote } from "./ui";

export async function ContentIndex({
  types,
  eyebrow,
  title,
  intro,
  emptyTitle,
  emptyText,
}: {
  types: PostType[];
  eyebrow: string;
  title: string;
  intro: string;
  emptyTitle: string;
  emptyText: string;
}) {
  const lists = await Promise.all(types.map((t) => getPosts(t)));
  const posts = lists.flat().sort((a, b) => b.published_at.localeCompare(a.published_at));
  return (
    <div className="mx-auto max-w-[1000px] px-5 py-14">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-body">{intro}</p>
      <div className="mt-10">{posts.length ? <PostList posts={posts} /> : <EmptyState title={emptyTitle} text={emptyText} />}</div>
    </div>
  );
}

export async function ContentArticle({ slug, backHref, backLabel }: { slug: string; backHref: string; backLabel: string }) {
  const [{ card, full }, session] = await Promise.all([getPost(slug), getSession()]);
  if (!card) notFound();
  const locked = card.is_premium && !isPaid(session.profile);
  const paragraphs = (full?.body ?? "").split(/\n{2,}/).filter(Boolean);

  return (
    <article className="mx-auto max-w-[760px] px-5 py-14">
      <Link href={backHref} className="text-[14px] text-muted hover:text-ink">← {backLabel}</Link>
      <div className="mt-6 flex items-center gap-2 text-[13px] text-muted">
        <span>{shortDate(card.published_at)}</span>
        {card.is_premium && <span className="rounded-full bg-navy px-2 py-0.5 font-semibold text-gold">Members</span>}
      </div>
      <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight md:text-4xl">{card.title}</h1>
      <p className="mt-4 text-[18px] leading-relaxed text-body">{card.summary}</p>

      <div className="mt-8">
        {locked ? (
          <Paywall text="This piece is for Pro and Elite members. Join to read every news summary, insight and investor story." />
        ) : (
          <div className="flex flex-col gap-5 text-[16.5px] leading-[1.75] text-body">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}
      </div>

      {card.source_url && paragraphs.length === 0 && !locked && (
        <a href={card.source_url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-navy-2">
          Read the full story at {card.source_name ?? "the source"} →
        </a>
      )}
      {card.source_url && (
        <p className="mt-8 text-[14px] text-muted">
          Source:{" "}
          <a href={card.source_url} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline">
            {card.source_name ?? "original article"}
          </a>
        </p>
      )}
      {(card.type === "story" || card.type === "case_study") && (
        <div className="mt-8">
          <RiskNote compact />
        </div>
      )}
    </article>
  );
}
