import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Log in or join free" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/dashboard";
  const { userId } = await getSession();
  if (userId) redirect(next);

  return (
    <div className="flex min-h-[calc(100vh-120px)] flex-wrap">
      <section className="flex flex-[1_1_440px] flex-col justify-center gap-10 bg-navy px-8 py-14 text-white md:px-14">
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight md:text-[44px]">
          Your window into India&apos;s <span className="text-gold">pre-IPO market.</span>
        </h1>
        <ul className="flex flex-col gap-4 text-[15.5px] text-[#DCE3EA]">
          {["Research on 21+ unlisted companies", "Daily pre-IPO news and investor stories", "A real person calls back on every enquiry"].map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-2 text-[13px] font-bold text-gold">{i + 1}</span>
              {t}
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-[1_1_440px] items-center justify-center px-6 py-14">
        <div className="w-full max-w-[420px]">
          <h2 className="font-display text-3xl font-bold tracking-tight">Welcome</h2>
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
