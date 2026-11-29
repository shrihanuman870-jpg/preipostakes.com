import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[600px] px-5 py-28 text-center">
      <h1 className="font-display text-4xl font-bold">Page not found</h1>
      <p className="mt-3 text-[16px] text-muted">This page doesn&apos;t exist or has moved.</p>
      <Link href="/" className="mt-8 inline-block rounded-xl bg-navy px-6 py-3.5 font-semibold text-white">
        Back to home
      </Link>
    </div>
  );
}
