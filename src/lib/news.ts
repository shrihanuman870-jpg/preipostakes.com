import "server-only";
import { createServiceClient } from "./supabase/server";

/**
 * Daily pre-IPO news import.
 * Sources, all combined: Google News RSS (no key needed, headline + link only),
 * NewsData.io (NEWSDATA_API_KEY, optional) and GNews (GNEWS_API_KEY, optional).
 * Check each provider's current terms for commercial use before going live.
 */

type Item = {
  externalId: string;
  title: string;
  summary: string;
  url: string;
  source: string | null;
  image: string | null;
  publishedAt: string;
};

// Only keep stories that are clearly about the unlisted / pre-IPO / IPO-pipeline sector.
const MUST_MATCH = [
  "unlisted", "pre-ipo", "pre ipo", "drhp", "rhp", "draft red herring", "ipo", "grey market",
  "gmp", "listing", "sebi", "esop", "secondary sale", "valuation", "public issue", "stake sale", "funding round",
];

const QUERIES = ['"unlisted shares" OR "pre-IPO"', 'DRHP OR "IPO-bound" OR "files for IPO"'];

// Google News searches (India edition). Broad on purpose; MUST_MATCH filters afterwards.
const GOOGLE_QUERIES = [
  '"unlisted shares"',
  '"pre-IPO" India',
  "DRHP SEBI IPO",
  '"IPO-bound"',
  "SEBI nod IPO",
  '"unlisted market" OR "grey market premium"',
];

type SourceResult = { name: string; items: Item[]; error?: string };

function decodeEntities(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decodeEntities(m[1]).trim() : "";
};

/** Parses a Google News RSS feed. Exported for tests. */
export function parseGoogleNewsRss(xml: string): Item[] {
  const out: Item[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1];
    const source = tag(it, "source") || null;
    let title = tag(it, "title");
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const link = tag(it, "link");
    const guid = tag(it, "guid") || link;
    const pub = tag(it, "pubDate");
    if (!title || !link) continue;
    out.push({
      externalId: `gnewsrss:${guid}`,
      title,
      // Google's description only repeats the headline, so write a neutral one-liner instead.
      summary: `Reported by ${source ?? "the publisher"}. Open the source for the full story.`,
      url: link,
      source,
      image: null,
      publishedAt: pub ? new Date(pub).toISOString() : new Date().toISOString(),
    });
  }
  return out;
}

async function fromGoogleNews(): Promise<SourceResult> {
  const items: Item[] = [];
  const errors: string[] = [];
  await Promise.all(
    GOOGLE_QUERIES.map(async (q) => {
      try {
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:7d")}&hl=en-IN&gl=IN&ceid=IN:en`;
        const res = await fetch(url, { cache: "no-store", headers: { "User-Agent": "Mozilla/5.0 (compatible; preIPOstakes news bot)" }, signal: AbortSignal.timeout(10000) });
        if (!res.ok) return void errors.push(`HTTP ${res.status}`);
        items.push(...parseGoogleNewsRss(await res.text()));
      } catch (e) {
        errors.push(e instanceof Error ? e.message : "failed");
      }
    }),
  );
  return { name: "Google News", items, error: errors.length && !items.length ? errors[0] : undefined };
}

async function fromNewsData(key: string): Promise<SourceResult> {
  const out: Item[] = [];
  let error: string | undefined;
  for (const q of QUERIES) {
    const url = `https://newsdata.io/api/1/latest?apikey=${key}&country=in&language=en&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!res) { error = "network error"; continue; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status === "error") {
      error = data?.results?.message ?? `HTTP ${res.status}`;
      continue;
    }
    for (const a of data.results ?? []) {
      out.push({
        externalId: `newsdata:${a.article_id}`,
        title: a.title,
        summary: a.description ?? "",
        url: a.link,
        source: a.source_name ?? a.source_id ?? null,
        image: a.image_url ?? null,
        publishedAt: a.pubDate ? new Date(a.pubDate.replace(" ", "T") + "Z").toISOString() : new Date().toISOString(),
      });
    }
  }
  return { name: "NewsData", items: out, error: out.length ? undefined : error };
}

async function fromGNews(key: string): Promise<SourceResult> {
  const out: Item[] = [];
  let error: string | undefined;
  for (const q of QUERIES) {
    const url = `https://gnews.io/api/v4/search?country=in&lang=en&max=10&apikey=${key}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!res) { error = "network error"; continue; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      error = data?.errors?.[0] ?? `HTTP ${res.status}`;
      continue;
    }
    for (const a of data.articles ?? []) {
      out.push({
        externalId: `gnews:${a.url}`,
        title: a.title,
        summary: a.description ?? "",
        url: a.url,
        source: a.source?.name ?? null,
        image: a.image ?? null,
        publishedAt: a.publishedAt ?? new Date().toISOString(),
      });
    }
  }
  return { name: "GNews", items: out, error: out.length ? undefined : error };
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

function clip(s: string, n = 280) {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t;
}

export type ImportResult = { fetched: number; matched: number; imported: number; sources: { name: string; count: number; error?: string }[]; error?: string };

export async function importNews(): Promise<ImportResult> {
  const newsdata = process.env.NEWSDATA_API_KEY?.trim();
  const gnews = process.env.GNEWS_API_KEY?.trim();
  const results = await Promise.all([
    fromGoogleNews(),
    newsdata ? fromNewsData(newsdata) : null,
    gnews ? fromGNews(gnews) : null,
  ]);
  const sources = results.filter((r): r is SourceResult => r !== null);
  const items = sources.flatMap((r) => r.items);
  const sourceSummary = sources.map((r) => ({ name: r.name, count: r.items.length, error: r.error }));
  const db = createServiceClient();
  const { data: companies } = await db.from("companies").select("id, name, short_name");

  const matchCompany = (text: string) => {
    const t = text.toLowerCase();
    const hit = (companies ?? []).find((c) => {
      const base = c.name.toLowerCase().replace(/\s*\(.*\)/, "").replace(/ limited| ltd\.?/g, "");
      const brand = c.name.match(/\(([^)]+)\)/)?.[1]?.toLowerCase();
      return t.includes(base) || (brand && brand.length > 2 && new RegExp(`\\b${brand}\\b`).test(t));
    });
    return hit?.id ?? null;
  };

  // Skip headlines we already have (from any source) so the same story isn't imported twice.
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data: existing } = await db.from("posts").select("title").eq("type", "news").gte("published_at", since).limit(2000);
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const seen = new Set<string>((existing ?? []).map((p) => norm(p.title)));
  const rows = items
    .filter((i) => i.title && i.url)
    .filter((i) => MUST_MATCH.some((k) => (i.title + " " + i.summary).toLowerCase().includes(k)))
    .filter((i) => Date.now() - new Date(i.publishedAt).getTime() < 14 * 86_400_000)
    .filter((i) => (seen.has(norm(i.title)) ? false : (seen.add(norm(i.title)), true)))
    .map((i) => ({
      type: "news",
      external_id: i.externalId,
      slug: `${slugify(i.title)}-${Math.abs(hash(i.externalId)).toString(36)}`,
      title: i.title,
      summary: clip(i.summary || i.title),
      body: null,
      source_url: i.url,
      source_name: i.source,
      cover_url: i.image,
      company_id: matchCompany(i.title + " " + i.summary),
      is_premium: false,
      auto_imported: true,
      published_at: i.publishedAt,
    }));

  if (!rows.length) return { fetched: items.length, matched: 0, imported: 0, sources: sourceSummary };
  // Insert one by one so a single bad row (e.g. a duplicate slug) can't block the rest.
  let imported = 0;
  let lastError: string | undefined;
  for (const row of rows.slice(0, 60)) {
    const { error, count } = await db.from("posts").upsert(row, { onConflict: "external_id", ignoreDuplicates: true, count: "exact" });
    if (error) lastError = error.message;
    else imported += count ?? 0;
  }
  return { fetched: items.length, matched: rows.length, imported, sources: sourceSummary, error: imported ? undefined : lastError };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
