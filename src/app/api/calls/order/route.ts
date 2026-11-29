import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CALL_PRICE_INR, isRazorpayConfigured, razorpay } from "@/lib/razorpay";

/** Creates a Razorpay order for a paid expert call. */
export async function POST(request: Request) {
  if (!isRazorpayConfigured) return NextResponse.json({ error: "Payments are not switched on yet." }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const { slotId, topic, phone } = await request.json().catch(() => ({}));
  if (!slotId || !topic || !phone) return NextResponse.json({ error: "Fill in all fields." }, { status: 400 });

  const { data: slot } = await supabase.from("call_slots").select("id, is_booked").eq("id", slotId).maybeSingle();
  if (!slot || slot.is_booked) return NextResponse.json({ error: "That slot is no longer available." }, { status: 409 });

  const order = await razorpay().orders.create({
    amount: CALL_PRICE_INR * 100,
    currency: "INR",
    receipt: `call_${Date.now()}`,
    notes: { user_id: user.id, slot_id: slotId, topic: String(topic).slice(0, 250), phone: String(phone).slice(0, 20) },
  });
  return NextResponse.json({ orderId: order.id, amount: order.amount, keyId: process.env.RAZORPAY_KEY_ID });
}
