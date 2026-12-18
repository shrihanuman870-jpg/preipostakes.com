import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, getPosts, getSession, isPaid } from "@/lib/data";
import { shortDate } from "@/lib/format";
import type { PostType } from "@/lib/types";
import { abs, jsonLd, SITE_NAME } from "@/lib/site";
import { FeaturedPost, PostList } from "./post-list";
import { Cover } from "./cover";
import { EmptyState, Eyebrow, Paywall, RiskNote } from "./ui";
import { Reveal } from "./reveal";
import { VideoCard } from "./video-card";

export type Video = { id: string; title: string; channel?: string };

export async function ContentIndex({
  types,
  eyebrow,
  title,
  intro,
  emptyTitle,
  emptyText,
  videos,
  videosTitle,
  dark = false,
}: {
  types: PostType[];
  eyebrow: string;
  title: string;
  intro: string;
  emptyTitle: string;
  emptyText: string;
  videos?: Video[];
  videosTitle?: string;
  dark?: boolean;
}) {
  const lists = await Promise.all(types.map((t) => getPosts(t)));
  const posts = lists.flat().sort((a, b) => b.published_at.localeCompare(a.published_at));
  const [lead, ...rest] = posts;

  return (
    <div>
      <section className={`relative overflow-hidden ${dark ? "bg-navy text-white" : "bg-white"} grain`}>
        <div aria-hidden="true" className="mesh pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-40 blur-3xl" style={{ background: "radial-gradient(circle, #E9C46A 0%, transparent 65%)" }} />
        <div className="relative mx-auto max-w-[1240px] px-5 py-16 md:py-20">
          <div className="rise flex items-center gap-2">
            <span className="live-dot h-2 w-2 rounded-full bg-[#2BD07A]" />
            <Eyebrow light={dark}>{eyebrow}</Eyebrow>
          </div>
          <h1 className="rise-2 mt-3 max-w-3xl font-display text-4xl font-bold tracking-tight md:text-6xl">{title}</h1>
          <p className={`rise-3 mt-4 max-w-2xl text-[17px] leading-relaxed ${dark ? "text-mist" : "text-body"}`}>{intro}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-5 py-12">
        {posts.length ? (
          <div className="flex flex-col gap-10">
            {lead && (
              <Reveal>
                <FeaturedPost post={lead} />
              </Reveal>
            )}
            {rest.length > 0 && (
              <Reveal>
                <PostList posts={rest} />
              </Reveal>
            )}
          </div>
        ) : (
          <EmptyState title={emptyTitle} text={emptyText} />
        )}

        {videos && videos.length > 0 && (
          <Reveal className="mt-16">
            <Eyebrow>Watch</Eyebrow>
            <h2 className="mb-6 mt-2 font-display text-3xl font-bold tracking-tight">{videosTitle ?? "Video briefings"}</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {videos.map((v) => (
                <VideoCard key={v.id} {...v} />
              ))}
            </div>
            <p className="mt-3 text-[13px] text-muted">Videos are embedded from YouTube and belong to their creators.</p>
          </Reveal>
        )}
      </div>
    </div>
  );
}

export async function ContentArticle({ slug, backHref, backLabel }: { slug: string; backHref: string; backLabel: string }) {
  const [{ card, full }, session] = await Promise.all([getPost(slug), getSession()]);
  if (!card) notFound();
  const locked = card.is_premium && !isPaid(session.profile);
  const paragraphs = (full?.body ?? "").split(/\n{2,}/).filter(Boolean);

  const structured = {
    "@context": "https://schema.org",
    "@type": card.type === "news" ? "NewsArticle" : "Article",
    headline: card.title,
    description: card.summary,
    datePublished: card.published_at,
    mainEntityOfPage: abs(`${backHref}/${card.slug}`),
    image: [abs(`${backHref}/${card.slug}/opengraph-image`)],
    author: { "@type": "Organization", name: SITE_NAME, url: abs("/") },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: abs("/icon") } },
    isAccessibleForFree: !card.is_premium,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <div className="relative">
        <Cover post={card} big className="h-[300px] md:h-[420px]" />
      </div>
      <div className="mx-auto -mt-20 max-w-[820px] px-5 pb-16">
        <div className="rise relative rounded-3xl border border-line bg-white p-7 shadow-xl md:p-10">
          <Link href={backHref} className="text-[14px] text-muted hover:text-ink">← {backLabel}</Link>
          <div className="mt-5 flex items-center gap-2 text-[13px] text-muted">
            <span>{shortDate(card.published_at)}</span>
            {card.is_premium && <span className="rounded-full bg-navy px-2 py-0.5 font-semibold text-gold">Members</span>}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight md:text-[40px]">{card.title}</h1>
          <p className="mt-4 text-[18px] leading-relaxed text-body">{card.summary}</p>

          <div className="mt-8">
            {locked ? (
              <Paywall text="This piece is for Pro and Elite members. Join to read every news summary, insight and investor story." />
            ) : (
              <div className="flex flex-col gap-5 text-[17px] leading-[1.8] text-body">
                {paragraphs.map((p, i) => (
                  <p key={i} className={i === 0 ? "first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-gold-deep" : ""}>
                    {p}
                  </p>
                ))}
              </div>
            )}
          </div>

          {card.source_url && paragraphs.length === 0 && !locked && (
            <a href={card.source_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-navy-2">
              Read the full story at {card.source_name ?? "the source"} →
            </a>
          )}
          {card.source_url && (
            <p className="mt-8 border-t border-line pt-5 text-[14px] text-muted">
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
        </div>
      </div>
    </article>
  );
}
