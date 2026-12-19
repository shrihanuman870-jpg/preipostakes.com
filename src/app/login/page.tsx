import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Log in or join free",
  description: "Log in or create your free preIPOstakes account.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  const { userId } = await getSession();
  if (userId) redirect(next);

  return (
    <div className="flex flex-col md:min-h-[calc(100vh-120px)] md:flex-row md:flex-wrap">
      <section className="order-2 flex flex-[1_1_440px] flex-col justify-center gap-8 bg-navy px-6 py-10 text-white md:order-1 md:gap-10 md:px-14 md:py-14">
        <h2 className="font-display text-3xl font-bold sm:text-4xl leading-tight tracking-tight md:text-[44px]">
          Your window into India&apos;s <span className="text-gold">pre-IPO market.</span>
        </h2>
        <ul className="flex flex-col gap-4 text-[15.5px] text-[#DCE3EA]">
          {["Research on 21+ unlisted companies", "Daily pre-IPO news and investor stories", "A real person calls back on every enquiry"].map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-2 text-[13px] font-bold text-gold">{i + 1}</span>
              {t}
            </li>
          ))}
        </ul>
      </section>
      <section className="order-1 flex flex-[1_1_440px] items-center justify-center px-5 py-10 md:order-2 md:px-6 md:py-14">
        <div className="w-full max-w-[420px]">
          <h1 className="font-display text-3xl font-bold tracking-tight">Welcome</h1>
          <p className="mt-2 text-[15.5px] text-muted">Log in or create your free account in one tap.</p>
          {sp.error && <p className="mt-4 rounded-xl bg-[#FDECEC] p-3 text-[14px] text-[#9B1C1C]">That sign-in link didn&apos;t work. Please try again.</p>}
          {isSupabaseConfigured ? (
            <LoginForm next={next} />
          ) : (
            <p className="mt-8 rounded-xl border border-dashed border-line-2 p-5 text-[15px] text-muted">
              Login switches on once Supabase is connected (see SETUP.md).
            </p>
          )}
          <p className="mt-8 border-t border-line pt-5 text-[12.5px] leading-relaxed text-muted">
            By continuing you agree to our <Link href="/legal/terms" className="text-gold-deep underline">Customer Agreement</Link>,{" "}
            <Link href="/legal/privacy" className="text-gold-deep underline">Privacy Policy</Link> and{" "}
            <Link href="/legal/risk" className="text-gold-deep underline">Risk Disclosure</Link>. You must be 18 or older.
          </p>
        </div>
      </section>
    </div>
  );
}
