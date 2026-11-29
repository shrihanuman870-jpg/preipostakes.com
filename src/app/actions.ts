"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Result = { ok: boolean; message: string };

async function requireUser() {
  if (!isSupabaseConfigured) return { supabase: null, user: null };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
  revalidatePath("/", "layout");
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
  revalidatePath("/", "layout");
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
