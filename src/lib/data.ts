import "server-only";
import { createClient, isSupabaseConfigured } from "./supabase/server";
import { seedCompanies } from "./seed";
import { seedCourses, thumb } from "./courses-seed";
import { seedPosts } from "./content-seed";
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

// ─────────────── Learn Academy ───────────────

export type CourseCard = { id: string; slug: string; title: string; description: string; color: string; level: string | null; cover_url: string | null; lessons: number; minutes?: number };
export type LessonCard = { id: string; slug: string; title: string; is_free: boolean; has_video: boolean; thumb?: string | null };
export type Lesson = LessonCard & { video_url: string | null; body: string | null };

export async function getCourses(): Promise<CourseCard[]> {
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
}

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
