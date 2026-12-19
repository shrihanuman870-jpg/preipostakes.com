import { createClient } from "@/lib/supabase/server";
import { deleteAlert, saveAlert } from "@/app/admin/actions";
import { Area, Card, Field, SaveButton, Select } from "@/components/admin-ui";
import { KIND_LABEL, SEVERITY, monthYear } from "@/components/alert-list";
import { SubmitButton } from "@/components/submit-button";

export default async function AdminAlerts() {
  const supabase = await createClient();
  const [{ data: companies }, { data: alerts, error }] = await Promise.all([
    supabase.from("companies").select("id, name").order("name"),
    supabase
      .from("company_alerts")
      .select("id, title, severity, kind, alert_date, is_auto, companies(name)")
      .order("alert_date", { ascending: false })
      .limit(200),
  ]);

  if (error) {
    return (
      <Card title="Alerts">
        <p className="text-[15px] text-body">
          The alerts table isn&apos;t in your database yet. Open <strong>supabase/UPDATE_3_profiles_alerts.sql</strong> on GitHub, paste it into the Supabase SQL Editor and click Run.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form action={saveAlert}>
        <Card title="Add an alert">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <Select label="Company" name="company_id" options={[["", "Whole unlisted market"], ...(companies ?? []).map((c) => [c.id, c.name] as [string, string])]} />
            </div>
            <Select label="Type" name="kind" defaultValue="results" options={Object.entries(KIND_LABEL)} />
            <Select label="Severity" name="severity" defaultValue="info" options={Object.entries(SEVERITY).map(([k, v]) => [k, v.label] as [string, string])} />
            <div className="md:col-span-3"><Field label="Headline" name="title" required placeholder="Q2 FY27 profit up 20%" /></div>
            <Field label="Date" name="alert_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
            <div className="md:col-span-4"><Area label="Details (1–2 sentences, in your own words)" name="body" rows={3} /></div>
            <Field label="Source name" name="source_name" placeholder="Economic Times" />
            <div className="md:col-span-3"><Field label="Source link" name="source_url" type="url" placeholder="https://" /></div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <SaveButton label="Publish alert" />
            <span className="text-[13px] text-muted">Price moves of 5% or more are added automatically when you change a price.</span>
          </div>
        </Card>
      </form>

      <Card title={`All alerts (${alerts?.length ?? 0})`}>
        <ul className="divide-y divide-line">
          {(alerts ?? []).map((a) => {
            const s = SEVERITY[a.severity] ?? SEVERITY.info;
            const company = (a.companies as unknown as { name: string } | null)?.name ?? "Market-wide";
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${s.chip}`}>{s.label}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{a.title}</span>
                  <span className="block text-[13px] text-muted">
                    {company} · {KIND_LABEL[a.kind] ?? a.kind} · {monthYear(a.alert_date)}{a.is_auto ? " · automatic" : ""}
                  </span>
                </span>
                <form action={deleteAlert}>
                  <input type="hidden" name="id" value={a.id} />
                  <SubmitButton pendingText="…" className="min-h-11 rounded-xl border border-line-2 px-4 text-[14px] font-semibold hover:border-[#D93025] hover:text-[#A3231A]">Delete</SubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
