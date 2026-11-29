import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyEnquiries, getMyWatchlist, getSession, isPaid } from "@/lib/data";
import { inr, shortDate } from "@/lib/format";
import { signOut } from "@/app/actions";
import { CompanyMark, EmptyState, Eyebrow } from "@/components/ui";
import { ProfileForm } from "@/components/profile-form";

export const metadata: Metadata = { title: "My dashboard" };

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-[#EAF0F7] text-[#1E4E8C]" },
  contacted: { label: "Contacted", cls: "bg-[#FFF3D6] text-[#7A5A00]" },
  deal_note: { label: "Deal note sent", cls: "bg-[#F3E8FF] text-[#5B2A86]" },
  completed: { label: "Shares credited", cls: "bg-[#E3F4EC] text-[#0E6A4A]" },
  closed: { label: "Closed", cls: "bg-ivory text-muted" },
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { userId, email, profile } = await getSession();
  if (!userId) redirect("/login?next=/dashboard");
  const sp = await searchParams;
  const [enquiries, watchlist] = await Promise.all([getMyEnquiries(), getMyWatchlist()]);
  const paid = isPaid(profile);
  const staff = profile && profile.role !== "member";
  const firstName = (profile?.full_name ?? "").split(" ")[0] || "there";

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-12">
      {sp.welcome && (
        <p className="mb-6 rounded-2xl bg-[#E3F4EC] p-4 text-[15px] text-[#0E6A4A]">
          Payment received. Your membership is active. Welcome aboard!
        </p>
      )}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Hello, {firstName}</h1>
          <p className="mt-1 text-[15px] text-muted">{email}</p>
        </div>
        <div className="flex gap-2">
          {staff && (
            <Link href="/admin" className="rounded-xl border border-line-2 px-4 py-3 text-sm font-semibold hover:border-navy">
              Admin panel
            </Link>
          )}
          <form action={signOut}>
            <button className="min-h-11 rounded-xl border border-line-2 px-4 text-sm font-semibold hover:border-navy">Log out</button>
          </form>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="flex flex-col justify-between gap-5 rounded-3xl bg-navy p-7 text-white">
          <div>
            <Eyebrow light>Membership</Eyebrow>
            <h2 className="mt-2 font-display text-2xl font-bold">
              {paid ? `${profile!.plan === "elite" ? "Elite" : "Pro"} member` : "Explorer (free)"}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-mist">
              {paid
                ? profile?.plan_expires_at
                  ? `Renews or ends on ${shortDate(profile.plan_expires_at)}.`
                  : "Active."
                : "Upgrade for full company profiles, every news summary, investor stories, alerts and expert calls."}
            </p>
          </div>
          {!paid && (
            <Link href="/plans" className="self-start rounded-xl bg-gold px-5 py-3 text-sm font-bold text-navy hover:brightness-95">
              See plans
            </Link>
          )}
        </section>
        <section className="rounded-3xl border border-line bg-white p-7">
          <h2 className="font-display text-lg font-bold">Your details</h2>
          <ProfileForm fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} />
        </section>
      </div>

      <section className="mt-5 rounded-3xl border border-line bg-white p-7">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">My enquiries</h2>
          <Link href="/companies" className="text-[14.5px] font-semibold text-gold-deep hover:underline">+ New enquiry</Link>
        </div>
        {enquiries.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead className="text-[13px] text-muted">
                <tr>
                  <th className="py-2 font-medium">Company</th>
                  <th className="py-2 font-medium">Type</th>
                  <th className="py-2 font-medium">Quantity</th>
                  <th className="py-2 font-medium">Sent</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((e) => {
                  const s = STATUS[e.status] ?? STATUS.new;
                  return (
                    <tr key={e.id} className="border-t border-line">
                      <td className="py-3.5 font-semibold">
                        {e.companies ? <Link href={`/companies/${e.companies.slug}`}>{e.companies.name}</Link> : "—"}
                      </td>
                      <td className="py-3.5 capitalize">{e.side}</td>
                      <td className="py-3.5">{e.quantity.toLocaleString("en-IN")}</td>
                      <td className="py-3.5 text-muted">{shortDate(e.created_at)}</td>
                      <td className="py-3.5">
                        <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${s.cls}`}>{s.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No enquiries yet" text="Open any company and send a buy or sell enquiry; it will show up here with its status." action={{ href: "/companies", label: "Browse companies" }} />
        )}
      </section>

      <section className="mt-5 rounded-3xl border border-line bg-white p-7">
        <h2 className="mb-4 font-display text-lg font-bold">Watchlist</h2>
        {watchlist.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {watchlist.map((c) => (
              <li key={c.id}>
                <Link href={`/companies/${c.slug}`} className="flex items-center gap-3 rounded-2xl border border-line p-4 hover:border-navy">
                  <CompanyMark company={c} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{c.name}</span>
                    <span className="block text-[14px] text-muted">{inr(c.indicative_price) ?? "Price on request"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-muted">Tap “+ Watchlist” on any company to follow it here.</p>
        )}
      </section>
    </div>
  );
}
