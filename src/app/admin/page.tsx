import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { shortDate } from "@/lib/format";
import { updateEnquiryStatus } from "@/app/actions";
import { Eyebrow } from "@/components/ui";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

type Row = {
  id: string;
  side: string;
  quantity: number;
  preferred_price: number | null;
  phone: string;
  call_time: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  companies: { name: string } | null;
  profiles: { full_name: string | null; email: string | null; plan: string } | null;
};

const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["deal_note", "Deal note sent"],
  ["completed", "Shares credited"],
  ["closed", "Closed"],
];

export default async function AdminPage() {
  const { profile } = await getSession();
  if (!profile || profile.role === "member") redirect("/dashboard");

  const supabase = await createClient();
  const [{ data: rows }, { count: members }, { count: paidMembers }] = await Promise.all([
    supabase
      .from("enquiries")
      .select("id, side, quantity, preferred_price, phone, call_time, status, notes, created_at, companies(name), profiles!enquiries_user_id_fkey(full_name, email, plan)")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).neq("plan", "free"),
  ]);
  const enquiries = (rows ?? []) as unknown as Row[];
  const open = enquiries.filter((e) => !["completed", "closed"].includes(e.status)).length;

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-12">
      <Eyebrow>Admin</Eyebrow>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Team dashboard</h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Members", members ?? 0],
          ["Paying members", paidMembers ?? 0],
          ["Open enquiries", open],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-white p-5">
            <div className="text-[13px] text-muted">{k}</div>
            <div className="mt-1 font-display text-3xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-3xl border border-line bg-white p-6">
        <h2 className="mb-4 font-display text-lg font-bold">Enquiries</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-[14.5px]">
            <thead className="text-[13px] text-muted">
              <tr>
                <th className="py-2 font-medium">Received</th>
                <th className="py-2 font-medium">Member</th>
                <th className="py-2 font-medium">Company</th>
                <th className="py-2 font-medium">Request</th>
                <th className="py-2 font-medium">Call</th>
                <th className="py-2 font-medium">Status &amp; notes</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((e) => (
                <tr key={e.id} className="border-t border-line align-top">
                  <td className="py-3 text-muted">{shortDate(e.created_at)}</td>
                  <td className="py-3">
                    <div className="font-semibold">{e.profiles?.full_name ?? "—"}</div>
                    <div className="text-[13px] text-muted">{e.profiles?.email} · {e.profiles?.plan}</div>
                  </td>
                  <td className="py-3 font-semibold">{e.companies?.name}</td>
                  <td className="py-3 capitalize">
                    {e.side} {e.quantity.toLocaleString("en-IN")}
                    {e.preferred_price ? <div className="text-[13px] text-muted">@ ₹{e.preferred_price}</div> : null}
                  </td>
                  <td className="py-3">
                    <a href={`tel:${e.phone}`} className="font-semibold text-gold-deep">{e.phone}</a>
                    <div className="text-[13px] text-muted">{e.call_time ?? "Any time"}</div>
                  </td>
                  <td className="py-3">
                    <form action={updateEnquiryStatus} className="flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={e.id} />
                      <label className="sr-only" htmlFor={`s-${e.id}`}>Status</label>
                      <select id={`s-${e.id}`} name="status" defaultValue={e.status} className="min-h-10 rounded-lg border border-line-2 px-2">
                        {STATUSES.map(([v, l]) => (
                          <option key={v} value={v}>{l}</option>
                        ))}
                      </select>
                      <label className="sr-only" htmlFor={`n-${e.id}`}>Notes</label>
                      <input id={`n-${e.id}`} name="notes" defaultValue={e.notes ?? ""} placeholder="Call notes" className="min-h-10 w-48 rounded-lg border border-line-2 px-3" />
                      <button className="min-h-10 rounded-lg bg-navy px-3 text-sm font-semibold text-white">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {enquiries.length === 0 && <p className="py-8 text-center text-muted">No enquiries yet.</p>}
        </div>
      </section>

      <p className="mt-6 text-[14px] leading-relaxed text-muted">
        Companies, prices, news, insights and stories are edited in Supabase → Table Editor for now (see SETUP.md).
        A full content editor here is planned for phase 2.
      </p>
    </div>
  );
}
