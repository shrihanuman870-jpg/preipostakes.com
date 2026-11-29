import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { shortDate } from "@/lib/format";
import { runNewsImport } from "@/app/admin/actions";
import { Card } from "@/components/admin-ui";

const TYPES = [["news", "Daily news"], ["insight", "Insights"], ["story", "Investor stories"], ["case_study", "Case studies"]];

export default async function AdminPosts({ searchParams }: PageProps<"/admin/posts">) {
  const sp = await searchParams;
  const type = typeof sp.type === "string" ? sp.type : "news";
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, title, slug, is_premium, is_published, auto_imported, published_at, source_name")
    .eq("type", type)
    .order("published_at", { ascending: false })
    .limit(100);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {TYPES.map(([t, l]) => (
          <Link key={t} href={`/admin/posts?type=${t}`} className={`min-h-11 rounded-full px-4 py-2.5 text-sm font-semibold ${t === type ? "bg-navy text-white" : "border border-line-2 bg-white"}`}>{l}</Link>
        ))}
        <Link href={`/admin/posts/new?type=${type}`} className="ml-auto rounded-xl bg-gold px-4 py-2.5 text-sm font-bold text-navy">+ New</Link>
      </div>
      {type === "news" && (
        <Card>
          <form action={runNewsImport} className="flex flex-wrap items-center gap-4">
            <p className="flex-1 text-[14.5px] text-body">
              News is imported automatically every morning at 7:00 IST from the news API, filtered to unlisted & pre-IPO topics.
              {sp.imported && <strong className="ml-1 text-good">Import finished.</strong>}
            </p>
            <button className="min-h-11 rounded-xl border border-line-2 px-4 text-sm font-semibold hover:border-navy">Import now</button>
          </form>
        </Card>
      )}
      <Card title={`${TYPES.find((t) => t[0] === type)?.[1]} (${data?.length ?? 0})`}>
        <ul className="divide-y divide-line">
          {(data ?? []).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{p.title}</span>
                <span className="text-[13px] text-muted">
                  {shortDate(p.published_at)} {p.source_name && `· ${p.source_name}`} {p.auto_imported && "· auto"} {p.is_premium && "· members"} {!p.is_published && "· hidden"}
                </span>
              </span>
              <Link href={`/admin/posts/${p.id}`} className="font-semibold text-gold-deep">Edit</Link>
            </li>
          ))}
          {!data?.length && <li className="py-6 text-muted">Nothing here yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
