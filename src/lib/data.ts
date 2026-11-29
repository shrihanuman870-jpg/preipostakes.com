import "server-only";
import { createClient, isSupabaseConfigured } from "./supabase/server";
import { seedCompanies } from "./seed";
import type { Company, CompanyPerson, Enquiry, Post, PostCard, PostType, PricePoint, Profile } from "./types";

const COMPANY_COLS =
  "id, slug, name, short_name, sector, sector_group, tagline, about, business_model, indicative_price, price_updated_at, min_lot, valuation_text, ipo_status, isin, logo_url, brand_color, is_featured";

export async function getCompanies(): Promise<Company[]> {
  if (!isSupabaseConfigured) return seedCompanies;
  const supabase = await createClient();
  const [{ data: companies }, { data: counts }] = await Promise.all([
    supabase.from("companies").select(COMPANY_COLS).eq("is_published", true).order("name"),
    supabase.from("company_upvote_counts").select("company_id, upvotes"),
  ]);
  const byId = new Map((counts ?? []).map((c) => [c.company_id as string, Number(c.upvotes)]));
  return ((companies ?? []) as Company[])
    .map((c) => ({ ...c, upvotes: byId.get(c.id) ?? 0 }))
    .sort((a, b) => (b.upvotes ?? 0) - (a.upvotes ?? 0));
}

export async function getCompany(slug: string) {
  if (!isSupabaseConfigured) {
    const company = seedCompanies.find((c) => c.slug === slug) ?? null;
    return { company, people: [] as CompanyPerson[], prices: [] as PricePoint[] };
  }
  const supabase = await createClient();
  const { data: company } = await supabase
    .from("companies")
    .select(COMPANY_COLS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!company) return { company: null, people: [], prices: [] };
  const [{ data: people }, { data: prices }, { data: count }] = await Promise.all([
    supabase.from("company_people").select("name, role").eq("company_id", company.id).order("sort"),
    supabase.from("price_history").select("price, recorded_on").eq("company_id", company.id).order("recorded_on"),
    supabase.from("company_upvote_counts").select("upvotes").eq("company_id", company.id).maybeSingle(),
  ]);
  return {
    company: { ...(company as Company), upvotes: Number(count?.upvotes ?? 0) },
    people: (people ?? []) as CompanyPerson[],
    prices: (prices ?? []) as PricePoint[],
  };
}

export async function getPosts(type: PostType, opts: { limit?: number; companyId?: string } = {}): Promise<PostCard[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  let q = supabase.from("post_cards").select("*").eq("type", type).order("published_at", { ascending: false });
  if (opts.companyId) q = q.eq("company_id", opts.companyId);
  if (opts.limit) q = q.limit(opts.limit);
  const { data } = await q;
  return (data ?? []) as PostCard[];
}

/** Full post. RLS only returns the body of a premium post to paying members. */
export async function getPost(slug: string): Promise<{ card: PostCard | null; full: Post | null }> {
  if (!isSupabaseConfigured) return { card: null, full: null };
  const supabase = await createClient();
  const [{ data: card }, { data: full }] = await Promise.all([
    supabase.from("post_cards").select("*").eq("slug", slug).maybeSingle(),
    supabase.from("posts").select("*").eq("slug", slug).maybeSingle(),
  ]);
  return { card: (card as PostCard) ?? null, full: (full as Post) ?? null };
}

export async function getSession(): Promise<{ userId: string | null; email: string | null; profile: Profile | null }> {
  if (!isSupabaseConfigured) return { userId: null, email: null, profile: null };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { userId: null, email: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, plan, plan_expires_at, role")
    .eq("id", user.id)
    .maybeSingle();
  return { userId: user.id, email: user.email ?? null, profile: (profile as Profile) ?? null };
}

export function isPaid(profile: Profile | null) {
  if (!profile || profile.plan === "free") return false;
  return !profile.plan_expires_at || new Date(profile.plan_expires_at) > new Date();
}

export async function getMyEnquiries(): Promise<Enquiry[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("enquiries")
    .select("id, side, quantity, status, created_at, companies(name, slug)")
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Enquiry[];
}

export async function getMyWatchlist(): Promise<Company[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("watchlist").select(`companies(${COMPANY_COLS})`);
  return (data ?? []).map((r) => r.companies as unknown as Company).filter(Boolean);
}

export async function getMyUpvotes(): Promise<Set<string>> {
  if (!isSupabaseConfigured) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.from("upvotes").select("company_id");
  return new Set((data ?? []).map((r) => r.company_id as string));
}
