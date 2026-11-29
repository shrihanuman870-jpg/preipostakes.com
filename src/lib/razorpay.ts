import "server-only";
import crypto from "node:crypto";
import Razorpay from "razorpay";
import { createServiceClient } from "./supabase/server";

export const isRazorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export function razorpay() {
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
}

/** Razorpay Plan IDs, created once in the Razorpay dashboard (Subscriptions → Plans). */
export function planId(plan: "pro" | "elite", cycle: "monthly" | "yearly") {
  const key = `RAZORPAY_PLAN_${plan.toUpperCase()}_${cycle.toUpperCase()}`;
  return process.env[key] ?? null;
}

export function hmac(payload: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

type SubscriptionLike = {
  id: string;
  status: string;
  current_end?: number | null;
  notes?: Record<string, string> | null;
};

/** Writes the member's plan from a Razorpay subscription. Uses the service role (bypasses RLS). */
export async function applySubscription(sub: SubscriptionLike) {
  const userId = sub.notes?.user_id;
  const plan = sub.notes?.plan;
  if (!userId || (plan !== "pro" && plan !== "elite")) return;
  const db = createServiceClient();
  const end = sub.current_end ? new Date(sub.current_end * 1000).toISOString() : null;

  if (sub.status === "active" || sub.status === "authenticated" || sub.status === "cancelled") {
    // Cancelled members keep access until the end of the period they paid for.
    await db
      .from("profiles")
      .update({ plan, plan_expires_at: end, razorpay_subscription_id: sub.id })
      .eq("id", userId);
  } else if (sub.status === "halted" || sub.status === "expired" || sub.status === "completed") {
    await db.from("profiles").update({ plan: "free", plan_expires_at: null }).eq("id", userId);
  }
}
