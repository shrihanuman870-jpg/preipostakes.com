import { createClient } from "@/lib/supabase/server";
import { addSlots, deleteSlot, updateBooking } from "@/app/admin/actions";
import { Card, Field, SaveButton } from "@/components/admin-ui";
import { SubmitButton } from "@/components/submit-button";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function AdminCalls() {
  const supabase = await createClient();
  const [{ data: slots }, { data: bookings }] = await Promise.all([
    supabase.from("call_slots").select("id, starts_at, duration_min, expert_name, is_booked").gt("starts_at", new Date().toISOString()).order("starts_at"),
    supabase
      .from("bookings")
      .select("id, topic, phone, status, meet_link, notes, razorpay_payment_id, call_slots(starts_at), profiles!bookings_user_id_fkey(full_name, email, plan)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <Card title="Open new call slots">
        <form action={addSlots} className="grid items-end gap-4 md:grid-cols-[1fr_2fr_1fr_1fr_auto]">
          <Field label="Date" name="date" type="date" required />
          <Field label="Start times (IST)" name="times" placeholder="11:00, 11:30, 16:00" required hint="Comma separated, 24-hour" />
          <Field label="Minutes" name="duration_min" type="number" defaultValue={30} />
          <Field label="Expert" name="expert_name" placeholder="Adv. Sachin Kokane" />
          <SaveButton label="Add slots" />
        </form>
      </Card>

      <Card title="Bookings">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[14.5px]">
            <thead className="text-[13px] text-muted">
              <tr><th className="py-2 font-medium">When</th><th className="font-medium">Member</th><th className="font-medium">Topic</th><th className="font-medium">Paid</th><th className="font-medium">Meet link · status · notes</th></tr>
            </thead>
            <tbody>
              {(bookings ?? []).map((b) => {
                const slot = b.call_slots as unknown as { starts_at: string } | null;
                const member = b.profiles as unknown as { full_name: string | null; email: string; plan: string } | null;
                return (
                  <tr key={b.id} className="border-t border-line align-top">
                    <td className="py-3 font-semibold">{slot ? when(slot.starts_at) : "—"}</td>
                    <td className="py-3">{member?.full_name ?? "—"}<div className="text-[13px] text-muted">{member?.email} · <a href={`tel:${b.phone}`}>{b.phone}</a></div></td>
                    <td className="max-w-[220px] py-3">{b.topic}</td>
                    <td className="py-3">{b.razorpay_payment_id ? "₹ paid" : "Included"}</td>
                    <td className="py-3">
                      <form action={updateBooking} className="flex flex-wrap gap-2">
                        <input type="hidden" name="id" value={b.id} />
                        <input name="meet_link" defaultValue={b.meet_link ?? ""} placeholder="https://meet.google.com/…" aria-label="Meet link" className="min-h-10 w-56 rounded-lg border border-line-2 px-3" />
                        <select name="status" defaultValue={b.status} aria-label="Status" className="min-h-10 rounded-lg border border-line-2 px-2">
                          <option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
                        </select>
                        <input name="notes" defaultValue={b.notes ?? ""} placeholder="Notes" aria-label="Notes" className="min-h-10 w-40 rounded-lg border border-line-2 px-3" />
                        <SubmitButton pendingText="…" className="min-h-10 rounded-lg bg-navy px-3 text-sm font-semibold text-white">Save</SubmitButton>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!bookings?.length && <p className="py-6 text-muted">No bookings yet.</p>}
        </div>
      </Card>

      <Card title={`Upcoming slots (${slots?.length ?? 0})`}>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(slots ?? []).map((s) => (
            <li key={s.id} className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <span>
                <span className="block font-semibold">{when(s.starts_at)}</span>
                <span className="text-[13px] text-muted">{s.duration_min} min · {s.expert_name}</span>
              </span>
              {s.is_booked ? (
                <span className="text-[13px] font-semibold text-good">Booked</span>
              ) : (
                <form action={deleteSlot}><input type="hidden" name="id" value={s.id} /><SubmitButton pendingText="…" className="text-[13px] text-[#9B1C1C] underline">Remove</SubmitButton></form>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
