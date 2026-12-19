import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { deletePost, savePost } from "@/app/admin/actions";
import { Area, Card, Check, Field, SaveButton, Select } from "@/components/admin-ui";
import { SubmitButton } from "@/components/submit-button";

export default async function EditPost({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const isNew = id === "new";
  const { data: p } = isNew ? { data: null } : await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (!isNew && !p) notFound();
  const { data: companies } = await supabase.from("companies").select("id, name").order("name");
  const type = p?.type ?? (typeof sp.type === "string" ? sp.type : "news");

  return (
    <div className="flex flex-col gap-5">
      <Link href={`/admin/posts?type=${type}`} className="text-[14px] text-muted">← Back</Link>
      {sp.error === "consent" && (
        <p className="rounded-2xl bg-[#FDECEC] p-4 text-[15px] text-[#9B1C1C]">
          Investor stories can only be published once the investor&apos;s written consent and proof of trade are on file. Tick the box below after checking.
        </p>
      )}
      <form action={savePost} className="flex flex-col gap-5">
        {p && <input type="hidden" name="id" value={p.id} />}
        <Card title={isNew ? "New post" : "Edit post"}>
          <div className="grid gap-4 md:grid-cols-2">
            <Select label="Type" name="type" defaultValue={type} options={[["news", "Daily news"], ["insight", "Insight / research note"], ["story", "Investor success story"], ["case_study", "Company case study"]]} />
            <Select label="Related company" name="company_id" defaultValue={p?.company_id ?? ""} options={[["", "— None —"], ...(companies ?? []).map((c) => [c.id, c.name] as [string, string])]} />
            <div className="md:col-span-2"><Field label="Title" name="title" defaultValue={p?.title} required /></div>
            <div className="md:col-span-2"><Area label="Summary (shown in lists)" name="summary" rows={3} defaultValue={p?.summary} required /></div>
            <div className="md:col-span-2"><Area label="Full text" name="body" rows={14} defaultValue={p?.body} hint="Leave a blank line between paragraphs. Write in your own words; link the original source below." /></div>
            <Field label="Source link" name="source_url" defaultValue={p?.source_url} />
            <Field label="Source name" name="source_name" defaultValue={p?.source_name} placeholder="Business Standard" />
            <Field label="Cover image URL" name="cover_url" defaultValue={p?.cover_url} hint="Only use images you own or have permission to use" />
            <Field label="URL slug" name="slug" defaultValue={p?.slug} hint="Leave blank to create from the title" />
          </div>
        </Card>
        <Card>
          <div className="flex flex-wrap items-center gap-6">
            <Check label="Published" name="is_published" defaultChecked={p?.is_published ?? true} />
            <Check label="Members only (Pro / Elite)" name="is_premium" defaultChecked={p?.is_premium} />
            <Check label="Investor consent + proof of trade on file" name="consent_on_file" defaultChecked={p?.consent_on_file} />
            <span className="ml-auto"><SaveButton /></span>
          </div>
        </Card>
      </form>
      {p && (
        <form action={deletePost}>
          <input type="hidden" name="id" value={p.id} />
          <SubmitButton pendingText="…" className="text-[14px] font-semibold text-[#9B1C1C] underline">Delete this post</SubmitButton>
        </form>
      )}
    </div>
  );
}
