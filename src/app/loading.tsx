/** Shown instantly while a page loads from the server. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-10" role="status" aria-label="Loading">
      <div className="animate-pulse">
        <div className="h-40 rounded-3xl bg-navy/90 md:h-52" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 rounded-3xl border border-line bg-white" />
          ))}
        </div>
        <div className="mt-6 h-64 rounded-3xl border border-line bg-white" />
      </div>
    </div>
  );
}
