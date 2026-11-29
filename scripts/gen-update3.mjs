// Generates supabase/UPDATE_3_profiles_alerts.sql from src/lib/company-profiles.ts
// Run: node scripts/gen-update3.mjs   (Node 22.18+ strips TypeScript types automatically)
import { writeFileSync } from "node:fs";
import { profiles, seedAlerts, PROFILE_DATE } from "../src/lib/company-profiles.ts";

const q = (v) => (v === undefined || v === null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(", ")}]::text[]`;
const json = (v) => `${q(JSON.stringify(v))}::jsonb`;

const out = [];
out.push(`-- PreIPOStakes update 3: full company profiles + company alerts.
-- Paste into Supabase SQL Editor and Run (choose "Run without RLS" if asked). Safe to run more than once.

alter table public.companies add column if not exists founded text;
alter table public.companies add column if not exists headquarters text;
alter table public.companies add column if not exists website text;
alter table public.companies add column if not exists key_metrics jsonb not null default '[]'::jsonb;
alter table public.companies add column if not exists strengths text[] not null default '{}';
alter table public.companies add column if not exists risks text[] not null default '{}';
alter table public.companies add column if not exists profile_sources jsonb not null default '[]'::jsonb;
alter table public.companies add column if not exists profile_updated_at date;

create table if not exists public.company_alerts (
  id bigint generated always as identity primary key,
  company_id uuid references public.companies on delete cascade,
  kind text not null default 'business' check (kind in ('results','ipo','funding','corporate_action','regulatory','price','business','market')),
  severity text not null default 'info' check (severity in ('positive','info','warning','critical')),
  title text not null,
  body text,
  alert_date date not null default current_date,
  source_name text,
  source_url text,
  is_auto boolean not null default false,
  is_published boolean not null default true,
  dedupe_key text unique,
  created_at timestamptz not null default now()
);
create index if not exists company_alerts_date_idx on public.company_alerts (alert_date desc);
create index if not exists company_alerts_company_idx on public.company_alerts (company_id, alert_date desc);

alter table public.company_alerts enable row level security;
drop policy if exists "alerts read" on public.company_alerts;
create policy "alerts read" on public.company_alerts for select using (is_published or public.is_staff());
drop policy if exists "alerts staff" on public.company_alerts;
create policy "alerts staff" on public.company_alerts for all using (public.is_staff()) with check (public.is_staff());
grant all on public.company_alerts to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Price changes of 5% or more now create an automatic alert as well as a price-history row.
create or replace function public.log_price_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare pct numeric;
begin
  if new.indicative_price is not null and new.indicative_price is distinct from old.indicative_price then
    insert into public.price_history (company_id, price) values (new.id, new.indicative_price);
    new.price_updated_at := now();
    if old.indicative_price is not null and old.indicative_price > 0 then
      pct := round((new.indicative_price - old.indicative_price) / old.indicative_price * 100, 1);
      if abs(pct) >= 5 then
        insert into public.company_alerts (company_id, kind, severity, title, body, is_auto)
        values (new.id, 'price', case when pct > 0 then 'positive' else 'warning' end,
          'Indicative price ' || case when pct > 0 then 'up ' else 'down ' end || abs(pct) || '% to ₹' || new.indicative_price,
          'Our indicative price moved from ₹' || old.indicative_price || ' to ₹' || new.indicative_price || '. Unlisted prices are dealer quotes, not exchange prices.',
          true);
      end if;
    end if;
  end if;
  return new;
end;
$$;
`);

out.push("-- Company profiles");
for (const p of profiles) {
  const sets = [
    `about = ${q(p.about)}`,
    `business_model = ${q(p.business_model)}`,
    `founded = ${q(p.founded)}`,
    `headquarters = ${q(p.headquarters)}`,
    `website = ${q(p.website)}`,
    `key_metrics = ${json(p.metrics)}`,
    `strengths = ${arr(p.strengths)}`,
    `risks = ${arr(p.risks)}`,
    `profile_sources = ${json(p.sources)}`,
    `profile_updated_at = '${PROFILE_DATE}'`,
  ];
  if (p.isin) sets.push(`isin = ${q(p.isin)}`);
  if (p.ipo_status) sets.push(`ipo_status = ${q(p.ipo_status)}`);
  if (p.valuation_text) sets.push(`valuation_text = ${q(p.valuation_text)}`);
  if (p.price !== undefined) sets.push(`indicative_price = ${p.price}`);
  if (p.lot !== undefined) sets.push(`min_lot = ${p.lot}`);
  out.push(`update public.companies set ${sets.join(", ")} where slug = ${q(p.slug)};`);
  if (p.people.length) {
    out.push(`delete from public.company_people where company_id = (select id from public.companies where slug = ${q(p.slug)});`);
    p.people.forEach((person, i) =>
      out.push(
        `insert into public.company_people (company_id, name, role, sort) select id, ${q(person.name)}, ${q(person.role)}, ${i} from public.companies where slug = ${q(p.slug)};`,
      ),
    );
  }
}

out.push("\n-- Alerts");
for (const a of seedAlerts) {
  const key = `${a.slug ?? "market"}|${a.date}|${a.title}`;
  const company = a.slug ? `(select id from public.companies where slug = ${q(a.slug)})` : "null";
  out.push(
    `insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values (${company}, ${q(a.kind)}, ${q(a.severity)}, ${q(a.title)}, ${q(a.body)}, '${a.date}', ${q(a.source_name)}, ${q(a.source_url)}, ${q(key)}) on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;`,
  );
}

writeFileSync(new URL("../supabase/UPDATE_3_profiles_alerts.sql", import.meta.url), out.join("\n") + "\n");
console.log(`Wrote ${profiles.length} profiles and ${seedAlerts.length} alerts`);
