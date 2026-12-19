import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { deleteLesson, saveLesson } from "@/app/admin/actions";
import { Area, Card, Check, Field, SaveButton } from "@/components/admin-ui";
import { SubmitButton } from "@/components/submit-button";

export default async function EditLesson({ params, searchParams }: PageProps<"/admin/lessons/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const isNew = id === "new";
  const { data: l } = isNew ? { data: null } : await supabase.from("lessons").select("*").eq("id", id).maybeSingle();
  if (!isNew && !l) notFound();
  const courseId = l?.course_id ?? (typeof sp.course === "string" ? sp.course : "");

  return (
    <div className="flex flex-col gap-5">
      <Link href={`/admin/courses/${courseId}`} className="text-[14px] text-muted">← Back to course</Link>
      <form action={saveLesson}>
        {l && <input type="hidden" name="id" value={l.id} />}
        <input type="hidden" name="course_id" value={courseId} />
        <Card title={isNew ? "New lesson" : "Edit lesson"}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title" name="title" defaultValue={l?.title} required />
            <Field label="URL slug" name="slug" defaultValue={l?.slug} />
            <div className="md:col-span-2">
              <Field label="Video link" name="video_url" defaultValue={l?.video_url} hint="Paste a YouTube link (public or unlisted). It plays inside the lesson." />
            </div>
            <div className="md:col-span-2"><Area label="Lesson notes" name="body" rows={12} defaultValue={l?.body} hint="Blank line between paragraphs" /></div>
            <Field label="Order" name="sort" type="number" defaultValue={l?.sort ?? 0} />
          </div>
          <div className="mt-4 flex items-center gap-6">
            <Check label="Free lesson (everyone can watch)" name="is_free" defaultChecked={l?.is_free} />
            <span className="ml-auto"><SaveButton /></span>
          </div>
        </Card>
      </form>
      {l && (
        <form action={deleteLesson}>
          <input type="hidden" name="id" value={l.id} />
          <input type="hidden" name="course_id" value={courseId} />
          <SubmitButton pendingText="…" className="text-[14px] font-semibold text-[#9B1C1C] underline">Delete lesson</SubmitButton>
        </form>
      )}
    </div>
  );
}
