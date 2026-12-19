import "server-only";
import { cache } from "react";
import { createClient, isSupabaseConfigured } from "./supabase/server";
import { seedCompanies } from "./seed";
import { seedCourses, thumb } from "./courses-seed";
import { seedPosts } from "./content-seed";
import { profiles as seedProfiles, seedAlerts, PROFILE_DATE } from "./company-profiles";
import type { Company, CompanyAlert, CompanyPerson, CompanyProfile, Enquiry, Post, PostCard, PostType, PricePoint, Profile } from "./types";

const COMPANY_COLS =
  "id, slug, name, short_name, sector, sector_group, tagline, about, business_model, indicative_price, price_updated_at, min_lot, valuation_text, ipo_status, isin, logo_url, brand_color, is_featured";

export const getCompanies = cache(async (): Promise<Company[]> => {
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
});

export async function getCompany(slug: string) {
  if (!isSupabaseConfigured) {
    const company = seedCompanies.find((c) => c.slug === slug) ?? null;
    const sp = seedProfiles.find((p) => p.slug === slug);
    const withText = company && sp ? { ...company, about: sp.about, business_model: sp.business_model, isin: company.isin ?? sp.isin ?? null } : company;
    return { company: withText, people: (sp?.people ?? []) as CompanyPerson[], prices: [] as PricePoint[] };
  }
  const supabase = await createClient();
  const { data: company } = await supabase
    .from("companies")
    .select(COMPANY_COLS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!company) return { company: null, people: [] as CompanyPerson[], prices: [] as PricePoint[] };
  const [{ data: people }, { data: prices }, { data: count }] = await Promise.all([
    supabase.from("company_people").select("name, role").eq("company_id", company.id).order("sort"),
    supabase.from("price_history").select("price, recorded_on").eq("company_id", company.id).order("recorded_on"),
    supabase.from("company_upvote_counts").select("upvotes").eq("company_id", company.id).maybeSingle(),
  ]);
  const sp = seedProfiles.find((p) => p.slug === slug);
  const c = company as Company;
  return {
    company: { ...c, about: c.about ?? sp?.about ?? null, business_model: c.business_model ?? sp?.business_model ?? null, upvotes: Number(count?.upvotes ?? 0) },
    people: (people?.length ? people : (sp?.people ?? [])) as CompanyPerson[],
    prices: (prices ?? []) as PricePoint[],
  };
}

function demoPosts(): Post[] {
  return seedPosts.map((p) => ({
    ...p,
    id: p.slug,
    company_id: null,
    cover_url: null,
    published_at: new Date(Date.now() - p.daysAgo * 86400000).toISOString(),
  }));
}

export async function getPosts(type: PostType, opts: { limit?: number; companyId?: string } = {}): Promise<PostCard[]> {
  if (!isSupabaseConfigured) {
    return demoPosts().filter((p) => p.type === type).slice(0, opts.limit ?? 50);
  }
  const supabase = await createClient();
  let q = supabase.from("post_cards").select("*").eq("type", type).order("published_at", { ascending: false });
  if (opts.companyId) q = q.eq("company_id", opts.companyId);
  if (opts.limit) q = q.limit(opts.limit);
  const { data } = await q;
  return (data ?? []) as PostCard[];
}

/** Full post. RLS only returns the body of a premium post to paying members. */
export async function getPost(slug: string): Promise<{ card: PostCard | null; full: Post | null }> {
  if (!isSupabaseConfigured) {
    const p = demoPosts().find((x) => x.slug === slug) ?? null;
    return { card: p, full: p };
  }
  const supabase = await createClient();
  const [{ data: card }, { data: full }] = await Promise.all([
    supabase.from("post_cards").select("*").eq("slug", slug).maybeSingle(),
    supabase.from("posts").select("*").eq("slug", slug).maybeSingle(),
  ]);
  return { card: (card as PostCard) ?? null, full: (full as Post) ?? null };
}

/** Logged-in user + profile. Cached per request, so the header and the page share one lookup. */
export const getSession = cache(async (): Promise<{ userId: string | null; email: string | null; profile: Profile | null }> => {
  if (!isSupabaseConfigured) return { userId: null, email: null, profile: null };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const user = claims?.sub ? { id: claims.sub, email: (claims.email as string | undefined) ?? null } : null;
  if (!user) return { userId: null, email: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, plan, plan_expires_at, role")
    .eq("id", user.id)
    .maybeSingle();
  return { userId: user.id, email: user.email ?? null, profile: (profile as Profile) ?? null };
});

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

export const getMyWatchlist = cache(async (): Promise<Company[]> => {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("watchlist").select(`companies(${COMPANY_COLS})`);
  return (data ?? []).map((r) => r.companies as unknown as Company).filter(Boolean);
});

export const getMyUpvotes = cache(async (): Promise<Set<string>> => {
  if (!isSupabaseConfigured) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.from("upvotes").select("company_id");
  return new Set((data ?? []).map((r) => r.company_id as string));
});

// ─────────────── Learn Academy ───────────────

export type CourseCard = { id: string; slug: string; title: string; description: string; color: string; level: string | null; cover_url: string | null; lessons: number; minutes?: number };
export type LessonCard = { id: string; slug: string; title: string; is_free: boolean; has_video: boolean; thumb?: string | null };
export type Lesson = LessonCard & { video_url: string | null; body: string | null };

export const getCourses = cache(async (): Promise<CourseCard[]> => {
  if (!isSupabaseConfigured) {
    return seedCourses.map((c) => ({
      id: c.slug, slug: c.slug, title: c.title, description: c.description, color: c.color, level: c.level,
      cover_url: thumb(c.lessons[0]?.video_url), lessons: c.lessons.length, minutes: c.lessons.reduce((a, l) => a + l.minutes, 0),
    }));
  }
  const supabase = await createClient();
  const [{ data: courses }, { data: lessons }] = await Promise.all([
    supabase.from("courses").select("id, slug, title, description, color, level, cover_url").order("sort"),
    supabase.from("lesson_cards").select("course_id"),
  ]);
  return (courses ?? []).map((c) => ({ ...c, lessons: (lessons ?? []).filter((l) => l.course_id === c.id).length })) as CourseCard[];
});

export async function getCourse(slug: string) {
  if (!isSupabaseConfigured) {
    const c = seedCourses.find((x) => x.slug === slug);
    if (!c) return null;
    return {
      course: { id: c.slug, slug: c.slug, title: c.title, description: c.description, color: c.color, level: c.level, cover_url: thumb(c.lessons[0]?.video_url), lessons: c.lessons.length },
      lessons: c.lessons.map((l) => ({ id: l.slug, slug: l.slug, title: l.title, is_free: l.is_free, has_video: !!l.video_url, thumb: thumb(l.video_url) })),
    };
  }
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("id, slug, title, description, color, level, cover_url").eq("slug", slug).maybeSingle();
  if (!course) return null;
  const { data: lessons } = await supabase
    .from("lesson_cards")
    .select("id, slug, title, is_free, has_video, thumb")
    .eq("course_id", course.id)
    .order("sort");
  return { course: { ...(course as Omit<CourseCard, "lessons">), lessons: lessons?.length ?? 0 }, lessons: (lessons ?? []) as LessonCard[] };
}

/** Lesson content; RLS returns nothing for a paid lesson unless the visitor is a paying member. */
export async function getLesson(courseSlug: string, lessonSlug: string): Promise<Lesson | null> {
  if (!isSupabaseConfigured) {
    const l = seedCourses.find((c) => c.slug === courseSlug)?.lessons.find((x) => x.slug === lessonSlug);
    if (!l || !l.is_free) return null;
    return { id: l.slug, slug: l.slug, title: l.title, is_free: l.is_free, has_video: !!l.video_url, video_url: l.video_url, body: l.body };
  }
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("id").eq("slug", courseSlug).maybeSingle();
  if (!course) return null;
  const { data } = await supabase.from("lessons").select("id, slug, title, is_free, video_url, body").eq("course_id", course.id).eq("slug", lessonSlug).maybeSingle();
  return data ? ({ ...data, has_video: !!data.video_url } as Lesson) : null;
}

export async function getMyCompletedLessons(): Promise<Set<string>> {
  if (!isSupabaseConfigured) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.from("lesson_progress").select("lesson_id");
  return new Set((data ?? []).map((r) => r.lesson_id as string));
}

// ─────────────── Community ───────────────
export type CommentRow = { id: string; body: string; created_at: string; author: string; is_member: boolean };

export async function getComments(companyId: string): Promise<CommentRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("comment_feed")
    .select("id, body, created_at, author, is_member")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as CommentRow[];
}

export async function getLeaderboard(window: "week" | "month"): Promise<(Company & { votes: number })[]> {
  const companies = await getCompanies();
  if (!isSupabaseConfigured) return companies.map((c) => ({ ...c, votes: 0 }));
  const supabase = await createClient();
  const { data } = await supabase.from("company_upvotes_recent").select("company_id, week, month");
  const byId = new Map((data ?? []).map((r) => [r.company_id as string, Number(r[window])]));
  return companies.map((c) => ({ ...c, votes: byId.get(c.id) ?? 0 })).sort((a, b) => b.votes - a.votes);
}

// ─────────────── Expert calls ───────────────
export type Slot = { id: string; starts_at: string; duration_min: number; expert_name: string };
export type Booking = { id: string; topic: string; status: string; meet_link: string | null; call_slots: Slot | null };

export async function getOpenSlots(): Promise<Slot[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("call_slots")
    .select("id, starts_at, duration_min, expert_name")
    .eq("is_booked", false)
    .gt("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(40);
  return (data ?? []) as Slot[];
}

export async function getMyBookings(): Promise<Booking[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id, topic, status, meet_link, call_slots(id, starts_at, duration_min, expert_name)")
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Booking[];
}

export async function includedCallsLeft(userId: string | null): Promise<number> {
  if (!isSupabaseConfigured || !userId) return 0;
  const supabase = await createClient();
  const { data } = await supabase.rpc("included_calls_left", { uid: userId });
  return Number(data ?? 0);
}

export type KycDoc = { id: string; doc_type: string; status: string; created_at: string };
export async function getMyKyc(): Promise<KycDoc[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("kyc_documents").select("id, doc_type, status, created_at").order("created_at", { ascending: false });
  return (data ?? []) as KycDoc[];
}

// ─────────────── Company profiles & alerts ───────────────

function staticProfile(slug: string): CompanyProfile | null {
  const p = seedProfiles.find((x) => x.slug === slug);
  if (!p) return null;
  return {
    founded: p.founded ?? null,
    headquarters: p.headquarters ?? null,
    website: p.website ?? null,
    key_metrics: p.metrics,
    strengths: p.strengths,
    risks: p.risks,
    profile_sources: p.sources,
    profile_updated_at: PROFILE_DATE,
  };
}

/** Research profile from the database, falling back to the built-in research if the update SQL hasn't been run yet. */
export async function getCompanyProfile(companyId: string, slug: string): Promise<CompanyProfile | null> {
  if (!isSupabaseConfigured) return staticProfile(slug);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .select("founded, headquarters, website, key_metrics, strengths, risks, profile_sources, profile_updated_at")
    .eq("id", companyId)
    .maybeSingle();
  if (error || !data) return staticProfile(slug);
  const p = data as CompanyProfile;
  const empty = !p.key_metrics?.length && !p.risks?.length && !p.strengths?.length && !p.founded;
  return empty ? staticProfile(slug) : p;
}

const ALERT_COLS =
  "id, company_id, kind, severity, title, body, alert_date, source_name, source_url, is_auto, company:companies(slug, name, short_name, logo_url, brand_color)";

function demoAlerts(): CompanyAlert[] {
  return seedAlerts
    .map((a, i) => {
      const c = a.slug ? seedCompanies.find((x) => x.slug === a.slug) : null;
      return {
        id: String(i),
        company_id: c?.id ?? null,
        kind: a.kind,
        severity: a.severity,
        title: a.title,
        body: a.body,
        alert_date: a.date,
        source_name: a.source_name,
        source_url: a.source_url,
        company: c ? { slug: c.slug, name: c.name, short_name: c.short_name, logo_url: c.logo_url, brand_color: c.brand_color } : null,
      };
    })
    .sort((a, b) => b.alert_date.localeCompare(a.alert_date));
}

export async function getAlerts(opts: { companyId?: string; companyIds?: string[]; severity?: string; limit?: number } = {}): Promise<CompanyAlert[]> {
  const filter = (list: CompanyAlert[]) =>
    list
      .filter((a) => (opts.companyId ? a.company_id === opts.companyId : true))
      .filter((a) => (opts.companyIds ? a.company_id !== null && opts.companyIds.includes(a.company_id) : true))
      .filter((a) => (opts.severity ? a.severity === opts.severity : true))
      .slice(0, opts.limit ?? 200);
  if (!isSupabaseConfigured) return filter(demoAlerts());
  const supabase = await createClient();
  let query = supabase.from("company_alerts").select(ALERT_COLS).eq("is_published", true).order("alert_date", { ascending: false }).order("id", { ascending: false });
  if (opts.companyId) query = query.eq("company_id", opts.companyId);
  if (opts.companyIds) query = query.in("company_id", opts.companyIds.length ? opts.companyIds : ["00000000-0000-0000-0000-000000000000"]);
  if (opts.severity) query = query.eq("severity", opts.severity);
  const { data, error } = await query.limit(opts.limit ?? 200);
  if (error) {
    // Table not created yet: show the built-in research, matched to live companies by slug.
    const companies = await getCompanies();
    const bySlug = new Map(companies.map((c) => [c.slug, c]));
    const mapped = demoAlerts().map((a) => {
      const c = a.company ? bySlug.get(a.company.slug) : null;
      return { ...a, company_id: c?.id ?? (a.company ? "missing" : null) };
    });
    return filter(mapped);
  }
  return ((data ?? []) as unknown as CompanyAlert[]).map((a) => ({ ...a, id: String(a.id) }));
}
