import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createBooking } from "@/lib/razorpay";

/** Books a call using an Elite member's included monthly call (no payment). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const { slotId, topic, phone } = await request.json().catch(() => ({}));
  if (!slotId || !topic || !phone) return NextResponse.json({ error: "Fill in all fields." }, { status: 400 });

  const { data: left } = await supabase.rpc("included_calls_left", { uid: user.id });
  if (Number(left ?? 0) < 1) return NextResponse.json({ error: "No included calls left this month." }, { status: 402 });

  const ok = await createBooking({ userId: user.id, slotId, topic: String(topic).slice(0, 500), phone: String(phone).slice(0, 20), paymentId: null });
  if (!ok) return NextResponse.json({ error: "That slot was just taken. Please pick another." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
