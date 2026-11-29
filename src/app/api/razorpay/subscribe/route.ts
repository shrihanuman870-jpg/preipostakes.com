import { NextResponse } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isRazorpayConfigured, planId, razorpay } from "@/lib/razorpay";

export async function POST(request: Request) {
  if (!isSupabaseConfigured || !isRazorpayConfigured) {
    return NextResponse.json({ error: "Payments are not switched on yet." }, { status: 503 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const plan = body.plan === "elite" ? "elite" : body.plan === "pro" ? "pro" : null;
  const cycle = body.cycle === "monthly" ? "monthly" : "yearly";
  if (!plan) return NextResponse.json({ error: "Unknown plan." }, { status: 400 });

  const id = planId(plan, cycle);
  if (!id) return NextResponse.json({ error: "This plan is not set up in Razorpay yet." }, { status: 503 });

  const sub = await razorpay().subscriptions.create({
    plan_id: id,
    total_count: cycle === "monthly" ? 120 : 10,
    customer_notify: 1,
    notes: { user_id: user.id, plan, cycle },
  });

  return NextResponse.json({ subscriptionId: sub.id, keyId: process.env.RAZORPAY_KEY_ID });
}
