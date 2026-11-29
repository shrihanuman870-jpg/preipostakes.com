import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveCourse } from "@/app/admin/actions";
import { Area, Card, Check, Field, SaveButton } from "@/components/admin-ui";

export default async function EditCourse({ params }: PageProps<"/admin/courses/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const isNew = id === "new";
  const { data: c } = isNew ? { data: null } : await supabase.from("courses").select("*").eq("id", id).maybeSingle();
  if (!isNew && !c) notFound();
  const { data: lessons } = isNew ? { data: [] } : await supabase.from("lessons").select("id, title, is_free, video_url, sort").eq("course_id", id).order("sort");

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/courses" className="text-[14px] text-muted">← All courses</Link>
      <form action={saveCourse}>
        {c && <input type="hidden" name="id" value={c.id} />}
        <Card title={isNew ? "New course" : "Course details"}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title" name="title" defaultValue={c?.title} required />
            <Field label="URL slug" name="slug" defaultValue={c?.slug} />
            <div className="md:col-span-2"><Area label="Description" name="description" rows={2} defaultValue={c?.description} required /></div>
            <Field label="Colour" name="color" type="color" defaultValue={c?.color ?? "#0B1B2B"} />
            <Field label="Order" name="sort" type="number" defaultValue={c?.sort ?? 0} />
          </div>
          <div className="mt-4 flex items-center gap-6">
            <Check label="Published" name="is_published" defaultChecked={c?.is_published ?? true} />
            <span className="ml-auto"><SaveButton /></span>
          </div>
        </Card>
      </form>
      {c && (
        <Card title="Lessons" action={<Link href={`/admin/lessons/new?course=${c.id}`} className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white">+ Add lesson</Link>}>
          <ol className="divide-y divide-line">
            {(lessons ?? []).map((l, i) => (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <span className="w-6 text-muted">{i + 1}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{l.title}</span>
                  <span className="text-[13px] text-muted">{l.is_free ? "Free" : "Members"} {l.video_url && "· video"}</span>
                </span>
                <Link href={`/admin/lessons/${l.id}`} className="font-semibold text-gold-deep">Edit</Link>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}
