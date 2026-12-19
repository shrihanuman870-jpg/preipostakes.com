import { createClient } from "@/lib/supabase/server";
import { shortDate } from "@/lib/format";
import { setKycStatus, updateMember } from "@/app/admin/actions";
import { Card } from "@/components/admin-ui";
import { KycViewButton } from "@/components/kyc-view-button";
import { SubmitButton } from "@/components/submit-button";

export default async function AdminMembers({ searchParams }: PageProps<"/admin/members">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const supabase = await createClient();
  let query = supabase.from("profiles").select("id, full_name, email, phone, plan, plan_expires_at, role, created_at").order("created_at", { ascending: false }).limit(200);
  if (q) query = query.or(`email.ilike.%${q.replace(/[%,]/g, "")}%,full_name.ilike.%${q.replace(/[%,]/g, "")}%`);
  const [{ data: members }, { data: kyc }] = await Promise.all([
    query,
    supabase.from("kyc_documents").select("id, doc_type, status, storage_path, created_at, profiles(full_name, email)").eq("status", "pending").order("created_at"),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <Card title={`KYC waiting for review (${kyc?.length ?? 0})`}>
        <ul className="divide-y divide-line">
          {(kyc ?? []).map((k) => {
            const m = k.profiles as unknown as { full_name: string | null; email: string } | null;
            return (
              <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex-1"><strong>{m?.full_name ?? m?.email}</strong> · {k.doc_type.toUpperCase()} · {shortDate(k.created_at)}</span>
                <KycViewButton path={k.storage_path} />
                {(["verified", "rejected"] as const).map((s) => (
                  <form key={s} action={setKycStatus}>
                    <input type="hidden" name="id" value={k.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${s === "verified" ? "bg-good text-white" : "border border-line-2"}`}>{s === "verified" ? "Verify" : "Reject"}</button>
                  </form>
                ))}
              </li>
            );
          })}
          {!kyc?.length && <li className="py-4 text-muted">Nothing to review.</li>}
        </ul>
      </Card>

      <Card title="Members">
        <form className="mb-4">
          <label className="sr-only" htmlFor="q">Search members</label>
          <input id="q" name="q" defaultValue={q} placeholder="Search by name or email" className="min-h-11 w-full max-w-sm rounded-xl border border-line-2 px-4" />
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[14.5px]">
            <thead className="text-[13px] text-muted"><tr><th className="py-2 font-medium">Member</th><th className="font-medium">Joined</th><th className="font-medium">Plan until</th><th className="font-medium">Plan · role (admins only)</th></tr></thead>
            <tbody>
              {(members ?? []).map((m) => (
                <tr key={m.id} className="border-t border-line">
                  <td className="py-3"><strong>{m.full_name ?? "—"}</strong><div className="text-[13px] text-muted">{m.email} {m.phone && `· ${m.phone}`}</div></td>
                  <td className="text-muted">{shortDate(m.created_at)}</td>
                  <td className="text-muted">{m.plan === "free" ? "—" : shortDate(m.plan_expires_at) || "No end"}</td>
                  <td className="py-3">
                    <form action={updateMember} className="flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={m.id} />
                      <select name="plan" defaultValue={m.plan} aria-label="Plan" className="min-h-10 rounded-lg border border-line-2 px-2">
                        <option value="free">Free</option><option value="pro">Pro</option><option value="elite">Elite</option>
                      </select>
                      <input name="days" type="number" placeholder="Days" aria-label="Days of access" className="min-h-10 w-20 rounded-lg border border-line-2 px-2" />
                      <select name="role" defaultValue={m.role} aria-label="Role" className="min-h-10 rounded-lg border border-line-2 px-2">
                        <option value="member">Member</option><option value="sales">Sales</option><option value="editor">Editor</option><option value="admin">Admin</option>
                      </select>
                      <SubmitButton pendingText="…" className="min-h-10 rounded-lg bg-navy px-3 text-sm font-semibold text-white">Save</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
