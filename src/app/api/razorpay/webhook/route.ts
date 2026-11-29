import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { applySubscription, hmac, safeEqual } from "@/lib/razorpay";

/**
 * Razorpay webhook. In the Razorpay dashboard add:
 *   URL: https://preipostakes.com/api/razorpay/webhook
 *   Events: subscription.activated, subscription.charged, subscription.cancelled,
 *           subscription.halted, subscription.completed, payment.failed
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !safeEqual(hmac(raw, secret), signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(raw);
  const sub = event.payload?.subscription?.entity;
  const payment = event.payload?.payment?.entity;

  if (sub) await applySubscription(sub);

  if (payment) {
    await createServiceClient()
      .from("payments")
      .upsert(
        {
          user_id: sub?.notes?.user_id ?? payment.notes?.user_id ?? null,
          razorpay_payment_id: payment.id,
          razorpay_subscription_id: sub?.id ?? null,
          amount: payment.amount ? payment.amount / 100 : null,
          status: payment.status,
          event: event.event,
        },
        { onConflict: "razorpay_payment_id" },
      );
  }

  return NextResponse.json({ received: true });
}
