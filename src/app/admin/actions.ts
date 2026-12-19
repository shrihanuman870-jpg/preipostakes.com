"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { importNews } from "@/lib/news";

async function staff(requireAdmin = false) {
  if (!isSupabaseConfigured) throw new Error("Supabase not configured");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!me || me.role === "member" || (requireAdmin && me.role !== "admin")) redirect("/dashboard");
  return { supabase, userId: user.id };
}

const str = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === null ? null : Number(v);
};
const bool = (f: FormData, k: string) => f.get(k) === "on";
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

// ─────────── Companies ───────────
export async function saveCompany(form: FormData) {
  const { supabase } = await staff();
  const id = str(form, "id");
  const name = str(form, "name")!;
  const row = {
    name,
    slug: str(form, "slug") ?? slugify(name),
    short_name: str(form, "short_name") ?? name.slice(0, 3).toUpperCase(),
    sector: str(form, "sector") ?? "",
    sector_group: str(form, "sector_group") ?? "Consumer",
    tagline: str(form, "tagline") ?? "",
    about: str(form, "about"),
    business_model: str(form, "business_model"),
    indicative_price: num(form, "indicative_price"),
    min_lot: num(form, "min_lot"),
    valuation_text: str(form, "valuation_text"),
    ipo_status: str(form, "ipo_status"),
    isin: str(form, "isin"),
    logo_url: str(form, "logo_url"),
    brand_color: str(form, "brand_color") ?? "#0B1B2B",
    is_featured: bool(form, "is_featured"),
    is_published: bool(form, "is_published"),
  };
  let companyId = id;
  if (row.is_featured) await supabase.from("companies").update({ is_featured: false }).neq("id", id ?? "00000000-0000-0000-0000-000000000000");
  if (id) {
    await supabase.from("companies").update(row).eq("id", id);
  } else {
    const { data } = await supabase.from("companies").insert(row).select("id").single();
    companyId = data?.id ?? null;
  }
  // Research profile (needs supabase/UPDATE_3_profiles_alerts.sql). Saved separately so the basics still save without it.
  if (companyId && form.has("key_metrics")) {
    const lines = (k: string) => String(form.get(k) ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    await supabase
      .from("companies")
      .update({
        founded: str(form, "founded"),
        headquarters: str(form, "headquarters"),
        website: str(form, "website"),
        key_metrics: lines("key_metrics").map((l) => {
          const [label, value, note] = l.split("|").map((x) => x.trim());
          return note ? { label, value: value ?? "", note } : { label, value: value ?? "" };
        }),
        strengths: lines("strengths"),
        risks: lines("risks"),
        profile_sources: lines("profile_sources").map((l) => {
          const [name, url] = l.split("|").map((x) => x.trim());
          return { name, url: url ?? name };
        }),
        profile_updated_at: new Date().toISOString().slice(0, 10),
      })
      .eq("id", companyId);
  }
  // Board & key people: one per line, "Name — Role"
  if (companyId) {
    const people = String(form.get("people") ?? "")
      .split("\n")
      .map((l) => l.split(/\s+[—-]\s+/))
      .filter(([n]) => n?.trim())
      .map(([n, r], i) => ({ company_id: companyId, name: n.trim(), role: (r ?? "").trim(), sort: i }));
    await supabase.from("company_people").delete().eq("company_id", companyId);
    if (people.length) await supabase.from("company_people").insert(people);
  }
  revalidatePath("/", "layout");
  redirect("/admin/companies");
}

// ─────────── Posts (news, insights, stories, case studies) ───────────
export async function savePost(form: FormData) {
  const { supabase } = await staff();
  const id = str(form, "id");
  const title = str(form, "title")!;
  const type = str(form, "type") ?? "news";
  const row = {
    type,
    title,
    slug: str(form, "slug") ?? slugify(title),
    summary: str(form, "summary") ?? "",
    body: str(form, "body"),
    source_url: str(form, "source_url"),
    source_name: str(form, "source_name"),
    cover_url: str(form, "cover_url"),
    company_id: str(form, "company_id"),
    is_premium: bool(form, "is_premium"),
    is_published: bool(form, "is_published"),
    consent_on_file: bool(form, "consent_on_file"),
  };
  if (type === "story" && !row.consent_on_file && row.is_published) {
    redirect(`/admin/posts/${id ?? "new"}?error=consent`);
  }
  if (id) await supabase.from("posts").update(row).eq("id", id);
  else await supabase.from("posts").insert(row);
  revalidatePath("/", "layout");
  redirect(`/admin/posts?type=${type}`);
}

export async function deletePost(form: FormData) {
  const { supabase } = await staff();
  await supabase.from("posts").delete().eq("id", String(form.get("id")));
  revalidatePath("/", "layout");
  redirect("/admin/posts");
}

export async function runNewsImport() {
  await staff();
  const r = await importNews();
  revalidatePath("/", "layout");
  const q = new URLSearchParams({
    type: "news",
    imported: String(r.imported),
    fetched: String(r.fetched),
    matched: String(r.matched),
    sources: r.sources.map((s) => `${s.name}: ${s.count}${s.error ? ` (${s.error})` : ""}`).join(" · "),
  });
  if (r.error) q.set("err", r.error);
  redirect(`/admin/posts?${q.toString()}`);
}

// ─────────── Courses & lessons ───────────
export async function saveCourse(form: FormData) {
  const { supabase } = await staff();
  const id = str(form, "id");
  const title = str(form, "title")!;
  const row = {
    title,
    slug: str(form, "slug") ?? slugify(title),
    description: str(form, "description") ?? "",
    color: str(form, "color") ?? "#0B1B2B",
    sort: num(form, "sort") ?? 0,
    is_published: bool(form, "is_published"),
  };
  if (id) {
    await supabase.from("courses").update(row).eq("id", id);
    revalidatePath("/learn", "layout");
    redirect(`/admin/courses/${id}`);
  }
  const { data } = await supabase.from("courses").insert(row).select("id").single();
  revalidatePath("/learn", "layout");
  redirect(`/admin/courses/${data?.id ?? ""}`);
}

export async function saveLesson(form: FormData) {
  const { supabase } = await staff();
  const id = str(form, "id");
  const courseId = str(form, "course_id")!;
  const title = str(form, "title")!;
  const row = {
    course_id: courseId,
    title,
    slug: str(form, "slug") ?? slugify(title),
    video_url: str(form, "video_url"),
    body: str(form, "body"),
    is_free: bool(form, "is_free"),
    sort: num(form, "sort") ?? 0,
  };
  if (id) await supabase.from("lessons").update(row).eq("id", id);
  else await supabase.from("lessons").insert(row);
  revalidatePath("/learn", "layout");
  redirect(`/admin/courses/${courseId}`);
}

export async function deleteLesson(form: FormData) {
  const { supabase } = await staff();
  await supabase.from("lessons").delete().eq("id", String(form.get("id")));
  revalidatePath("/learn", "layout");
  redirect(`/admin/courses/${String(form.get("course_id"))}`);
}

// ─────────── Expert calls ───────────
export async function addSlots(form: FormData) {
  const { supabase } = await staff();
  const date = str(form, "date");
  const times = String(form.get("times") ?? "")
    .split(/[,\s]+/)
    .filter(Boolean);
  const expert = str(form, "expert_name") ?? "preIPOstakes expert";
  const duration = num(form, "duration_min") ?? 30;
  if (date && times.length) {
    const rows = times.map((t) => ({
      starts_at: new Date(`${date}T${t.padStart(5, "0")}:00+05:30`).toISOString(),
      duration_min: duration,
      expert_name: expert,
    }));
    await supabase.from("call_slots").insert(rows);
  }
  revalidatePath("/admin/calls");
  revalidatePath("/calls");
}

export async function deleteSlot(form: FormData) {
  const { supabase } = await staff();
  await supabase.from("call_slots").delete().eq("id", String(form.get("id"))).eq("is_booked", false);
  revalidatePath("/admin/calls");
}

export async function updateBooking(form: FormData) {
  const { supabase } = await staff();
  await supabase
    .from("bookings")
    .update({ meet_link: str(form, "meet_link"), status: str(form, "status") ?? "confirmed", notes: str(form, "notes") })
    .eq("id", String(form.get("id")));
  revalidatePath("/admin/calls");
}

// ─────────── Members & KYC ───────────
export async function updateMember(form: FormData) {
  await staff(true);
  const db = createServiceClient();
  const plan = str(form, "plan") ?? "free";
  const days = num(form, "days");
  await db
    .from("profiles")
    .update({
      plan,
      role: str(form, "role") ?? "member",
      plan_expires_at: plan === "free" ? null : days ? new Date(Date.now() + days * 86400000).toISOString() : undefined,
    })
    .eq("id", String(form.get("id")));
  revalidatePath("/admin/members");
}

export async function setKycStatus(form: FormData) {
  const { supabase } = await staff();
  await supabase.from("kyc_documents").update({ status: str(form, "status") }).eq("id", String(form.get("id")));
  revalidatePath("/admin/members");
}

export async function kycLink(path: string) {
  const { supabase } = await staff();
  const { data } = await supabase.storage.from("kyc").createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}

// ─────────── Company alerts ───────────
export async function saveAlert(form: FormData) {
  const { supabase } = await staff();
  await supabase.from("company_alerts").insert({
    company_id: str(form, "company_id"),
    kind: str(form, "kind") ?? "business",
    severity: str(form, "severity") ?? "info",
    title: str(form, "title") ?? "Update",
    body: str(form, "body"),
    alert_date: str(form, "alert_date") ?? new Date().toISOString().slice(0, 10),
    source_name: str(form, "source_name"),
    source_url: str(form, "source_url"),
  });
  revalidatePath("/", "layout");
}

export async function deleteAlert(form: FormData) {
  const { supabase } = await staff();
  await supabase.from("company_alerts").delete().eq("id", Number(form.get("id")));
  revalidatePath("/", "layout");
}
