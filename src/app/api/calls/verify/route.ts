import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { createBooking, hmac, razorpay, safeEqual } from "@/lib/razorpay";

/** Confirms a paid call after Razorpay checkout and creates the booking. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json().catch(() => ({}));
  const expected = hmac(`${razorpay_order_id}|${razorpay_payment_id}`, process.env.RAZORPAY_KEY_SECRET!);
  if (!razorpay_signature || !safeEqual(expected, razorpay_signature)) {
    return NextResponse.json({ error: "Payment check failed." }, { status: 400 });
  }

  const order = (await razorpay().orders.fetch(razorpay_order_id)) as unknown as { amount: number; notes: Record<string, string> };
  if (order.notes.user_id !== user.id) return NextResponse.json({ error: "Order mismatch." }, { status: 403 });

  await createServiceClient().from("payments").upsert(
    { user_id: user.id, razorpay_payment_id, amount: order.amount / 100, status: "captured", event: "expert_call" },
    { onConflict: "razorpay_payment_id" },
  );

  const ok = await createBooking({ userId: user.id, slotId: order.notes.slot_id, topic: order.notes.topic, phone: order.notes.phone, paymentId: razorpay_payment_id });
  if (!ok) {
    return NextResponse.json({ error: "Payment received but the slot was taken. Our team will contact you to reschedule or refund." }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
