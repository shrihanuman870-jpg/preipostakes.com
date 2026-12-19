"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Result = { ok: boolean; message: string };

async function requireUser() {
  if (!isSupabaseConfigured) return { supabase: null, user: null };
  const supabase = await createClient();
  // getClaims verifies the login token locally (no extra network trip when the project uses signing keys).
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const user = claims?.sub ? { id: claims.sub, email: (claims.email as string | undefined) ?? null } : null;
  return { supabase, user };
}

export async function toggleUpvote(companyId: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "login" };
  const { data: existing } = await supabase
    .from("upvotes")
    .select("company_id")
    .eq("company_id", companyId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing) {
    await supabase.from("upvotes").delete().eq("company_id", companyId).eq("user_id", user.id);
  } else {
    await supabase.from("upvotes").insert({ company_id: companyId, user_id: user.id });
  }
  // No revalidatePath: the button updates instantly on screen; other pages are rendered fresh on the next visit.
  return { ok: true, message: existing ? "removed" : "added" };
}

export async function toggleWatch(companyId: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "login" };
  const { data: existing } = await supabase
    .from("watchlist")
    .select("company_id")
    .eq("company_id", companyId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing) {
    await supabase.from("watchlist").delete().eq("company_id", companyId).eq("user_id", user.id);
  } else {
    const { error } = await supabase.from("watchlist").insert({ company_id: companyId, user_id: user.id });
    if (error) return { ok: false, message: "The free plan allows 3 watchlist companies. Upgrade for more." };
  }
  return { ok: true, message: existing ? "removed" : "added" };
}

export async function submitEnquiry(_prev: Result | null, form: FormData): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase) return { ok: false, message: "Enquiries open once the site is connected to the database." };
  if (!user) return { ok: false, message: "Please log in to send an enquiry." };

  const side = form.get("side") === "sell" ? "sell" : "buy";
  const quantity = Number(form.get("quantity"));
  const phone = String(form.get("phone") ?? "").trim();
  const companyId = String(form.get("company_id") ?? "");
  const preferred = form.get("preferred_price") ? Number(form.get("preferred_price")) : null;
  const callTime = String(form.get("call_time") ?? "");

  if (!companyId) return { ok: false, message: "Company missing." };
  if (!Number.isInteger(quantity) || quantity <= 0) return { ok: false, message: "Enter the number of shares." };
  if (!/^[+\d\s-]{10,15}$/.test(phone)) return { ok: false, message: "Enter a valid mobile number." };
  if (form.get("consent") !== "on") return { ok: false, message: "Please accept the risk disclosure." };

  const { error } = await supabase.from("enquiries").insert({
    user_id: user.id,
    company_id: companyId,
    side,
    quantity,
    preferred_price: preferred,
    phone,
    call_time: callTime || null,
  });
  if (error) return { ok: false, message: "Could not send your enquiry. Please try again." };
  revalidatePath("/dashboard");
  return { ok: true, message: "Enquiry sent. Our team will call you soon." };
}

export async function updateProfile(_prev: Result | null, form: FormData): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "Please log in." };
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: String(form.get("full_name") ?? "").trim() || null, phone: String(form.get("phone") ?? "").trim() || null })
    .eq("id", user.id);
  if (error) return { ok: false, message: "Could not save." };
  revalidatePath("/dashboard");
  return { ok: true, message: "Saved." };
}

export async function updateEnquiryStatus(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return;
  await supabase
    .from("enquiries")
    .update({ status: String(form.get("status")), notes: String(form.get("notes") ?? "") || null })
    .eq("id", String(form.get("id")));
  revalidatePath("/admin");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function toggleLessonComplete(lessonId: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "login" };
  const { data: existing } = await supabase.from("lesson_progress").select("lesson_id").eq("lesson_id", lessonId).maybeSingle();
  if (existing) await supabase.from("lesson_progress").delete().eq("lesson_id", lessonId).eq("user_id", user.id);
  else await supabase.from("lesson_progress").insert({ lesson_id: lessonId, user_id: user.id });
  revalidatePath("/learn", "layout");
  return { ok: true, message: existing ? "removed" : "added" };
}

const BLOCKED = [/guarantee/i, /assured return/i, /\b\d{2,}x\b/i, /double your money/i, /whatsapp me/i, /\b\d{10}\b/];

export async function postComment(_prev: Result | null, form: FormData): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "Please log in to comment." };
  const body = String(form.get("body") ?? "").trim();
  const companyId = String(form.get("company_id") ?? "");
  if (body.length < 3) return { ok: false, message: "Write a little more." };
  if (body.length > 2000) return { ok: false, message: "Please keep it under 2,000 characters." };
  if (BLOCKED.some((r) => r.test(body))) {
    return { ok: false, message: "Comments can't include return promises, tips or phone numbers." };
  }
  const { error } = await supabase.from("comments").insert({ company_id: companyId, user_id: user.id, body });
  if (error) return { ok: false, message: "Could not post. Please try again." };
  revalidatePath("/companies", "layout");
  return { ok: true, message: "Posted." };
}

export async function hideComment(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return;
  await supabase.from("comments").update({ is_hidden: true }).eq("id", String(form.get("id")));
  revalidatePath("/companies", "layout");
}

export async function recordKyc(docType: string, path: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "Please log in." };
  if (!path.startsWith(`${user.id}/`)) return { ok: false, message: "Invalid file." };
  const { error } = await supabase.from("kyc_documents").insert({ user_id: user.id, doc_type: docType, storage_path: path });
  if (error) return { ok: false, message: "Could not save the document." };
  revalidatePath("/dashboard");
  return { ok: true, message: "Uploaded. Our team will verify it." };
}

// ─────────── Team access code ───────────
// Set TEAM_ACCESS_CODE in Vercel (one code, or several separated by commas). Anyone logged in who enters it gets
// the TEAM_ACCESS_PLAN plan ("pro" by default) for TEAM_ACCESS_DAYS days (365 by default). No code set = feature off.
export async function redeemAccessCode(raw: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { ok: false, message: "login" };
  const codes = (process.env.TEAM_ACCESS_CODE ?? "").split(",").map((c) => c.trim()).filter(Boolean);
  const entered = String(raw ?? "").trim();
  if (!codes.length) return { ok: false, message: "Access codes are not switched on." };
  const { timingSafeEqual } = await import("node:crypto");
  const match = codes.some((c) => {
    const a = Buffer.from(c.toLowerCase());
    const b = Buffer.from(entered.toLowerCase());
    return a.length === b.length && timingSafeEqual(a, b);
  });
  if (!match) {
    await new Promise((r) => setTimeout(r, 1500)); // slow down guessing
    return { ok: false, message: "That code is not valid." };
  }
  const plan = process.env.TEAM_ACCESS_PLAN === "elite" ? "elite" : "pro";
  const days = Number(process.env.TEAM_ACCESS_DAYS ?? 365);
  const expires = new Date(Date.now() + days * 86_400_000).toISOString();
  const { createServiceClient } = await import("@/lib/supabase/server");
  const db = createServiceClient();
  const { data: me } = await db.from("profiles").select("plan, plan_expires_at").eq("id", user.id).single();
  const stillPaid = me && me.plan !== "free" && (!me.plan_expires_at || new Date(me.plan_expires_at) > new Date(expires));
  if (stillPaid) return { ok: true, message: "You already have full access." };
  const { error } = await db.from("profiles").update({ plan, plan_expires_at: expires }).eq("id", user.id);
  if (error) return { ok: false, message: "Could not apply the code. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true, message: `${plan === "elite" ? "Elite" : "Pro"} access is on until ${new Date(expires).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.` };
}
