import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/server";

const TABS = [
  ["/admin", "Overview"],
  ["/admin/companies", "Companies"],
  ["/admin/alerts", "Alerts"],
  ["/admin/posts", "News & content"],
  ["/admin/courses", "Courses"],
  ["/admin/calls", "Expert calls"],
  ["/admin/members", "Members & KYC"],
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-[700px] px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">Admin panel</h1>
        <p className="mt-3 text-muted">The admin panel works once Supabase is connected (see SETUP.md).</p>
      </div>
    );
  }
  const { profile } = await getSession();
  if (!profile || profile.role === "member") redirect("/dashboard");
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-10">
      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Admin sections">
        {TABS.map(([href, label]) => (
          <Link key={href} href={href} className="min-h-11 rounded-full border border-line-2 bg-white px-4 py-2.5 text-sm font-semibold hover:border-navy">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
