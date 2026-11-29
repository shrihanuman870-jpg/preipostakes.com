import "server-only";
import { createServiceClient } from "./supabase/server";

/**
 * Daily pre-IPO news import.
 * Provider: NewsData.io (free key at newsdata.io). Set NEWSDATA_API_KEY.
 * Alternative: GNews (gnews.io) — set GNEWS_API_KEY instead.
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
  "gmp", "listing", "sebi", "esop", "secondary sale", "valuation",
];

const QUERIES = ['"unlisted shares" OR "pre-IPO"', 'DRHP OR "IPO-bound" OR "files for IPO"'];

async function fromNewsData(key: string): Promise<Item[]> {
  const out: Item[] = [];
  for (const q of QUERIES) {
    const url = `https://newsdata.io/api/1/latest?apikey=${key}&country=in&language=en&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) continue;
    const data = await res.json();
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
  return out;
}

async function fromGNews(key: string): Promise<Item[]> {
  const out: Item[] = [];
  for (const q of QUERIES) {
    const url = `https://gnews.io/api/v4/search?country=in&lang=en&max=10&apikey=${key}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) continue;
    const data = await res.json();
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
  return out;
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

function clip(s: string, n = 280) {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t;
}

export async function importNews() {
  const newsdata = process.env.NEWSDATA_API_KEY;
  const gnews = process.env.GNEWS_API_KEY;
  if (!newsdata && !gnews) return { imported: 0, skipped: 0, error: "No news API key set" };

  const items = newsdata ? await fromNewsData(newsdata) : await fromGNews(gnews!);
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

  const seen = new Set<string>();
  const rows = items
    .filter((i) => i.title && i.url)
    .filter((i) => MUST_MATCH.some((k) => (i.title + " " + i.summary).toLowerCase().includes(k)))
    .filter((i) => (seen.has(i.title) ? false : (seen.add(i.title), true)))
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

  if (!rows.length) return { imported: 0, skipped: items.length };
  const { error, count } = await db.from("posts").upsert(rows, { onConflict: "external_id", ignoreDuplicates: true, count: "exact" });
  return { imported: count ?? rows.length, skipped: items.length - rows.length, error: error?.message };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
