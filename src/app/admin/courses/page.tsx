import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/admin-ui";

export default async function AdminCourses() {
  const supabase = await createClient();
  const { data } = await supabase.from("courses").select("id, title, is_published, lessons(count)").order("sort");
  return (
    <Card title="Learn Academy courses" action={<Link href="/admin/courses/new" className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white">+ New course</Link>}>
      <ul className="divide-y divide-line">
        {(data ?? []).map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-3">
            <span className="flex-1">
              <span className="block font-semibold">{c.title}</span>
              <span className="text-[13px] text-muted">{(c.lessons as unknown as { count: number }[])[0]?.count ?? 0} lessons {!c.is_published && "· hidden"}</span>
            </span>
            <Link href={`/admin/courses/${c.id}`} className="font-semibold text-gold-deep">Edit</Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
