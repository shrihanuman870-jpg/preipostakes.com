import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { applySubscription, hmac, razorpay, safeEqual } from "@/lib/razorpay";

/** Called by the checkout right after payment, so the plan unlocks instantly (the webhook confirms it too). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const { razorpay_payment_id, razorpay_subscription_id, razorpay_signature } = await request.json().catch(() => ({}));
  if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
    return NextResponse.json({ error: "Missing payment details." }, { status: 400 });
  }

  const expected = hmac(`${razorpay_payment_id}|${razorpay_subscription_id}`, process.env.RAZORPAY_KEY_SECRET!);
  if (!safeEqual(expected, razorpay_signature)) {
    return NextResponse.json({ error: "Signature check failed." }, { status: 400 });
  }

  const sub = (await razorpay().subscriptions.fetch(razorpay_subscription_id)) as unknown as {
    id: string;
    status: string;
    current_end?: number | null;
    notes?: Record<string, string>;
  };
  if (sub.notes?.user_id !== user.id) return NextResponse.json({ error: "Subscription mismatch." }, { status: 403 });

  await applySubscription({ ...sub, status: sub.status === "created" ? "authenticated" : sub.status });
  await createServiceClient().from("payments").upsert(
    {
      user_id: user.id,
      razorpay_payment_id,
      razorpay_subscription_id,
      status: "captured",
      event: "checkout.verify",
    },
    { onConflict: "razorpay_payment_id" },
  );

  return NextResponse.json({ ok: true });
}
