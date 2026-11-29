import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveCompany } from "@/app/admin/actions";
import { Area, Card, Check, Field, SaveButton, Select } from "@/components/admin-ui";

export default async function EditCompany({ params }: PageProps<"/admin/companies/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const isNew = id === "new";
  const { data: c } = isNew ? { data: null } : await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  if (!isNew && !c) notFound();
  const { data: people } = isNew ? { data: [] } : await supabase.from("company_people").select("name, role").eq("company_id", id).order("sort");

  return (
    <form action={saveCompany} className="flex flex-col gap-5">
      <Link href="/admin/companies" className="text-[14px] text-muted">← All companies</Link>
      {c && <input type="hidden" name="id" value={c.id} />}
      <Card title={isNew ? "Add company" : `Edit ${c!.name}`}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Company name" name="name" defaultValue={c?.name} required />
          <Field label="URL slug" name="slug" defaultValue={c?.slug} hint="Leave blank to create from the name" />
          <Field label="Short name / logo letters" name="short_name" defaultValue={c?.short_name} placeholder="OYO" />
          <Field label="Brand colour" name="brand_color" type="color" defaultValue={c?.brand_color ?? "#0B1B2B"} />
          <Field label="Sector" name="sector" defaultValue={c?.sector} placeholder="Quick commerce" required />
          <Select label="Sector group (filter)" name="sector_group" defaultValue={c?.sector_group} options={[["Consumer", "Consumer"], ["Finance", "Finance"], ["Energy", "Energy"], ["Defence & tech", "Defence & tech"]]} />
          <div className="md:col-span-2"><Field label="One-line tagline" name="tagline" defaultValue={c?.tagline} required /></div>
          <Field label="Logo image URL" name="logo_url" defaultValue={c?.logo_url} hint="Optional. Square PNG works best." />
          <Field label="ISIN" name="isin" defaultValue={c?.isin} />
        </div>
      </Card>
      <Card title="Price & IPO">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Indicative price (₹)" name="indicative_price" type="number" step="0.01" defaultValue={c?.indicative_price} hint="Every change is saved to price history" />
          <Field label="Minimum lot (shares)" name="min_lot" type="number" defaultValue={c?.min_lot} />
          <Field label="Valuation" name="valuation_text" defaultValue={c?.valuation_text} placeholder="$2.5–3.5 bn" />
          <Field label="IPO status" name="ipo_status" defaultValue={c?.ipo_status} placeholder="DRHP filed" />
        </div>
      </Card>
      <Card title="Profile">
        <div className="flex flex-col gap-4">
          <Area label="About" name="about" defaultValue={c?.about} />
          <Area label="Business model" name="business_model" defaultValue={c?.business_model} />
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Founded" name="founded" defaultValue={c?.founded} placeholder="2015" />
            <Field label="Headquarters" name="headquarters" defaultValue={c?.headquarters} placeholder="Mumbai, Maharashtra" />
            <Field label="Website" name="website" defaultValue={c?.website} placeholder="example.com" />
          </div>
          <Area label="Key numbers" name="key_metrics" rows={6} defaultValue={((c?.key_metrics ?? []) as { label: string; value: string; note?: string }[]).map((m) => [m.label, m.value, m.note].filter(Boolean).join(" | ")).join("\n")} hint="One per line: Label | Value | note (note optional). First 3 are free, the rest are for members." />
          <Area label="What looks good (members only)" name="strengths" rows={4} defaultValue={(c?.strengths ?? []).join("\n")} hint="One point per line" />
          <Area label="Risks to know (shown to everyone)" name="risks" rows={4} defaultValue={(c?.risks ?? []).join("\n")} hint="One point per line" />
          <Area label="Sources" name="profile_sources" rows={3} defaultValue={((c?.profile_sources ?? []) as { name: string; url: string }[]).map((x) => `${x.name} | ${x.url}`).join("\n")} hint="One per line: Name | https://link" />
          <Area label="Leadership (members only)" name="people" rows={5} defaultValue={(people ?? []).map((p) => `${p.name} — ${p.role}`).join("\n")} hint="One per line: Name — Role" />
        </div>
      </Card>
      <Card>
        <div className="flex flex-wrap items-center gap-6">
          <Check label="Published on site" name="is_published" defaultChecked={c?.is_published ?? true} />
          <Check label="Company of the day" name="is_featured" defaultChecked={c?.is_featured} />
          <span className="ml-auto"><SaveButton /></span>
        </div>
      </Card>
    </form>
  );
}
