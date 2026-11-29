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
