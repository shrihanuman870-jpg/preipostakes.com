-- PreIPOStakes: complete database setup (tables + starter content). Paste all of this into Supabase SQL Editor and click Run.

-- PreIPOStakes.com database
-- Run once in Supabase → SQL Editor → New query → paste → Run.

-- ─────────────────────────── Profiles ───────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'elite')),
  plan_expires_at timestamptz,
  razorpay_subscription_id text,
  role text not null default 'member' check (role in ('member', 'admin', 'editor', 'sales')),
  created_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs up (Google or email).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers used by the security rules below.
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role <> 'member');
$$;

create or replace function public.is_paid_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and (role <> 'member' or (plan <> 'free' and (plan_expires_at is null or plan_expires_at > now())))
  );
$$;

-- ─────────────────────────── Companies ───────────────────────────
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_name text not null,
  sector text not null,
  sector_group text not null check (sector_group in ('Consumer', 'Finance', 'Energy', 'Defence & tech')),
  tagline text not null,
  about text,
  business_model text,
  indicative_price numeric(12, 2),
  price_updated_at timestamptz,
  min_lot integer,
  valuation_text text,
  ipo_status text,
  isin text,
  logo_url text,
  brand_color text not null default '#0B1B2B',
  is_featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.price_history (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies on delete cascade,
  price numeric(12, 2) not null,
  recorded_on date not null default current_date
);

-- When the team changes a price, log it to price_history automatically.
create or replace function public.log_price_change()
returns trigger language plpgsql as $$
begin
  if new.indicative_price is not null and new.indicative_price is distinct from old.indicative_price then
    insert into public.price_history (company_id, price) values (new.id, new.indicative_price);
    new.price_updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists on_price_change on public.companies;
create trigger on_price_change before update on public.companies
  for each row execute function public.log_price_change();

create table if not exists public.company_people (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies on delete cascade,
  name text not null,
  role text not null,
  sort integer not null default 0
);

-- ─────────────────────────── Community ───────────────────────────
create table if not exists public.upvotes (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  company_id uuid not null references public.companies on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, company_id)
);

create or replace view public.company_upvote_counts as
  select company_id, count(*)::int as upvotes from public.upvotes group by company_id;

create table if not exists public.watchlist (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  company_id uuid not null references public.companies on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, company_id)
);

-- Free members can watch up to 3 companies.
create or replace function public.check_watchlist_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_paid_member() and (select count(*) from watchlist where user_id = new.user_id) >= 3 then
    raise exception 'Free plan watchlist limit reached';
  end if;
  return new;
end;
$$;

drop trigger if exists on_watchlist_insert on public.watchlist;
create trigger on_watchlist_insert before insert on public.watchlist
  for each row execute function public.check_watchlist_limit();

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─────────────────────────── Content ───────────────────────────
-- One table for daily news, insights, investor success stories and company case studies.
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('news', 'insight', 'story', 'case_study')),
  slug text unique not null,
  title text not null,
  summary text not null,
  body text,
  source_url text,
  source_name text,
  company_id uuid references public.companies on delete set null,
  is_premium boolean not null default false,
  is_published boolean not null default true,
  cover_url text,
  consent_on_file boolean not null default false, -- stories: investor consent + proof of trade checked
  external_id text unique,                        -- news imported automatically from the news API
  auto_imported boolean not null default false,
  published_at timestamptz not null default now()
);

-- Public "cards" (no body) so everyone can see titles of members-only posts.
create or replace view public.post_cards as
  select id, type, slug, title, summary, source_url, source_name, company_id, is_premium, published_at, cover_url
  from public.posts
  where is_published;

-- ─────────────────────────── Enquiries ───────────────────────────
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  company_id uuid not null references public.companies on delete cascade,
  side text not null check (side in ('buy', 'sell')),
  quantity integer not null check (quantity > 0),
  preferred_price numeric(12, 2),
  phone text not null,
  call_time text,
  status text not null default 'new' check (status in ('new', 'contacted', 'deal_note', 'completed', 'closed')),
  notes text,
  assigned_to uuid references public.profiles,
  created_at timestamptz not null default now()
);

-- ─────────────────────────── Payments & KYC ───────────────────────────
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles on delete set null,
  razorpay_payment_id text unique,
  razorpay_subscription_id text,
  amount numeric(12, 2),
  status text,
  event text,
  created_at timestamptz not null default now()
);

create table if not exists public.kyc_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  doc_type text not null check (doc_type in ('pan', 'cml', 'bank_proof', 'other')),
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

insert into storage.buckets (id, name, public) values ('kyc', 'kyc', false) on conflict (id) do nothing;

-- ─────────────────────────── Security (Row Level Security) ───────────────────────────
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.price_history enable row level security;
alter table public.company_people enable row level security;
alter table public.upvotes enable row level security;
alter table public.watchlist enable row level security;
alter table public.comments enable row level security;
alter table public.posts enable row level security;
alter table public.enquiries enable row level security;
alter table public.payments enable row level security;
alter table public.kyc_documents enable row level security;

-- Profiles: you see and edit only your own name/phone. Plan and role are changed only by the server (payments) or staff.
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_staff());
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- Companies and their people: everyone reads published; staff edit.
drop policy if exists "companies read" on public.companies;
create policy "companies read" on public.companies for select using (is_published or public.is_staff());
drop policy if exists "companies staff" on public.companies;
create policy "companies staff" on public.companies for all using (public.is_staff()) with check (public.is_staff());

-- Price history and board/people: paying members (and staff).
drop policy if exists "prices members" on public.price_history;
create policy "prices members" on public.price_history for select using (public.is_paid_member());
drop policy if exists "prices staff" on public.price_history;
create policy "prices staff" on public.price_history for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "people members" on public.company_people;
create policy "people members" on public.company_people for select using (public.is_paid_member());
drop policy if exists "people staff" on public.company_people;
create policy "people staff" on public.company_people for all using (public.is_staff()) with check (public.is_staff());

-- Upvotes: everyone sees counts; you add/remove your own.
drop policy if exists "upvotes read" on public.upvotes;
create policy "upvotes read" on public.upvotes for select using (true);
drop policy if exists "upvotes own insert" on public.upvotes;
create policy "upvotes own insert" on public.upvotes for insert with check (user_id = auth.uid());
drop policy if exists "upvotes own delete" on public.upvotes;
create policy "upvotes own delete" on public.upvotes for delete using (user_id = auth.uid());

-- Watchlist: only your own.
drop policy if exists "watchlist own" on public.watchlist;
create policy "watchlist own" on public.watchlist for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Comments: everyone reads visible ones; you write your own; staff moderate.
drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments for select using (not is_hidden or public.is_staff());
drop policy if exists "comments write" on public.comments;
create policy "comments write" on public.comments for insert with check (user_id = auth.uid());
drop policy if exists "comments staff" on public.comments;
create policy "comments staff" on public.comments for update using (public.is_staff());

-- Posts: free posts for everyone; members-only posts only for paying members. Staff edit.
drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select
  using ((is_published and (not is_premium or public.is_paid_member())) or public.is_staff());
drop policy if exists "posts staff" on public.posts;
create policy "posts staff" on public.posts for all using (public.is_staff()) with check (public.is_staff());

-- Enquiries: you create and see your own; staff see and update all.
drop policy if exists "enquiries own read" on public.enquiries;
create policy "enquiries own read" on public.enquiries for select using (user_id = auth.uid() or public.is_staff());
drop policy if exists "enquiries own insert" on public.enquiries;
create policy "enquiries own insert" on public.enquiries for insert with check (user_id = auth.uid() and status = 'new');
drop policy if exists "enquiries staff update" on public.enquiries;
create policy "enquiries staff update" on public.enquiries for update using (public.is_staff());

-- Payments: you see your own; only the server writes them.
drop policy if exists "payments own" on public.payments;
create policy "payments own" on public.payments for select using (user_id = auth.uid() or public.is_staff());

-- KYC: only you and staff.
drop policy if exists "kyc own" on public.kyc_documents;
create policy "kyc own" on public.kyc_documents for all
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid());

drop policy if exists "kyc files own" on storage.objects;
create policy "kyc files own" on storage.objects for all
  using (bucket_id = 'kyc' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()))
  with check (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);

-- The two views read through the base tables' rules for counts/cards.
grant select on public.company_upvote_counts to anon, authenticated;
grant select on public.post_cards to anon, authenticated;

-- ─────────────────────────── Learn Academy ───────────────────────────
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  color text not null default '#0B1B2B',
  sort integer not null default 0,
  is_published boolean not null default true
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  slug text not null,
  title text not null,
  video_url text,
  body text,
  is_free boolean not null default false,
  sort integer not null default 0,
  unique (course_id, slug)
);

create or replace view public.lesson_cards as
  select l.id, l.course_id, l.slug, l.title, l.is_free, l.sort, (l.video_url is not null) as has_video
  from public.lessons l join public.courses c on c.id = l.course_id where c.is_published;

create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;

drop policy if exists "courses read" on public.courses;
create policy "courses read" on public.courses for select using (is_published or public.is_staff());
drop policy if exists "courses staff" on public.courses;
create policy "courses staff" on public.courses for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "lessons read" on public.lessons;
create policy "lessons read" on public.lessons for select using (is_free or public.is_paid_member());
drop policy if exists "lessons staff" on public.lessons;
create policy "lessons staff" on public.lessons for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "progress own" on public.lesson_progress;
create policy "progress own" on public.lesson_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select on public.lesson_cards to anon, authenticated;

-- ─────────────────────────── Expert calls ───────────────────────────
create table if not exists public.call_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  duration_min integer not null default 30,
  expert_name text not null default 'PreIPOStakes expert',
  is_booked boolean not null default false
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  slot_id uuid not null unique references public.call_slots on delete cascade,
  topic text not null,
  phone text not null,
  meet_link text,
  status text not null default 'confirmed' check (status in ('pending_payment', 'confirmed', 'completed', 'cancelled')),
  razorpay_payment_id text,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.call_slots enable row level security;
alter table public.bookings enable row level security;
drop policy if exists "slots read" on public.call_slots;
create policy "slots read" on public.call_slots for select using (auth.uid() is not null);
drop policy if exists "slots staff" on public.call_slots;
create policy "slots staff" on public.call_slots for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "bookings own" on public.bookings;
create policy "bookings own" on public.bookings for select using (user_id = auth.uid() or public.is_staff());
drop policy if exists "bookings staff" on public.bookings;
create policy "bookings staff" on public.bookings for update using (public.is_staff());
-- Bookings are created by the server (after checking the plan or the payment), never directly by members.

-- Elite members get 1 included call per calendar month.
create or replace function public.included_calls_left(uid uuid)
returns integer language sql stable security definer set search_path = public as $$
  select case
    when (select plan from profiles where id = uid) = 'elite'
     and ((select plan_expires_at from profiles where id = uid) is null or (select plan_expires_at from profiles where id = uid) > now())
    then greatest(0, 1 - (select count(*)::int from bookings
                          where user_id = uid and razorpay_payment_id is null and status <> 'cancelled'
                            and date_trunc('month', created_at) = date_trunc('month', now())))
    else 0 end;
$$;

-- ─────────────────────────── Leaderboards ───────────────────────────
create or replace view public.company_upvotes_recent as
  select company_id,
         count(*) filter (where created_at > now() - interval '7 days')::int as week,
         count(*) filter (where created_at > now() - interval '30 days')::int as month
  from public.upvotes group by company_id;
grant select on public.company_upvotes_recent to anon, authenticated;

-- Comment author names (public display name only).
create or replace view public.comment_feed as
  select c.id, c.company_id, c.body, c.created_at, coalesce(split_part(p.full_name, ' ', 1), 'Member') as author,
         p.plan <> 'free' as is_member
  from public.comments c join public.profiles p on p.id = c.user_id
  where not c.is_hidden;
grant select on public.comment_feed to anon, authenticated;

-- Starter list of companies (no prices yet). Run after schema.sql.
insert into public.companies (slug, name, short_name, sector, sector_group, tagline, brand_color, is_featured, isin) values
  ('oravel-stays-oyo', 'Oravel Stays Limited (OYO)', 'OYO', 'Hospitality tech', 'Consumer', 'Global hotel and homes platform across 35+ countries', '#C8102E', true, 'INE561T01021'),
  ('zepto', 'Kiranakart Technologies (Zepto)', 'Z', 'Quick commerce', 'Consumer', '10-minute grocery and essentials delivery', '#4B1C7A', false, null),
  ('api-holdings-pharmeasy', 'API Holdings (PharmEasy)', 'API', 'Healthcare', 'Consumer', 'Online pharmacy, diagnostics and B2B medicine supply', '#0F7A6C', false, null),
  ('sunday-proptech', 'Sunday Proptech', 'SP', 'Hospitality assets', 'Consumer', 'Hospitality real-estate platform in the OYO ecosystem', '#6B4F2A', false, null),
  ('metropolitan-stock-exchange', 'Metropolitan Stock Exchange (MSE)', 'MSE', 'Capital markets', 'Finance', 'SEBI-recognised stock exchange', '#B23A1E', false, null),
  ('national-e-repository-nerl', 'National E-Repository (NeRL)', 'NeRL', 'Agri-fintech', 'Finance', 'Electronic warehouse receipts for commodities', '#8E2433', false, null),
  ('motilal-oswal-home-finance', 'Motilal Oswal Home Finance', 'MO', 'Housing finance', 'Finance', 'Affordable home loans across India', '#7A5A00', false, null),
  ('icl-fincorp', 'ICL Fincorp', 'ICL', 'NBFC', 'Finance', 'Gold loans and MSME lending', '#B5121B', false, null),
  ('ticker-limited', 'Ticker Limited', 'TK', 'Market data', 'Finance', 'Financial data, analytics and terminals', '#1D3557', false, null),
  ('india-gold-metaverse', 'India Gold Metaverse (IGM)', 'IGM', 'Digital gold', 'Finance', 'Digital and physical gold ecosystem', '#9C7A1E', false, null),
  ('hindustan-power-exchange', 'Hindustan Power Exchange (HPX)', 'HPX', 'Power exchange', 'Energy', 'CERC-licensed electricity trading exchange', '#1E4E8C', false, null),
  ('apollo-green-energy', 'Apollo Green Energy', 'AG', 'Renewables', 'Energy', 'EPC and green hydrogen projects', '#2E7D32', false, null),
  ('onix-renewable', 'Onix Renewable', 'ORL', 'Solar & wind', 'Energy', 'Solar and wind EPC and manufacturing', '#00796B', false, null),
  ('matrix-gas-renewables', 'Matrix Gas & Renewables', 'MX', 'Gas & hydrogen', 'Energy', 'LNG, city gas and green hydrogen', '#0D47A1', false, null),
  ('gfcl-ev-products', 'GFCL EV Products', 'GFCL', 'EV materials', 'Energy', 'Battery chemicals for electric vehicles (INOXGFL group)', '#1565C0', false, null),
  ('polymatech-electronics', 'Polymatech Electronics', 'PE', 'Semiconductors', 'Defence & tech', 'Opto-semiconductor chip manufacturing', '#B8325A', false, null),
  ('63sats-cybertech', '63SATS Cybertech', '63', 'Cybersecurity', 'Defence & tech', 'Cyber defence for enterprises and government', '#24508A', false, null),
  ('garuda-aerospace', 'Garuda Aerospace', 'GA', 'Drones', 'Defence & tech', 'Agri and defence drone maker', '#1F3B6E', false, null),
  ('goodluck-defence-aerospace', 'Goodluck Defence & Aerospace', 'GD', 'Defence forgings', 'Defence & tech', 'Forgings and components for defence', '#3E3E3E', false, null),
  ('krasny-defence', 'Krasny Defence Technologies', 'KD', 'Naval defence', 'Defence & tech', 'Ship refit and naval systems support', '#9B1C1C', false, null),
  ('gamma-rotors', 'Gamma Rotors', 'GR', 'UAV systems', 'Defence & tech', 'High-altitude drones and UAV systems', '#0E5E6F', false, null)
on conflict (slug) do nothing;

-- Starter success stories / case studies, written from public reporting (sources linked).
-- Run after schema.sql. Investor testimonials from your own clients go in as type 'story' with consent_on_file = true.

insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, published_at) values
(
  'case_study',
  'info-edge-zomato-early-investor',
  'Info Edge and Zomato: how an early ₹4.7 crore bet grew more than 1,000 times',
  'Info Edge backed Zomato when it was a small restaurant-listing startup. By the time Zomato listed in July 2021, that early stake had grown into one of the biggest wins in Indian startup investing.',
  'Info Edge, the company behind Naukri.com, was one of Zomato''s first institutional backers. Its first investment was about ₹4.7 crore, made when Zomato was still a small restaurant-discovery site.

Info Edge kept investing across later rounds, putting in roughly ₹144 crore in total, and stayed the largest shareholder going into the IPO with about 18.5% of the company.

Zomato''s IPO was priced at ₹76 per share in July 2021. At that price, Info Edge''s holding was valued at around ₹9,455 crore. The stock then opened at ₹116 on listing day, a premium of about 53% to the issue price, and Info Edge''s founder noted that the first ₹4.7 crore cheque had grown more than 1,000 times.

What this story teaches: early private investments can create extraordinary value, but they need a long holding period (more than a decade here), the patience to stay invested through tough years, and the willingness to accept that most early bets do not turn out like Zomato.',
  'https://yourstory.com/2021/07/early-backers-info-edge-sequoia-to-make-big-return',
  'YourStory',
  false,
  now() - interval '3 days'
),
(
  'case_study',
  'nsdl-unlisted-to-listed',
  'NSDL: unlisted buyers who got in early gained; those who chased the peak did not',
  'NSDL''s unlisted shares traded around ₹800–850 in April 2025, spiked to about ₹1,275 in June, and the IPO came at ₹800. The stock listed at ₹880 and later rallied past ₹1,400. Entry price decided everything.',
  'National Securities Depository Ltd (NSDL), India''s largest depository, was one of the most-watched names in the unlisted market in 2025.

In early April 2025 its unlisted shares were changing hands at around ₹800–850. As IPO excitement built, the unlisted price climbed to a peak of about ₹1,275 in June, then cooled to around ₹1,025 before the IPO was announced.

The IPO price band was ₹760–800, roughly 22% below the unlisted price at that time. The issue was priced at ₹800 and the shares listed on 6 August 2025 at ₹880, a 10% premium. In the weeks after listing the stock rallied further, touching about ₹1,425.

What this story teaches: investors who bought in the unlisted market at ₹800–850 and held through the six-month lock-in did well. Investors who bought near the ₹1,275 peak were sitting on a loss at the IPO price and depended on the post-listing rally to recover. In pre-IPO investing, the price you pay matters as much as the company you pick.',
  'https://www.angelone.in/news/nsdl-ipo-price-band-set-at-760-800-faces-22-discount-to-unlisted-value',
  'Angel One',
  false,
  now() - interval '2 days'
),
(
  'case_study',
  'hdb-financial-unlisted-reality-check',
  'HDB Financial: a reality check for unlisted-share buyers',
  'Thousands of investors bought HDB Financial''s unlisted shares at ₹1,200–1,350 or more. The IPO was priced at ₹740, wiping out a large part of their paper value before the stock even listed.',
  'HDB Financial Services, the lending arm of HDFC Bank, was a favourite in the unlisted market because of its parent''s reputation. Unlisted shares traded at ₹1,200–1,350 in the months before the IPO, and some buyers paid even more.

In June 2025 the company set its IPO price band at ₹700–740 per share. For investors who had paid ₹1,200–1,350, that meant a notional loss of roughly 38–48% before listing day. Filings showed nearly 50,000 individual shareholders at the time, many of whom had bought in the unlisted market.

The shares listed on 2 July 2025 at ₹835, about 13% above the IPO price, which was good news for IPO applicants but still far below what many unlisted buyers had paid. Bankers explained that unlisted prices are set by buyers and sellers without any input from the company, while the IPO price is discovered from institutional investors.

What this story teaches: a strong brand does not guarantee a profit. Unlisted prices can run far ahead of fair value, and the IPO can be priced well below them. Always compare the unlisted price with the company''s financials and listed peers before buying, and only invest money you can afford to lock away.',
  'https://www.niftytrader.in/content/hdb-financial-ipo-pricing-jolts-50000-early-investors-with-up-to-48-notional-loss',
  'NiftyTrader',
  false,
  now() - interval '1 day'
)
on conflict (slug) do nothing;

-- Learn Academy starter courses. Run after schema.sql.
insert into public.courses (slug, title, description, color, sort) values ('unlisted-shares-basics', 'What are unlisted & pre-IPO shares?', 'How the unlisted market works, who sells, who buys and why prices differ from IPO prices.', '#0B1B2B', 0) on conflict (slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'introduction', 'Introduction: the market before the stock market', 'https://www.youtube.com/watch?v=zllbZXZfTnE', 'Unlisted shares are shares of companies that are not traded on NSE or BSE. They are usually held by founders, employees (through ESOPs), early investors and funds.

When some of these holders want to sell before an IPO, the shares change hands privately through dealers and platforms. Buyers hope the company will list at a higher value later; sellers want cash now.

In this course you will learn who the buyers and sellers are, how prices are formed without an exchange, and why the unlisted price is often different from the IPO price.', true, 0 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'who-sells', 'Who sells unlisted shares and why', null, 'Most supply comes from employees selling ESOP shares, early angel investors taking profits, and funds reaching the end of their life. Understanding the seller helps you judge how much supply exists and why the price may move.', false, 1 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'how-prices-form', 'How unlisted prices are formed', null, 'There is no order book. Dealers quote prices based on recent deals, demand and IPO news. Prices can run far ahead of fair value when a company is popular, as HDB Financial showed in 2025.', false, 2 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do nothing;
insert into public.courses (slug, title, description, color, sort) values ('demat-transfer', 'How a demat transfer works', 'Client Master List, deal notes, off-market transfers and checking your credit.', '#1E4E8C', 1) on conflict (slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'the-documents', 'The documents you need', null, 'To buy unlisted shares you need a demat account, your PAN, your Client Master List (CML) from your broker, and bank proof. The seller sends a deal note with the ISIN, quantity, price and the seller''s bank details.

Payment should always go to the account named on the deal note, and the name should match the company or person selling. Never pay into an unrelated personal account.', true, 0 from public.courses where slug = 'demat-transfer' on conflict (course_id, slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'off-market-transfer', 'Off-market transfer step by step', null, 'After payment, the seller instructs their depository participant to transfer the shares to the DP ID and client ID on your CML. The shares usually appear in your demat within one to three working days.', false, 1 from public.courses where slug = 'demat-transfer' on conflict (course_id, slug) do nothing;
insert into public.courses (slug, title, description, color, sort) values ('reading-a-drhp', 'Reading a DRHP', 'Find the numbers that matter in an IPO draft document in 20 minutes.', '#0E7A55', 2) on conflict (slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'where-to-start', 'Where to start in a 400-page document', null, 'A Draft Red Herring Prospectus (DRHP) is the document a company files with SEBI before its IPO. Start with four sections: the offer structure (how much is fresh issue vs offer for sale), risk factors, the summary of financials, and the list of selling shareholders.

These four sections tell you who is getting money from the IPO, how the business is doing, and what could go wrong.', true, 0 from public.courses where slug = 'reading-a-drhp' on conflict (course_id, slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'valuation-check', 'Checking valuation against listed peers', null, 'Compare the price you are paying with the company''s earnings and book value, and with the same ratios for listed competitors. If the unlisted price implies a much higher multiple than peers, ask why.', false, 1 from public.courses where slug = 'reading-a-drhp' on conflict (course_id, slug) do nothing;
insert into public.courses (slug, title, description, color, sort) values ('lock-in-rules', 'Lock-in rules after IPO', 'Why pre-IPO shareholders usually wait six months, and what that means for you.', '#7A5A00', 3) on conflict (slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'six-month-lock-in', 'The six-month lock-in', null, 'Under SEBI''s ICDR rules, most pre-IPO shareholders cannot sell their shares for six months from the IPO allotment date. If you buy unlisted shares just before an IPO, you will not be able to sell on listing day.

Plan for the possibility that the share price falls during the lock-in.', true, 0 from public.courses where slug = 'lock-in-rules' on conflict (course_id, slug) do nothing;
insert into public.courses (slug, title, description, color, sort) values ('tax-on-unlisted-shares', 'Tax on unlisted shares', 'Holding periods, capital gains and what changes after listing.', '#5B2A86', 4) on conflict (slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'basics', 'Tax basics for unlisted shares', null, 'Tax treatment depends on how long you hold the shares and whether they are listed when you sell. Rules change with each Budget, so confirm the current holding periods and rates with a chartered accountant before you invest.', true, 0 from public.courses where slug = 'tax-on-unlisted-shares' on conflict (course_id, slug) do nothing;
insert into public.courses (slug, title, description, color, sort) values ('spotting-red-flags', 'Spotting red flags', 'Assured-return promises, personal bank accounts and other warning signs.', '#9B1C1C', 5) on conflict (slug) do nothing;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort) select id, 'warning-signs', 'Seven warning signs', null, 'Walk away if someone promises guaranteed returns, asks you to pay a personal account, pushes you to pay the same day, will not share a deal note, cannot give the ISIN, offers prices far below every other dealer, or says the deal is SEBI-approved.

SEBI has repeatedly warned investors about unauthorised platforms dealing in unlisted securities.', true, 0 from public.courses where slug = 'spotting-red-flags' on conflict (course_id, slug) do nothing;


-- Give the website (anon / logged-in users / server) access to the tables.
-- Row Level Security rules still decide exactly which rows each person can see or change.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
-- Members may only edit their own name and phone (never their plan or role).
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- PreIPOStakes update 2: market prices, logos, insights, success stories, video courses.
-- Paste ALL of this into Supabase → SQL Editor → Run (choose "Run without RLS" if asked). Safe to run more than once.
-- Prices: indicative off-market dealer quotes from public dealer listings, Nov 2026
-- (UnlistedZone for most; PharmEasy: BuyUnlistedShares; Sunday Proptech: WWIPL; NeRL, ICL Fincorp, Matrix, Garuda: IPO Guru; Gamma Rotors: Dhankirti).
-- Ticker, IGM, Goodluck and Krasny had no reliable public quote and stay "On request".

alter table public.posts add column if not exists highlight text;
create or replace view public.post_cards as
  select id, type, slug, title, summary, source_url, source_name, company_id, is_premium, published_at, cover_url, highlight
  from public.posts where is_published;
grant select on public.post_cards to anon, authenticated;

alter table public.courses add column if not exists level text;
alter table public.courses add column if not exists cover_url text;
alter table public.lessons add column if not exists minutes integer;
create or replace view public.lesson_cards as
  select l.id, l.course_id, l.slug, l.title, l.is_free, l.sort, (l.video_url is not null) as has_video,
         case when l.video_url ~ '(v=|youtu\.be/|embed/)[A-Za-z0-9_-]{11}'
              then 'https://i.ytimg.com/vi/' || substring(l.video_url from '(?:v=|youtu\.be/|embed/)([A-Za-z0-9_-]{11})') || '/hqdefault.jpg'
         end as thumb,
         l.minutes
  from public.lessons l join public.courses c on c.id = l.course_id where c.is_published;
grant select on public.lesson_cards to anon, authenticated;

-- Companies: prices, logos, lots
update public.companies set indicative_price = 19.5, logo_url = 'https://www.google.com/s2/favicons?domain=oyorooms.com&sz=128', min_lot = coalesce(min_lot, 2000), ipo_status = coalesce(ipo_status, null), tagline = 'Global hotel and homes platform across 35+ countries' where slug = 'oravel-stays-oyo';
update public.companies set indicative_price = 27.5, logo_url = 'https://www.google.com/s2/favicons?domain=zeptonow.com&sz=128', min_lot = coalesce(min_lot, 1000), ipo_status = coalesce(ipo_status, null), tagline = '10-minute grocery and essentials delivery' where slug = 'zepto';
update public.companies set indicative_price = 6.6, logo_url = 'https://www.google.com/s2/favicons?domain=pharmeasy.in&sz=128', min_lot = coalesce(min_lot, 3790), ipo_status = coalesce(ipo_status, null), tagline = 'Online pharmacy, diagnostics and B2B medicine supply' where slug = 'api-holdings-pharmeasy';
update public.companies set indicative_price = 8.7, logo_url = null, min_lot = coalesce(min_lot, 1000), ipo_status = coalesce(ipo_status, null), tagline = 'Hotel-asset platform in the OYO ecosystem' where slug = 'sunday-proptech';
update public.companies set indicative_price = 6.45, logo_url = 'https://www.google.com/s2/favicons?domain=msei.in&sz=128', min_lot = coalesce(min_lot, 10000), ipo_status = coalesce(ipo_status, null), tagline = 'SEBI-recognised stock exchange, relaunching in 2026' where slug = 'metropolitan-stock-exchange';
update public.companies set indicative_price = 45.5, logo_url = 'https://www.google.com/s2/favicons?domain=nerlindia.com&sz=128', min_lot = coalesce(min_lot, 1000), ipo_status = coalesce(ipo_status, null), tagline = 'Electronic warehouse receipts for commodities' where slug = 'national-e-repository-nerl';
update public.companies set indicative_price = 9.25, logo_url = 'https://www.google.com/s2/favicons?domain=motilaloswalhf.com&sz=128', min_lot = coalesce(min_lot, 5000), ipo_status = coalesce(ipo_status, null), tagline = 'Affordable home loans across India' where slug = 'motilal-oswal-home-finance';
update public.companies set indicative_price = 24, logo_url = 'https://www.google.com/s2/favicons?domain=iclfincorp.com&sz=128', min_lot = coalesce(min_lot, 1000), ipo_status = coalesce(ipo_status, null), tagline = 'Gold loans and MSME lending' where slug = 'icl-fincorp';
update public.companies set indicative_price = null, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Financial data, analytics and terminals' where slug = 'ticker-limited';
update public.companies set indicative_price = null, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Digital and physical gold ecosystem' where slug = 'india-gold-metaverse';
update public.companies set indicative_price = 22.75, logo_url = 'https://www.google.com/s2/favicons?domain=hpxindia.com&sz=128', min_lot = coalesce(min_lot, 1000), ipo_status = coalesce(ipo_status, null), tagline = 'CERC-licensed electricity trading exchange' where slug = 'hindustan-power-exchange';
update public.companies set indicative_price = 60, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'EPC and green hydrogen projects' where slug = 'apollo-green-energy';
update public.companies set indicative_price = 43, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Solar and wind EPC and manufacturing' where slug = 'onix-renewable';
update public.companies set indicative_price = 3.75, logo_url = 'https://www.google.com/s2/favicons?domain=matrixgas.in&sz=128', min_lot = coalesce(min_lot, 5000), ipo_status = coalesce(ipo_status, null), tagline = 'LNG, city gas and green hydrogen' where slug = 'matrix-gas-renewables';
update public.companies set indicative_price = 38.5, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Battery chemicals for electric vehicles (INOXGFL group)' where slug = 'gfcl-ev-products';
update public.companies set indicative_price = 37.5, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Opto-semiconductor chip manufacturing' where slug = 'polymatech-electronics';
update public.companies set indicative_price = 26.5, logo_url = 'https://www.google.com/s2/favicons?domain=63sats.com&sz=128', min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Cyber defence for enterprises and government' where slug = '63sats-cybertech';
update public.companies set indicative_price = 432, logo_url = 'https://www.google.com/s2/favicons?domain=garudaaerospace.com&sz=128', min_lot = coalesce(min_lot, 100), ipo_status = coalesce(ipo_status, 'DRHP filed'), tagline = 'Agri and defence drone maker' where slug = 'garuda-aerospace';
update public.companies set indicative_price = null, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Forgings and components for defence' where slug = 'goodluck-defence-aerospace';
update public.companies set indicative_price = null, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'Ship refit and naval systems support' where slug = 'krasny-defence';
update public.companies set indicative_price = 120, logo_url = null, min_lot = coalesce(min_lot, null), ipo_status = coalesce(ipo_status, null), tagline = 'High-altitude drones and UAV systems' where slug = 'gamma-rotors';
update public.companies set price_updated_at = '2026-11-28' where indicative_price is not null;

-- Insights and success stories
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('insight', 'nse-ipo-lessons-for-unlisted-buyers', 'NSE''s IPO: what India''s most-watched unlisted stock taught retail investors', 'NSE finally listed in 2026, just above its ₹1,785 issue price. Tens of thousands who bought higher in the unlisted market are now locked in until March 2027.', 'For years, NSE was the unlisted market''s favourite stock. In 2026 it finally went public, raising about $2.36 billion, the largest Indian IPO of the year so far.

The listing was steady rather than spectacular: the shares opened just above the ₹1,785 issue price. For investors who had paid more than that in the unlisted market, the IPO was a disappointment. Around 70,000 retail buyers who bought too late to sell in the IPO are subject to SEBI''s six-month lock-in and cannot sell until March 2027.

Wealth managers say demand for other unlisted names has cooled since. NSE was the most liquid stock in the unlisted market, and its muted debut reminded investors that a famous name is not the same thing as a good entry price.

What to take away: compare the unlisted price with what listed peers trade at, ask what the IPO price is likely to be, and plan for the lock-in before you buy.', 'https://the-ken.com/story/retail-investors-piled-into-the-unlisted-markets-favourite-stock-regret-followed/', 'The Ken', false, '₹1,785', now() - interval '4 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('insight', 'india-ipo-record-2026', 'India''s IPO machine keeps running: a record $12.5 billion in nine months', 'Fewer companies, bigger issues. Indian IPOs raised a record $12.5 billion from January to September 2026 even as the Nifty fell about 14%.', 'Indian companies raised a record $12.5 billion through IPOs between January and September 2026, according to LSEG data, despite a weak stock market and sustained foreign selling.

The count of IPOs actually fell, from 268 to 220, but the average issue grew from about $42 million to $57 million. A handful of very large offerings, led by NSE, did most of the lifting.

Listing gains are cooling: average first-day gains fell from 24.4% in August to 15.1% in September. More than 200 companies are still in the pipeline, with names such as Jio, Zepto and OYO widely expected over the coming months.

Why it matters for unlisted investors: a busy IPO calendar creates exits, but bigger, better-priced IPOs leave less room for the unlisted price to run ahead of the listing price.', 'https://www.freepressjournal.in/business/indias-ipo-boom-hits-record-125-billion-bigger-issues-defy-market-slump', 'Free Press Journal (LSEG data)', false, '$12.5 bn', now() - interval '7 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('insight', 'unlisted-market-cools-2026', 'The unlisted market cools: volumes down as much as 70%', 'After the 2024–25 frenzy, brokers report unlisted trading volumes down 40–70%, with demand concentrated in a few popular names.', 'Brokers in the unlisted segment say trading volumes in 2026 are 40–70% below the peak seen in the bull market of late 2024, as falling prices and a pause in fresh supply dried up activity.

Several widely held names corrected sharply. Matrix Gas & Renewables, the Metropolitan Stock Exchange and Motilal Oswal Home Finance all fell from their highs, and Apollo Green Energy extended a multi-year decline.

The trigger, according to analysts, was a run of IPOs priced well below unlisted levels, starting with HDB Financial in 2025.

For patient investors, a cooler market can mean more reasonable entry prices. For everyone else, it is a reminder that unlisted shares can be hard to sell when sentiment turns.', 'https://www.planify.in/article/unlisted-stocks-also-feel-the-heat-of-market-volatility/', 'Planify', false, '−70%', now() - interval '10 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('insight', 'sebi-warns-unauthorised-unlisted-platforms', 'SEBI warns investors about unauthorised unlisted-share platforms', 'In June 2026 SEBI repeated its caution: platforms facilitating trades in unlisted public-company shares are outside its oversight, and investors have no exchange-backed protection.', 'In a press release in June 2026, SEBI said it had noticed online platforms facilitating transactions in the shares of unlisted public limited companies, and cautioned investors against using platforms it does not recognise.

The regulator pointed out that investors using such platforms do not get the grievance redressal and investor protection mechanisms that come with recognised stock exchanges. It had issued similar warnings in 2016 and December 2024.

What this means for you: check who the counterparty is, insist on a deal note, pay only into the account of the actual seller, and never treat any platform''s price as exchange-protected. PreIPOStakes is an information and introduction service and never collects money for shares.', 'https://businesstoday.in/markets/stocks/story/sebi-warns-investors-against-trading-unlisted-shares-on-unauthorised-platforms-537513-2026-06-17', 'Business Today', false, 'Caution', now() - interval '14 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('insight', 'sebi-regulated-pre-ipo-platform', 'Will SEBI build a regulated home for pre-IPO trading?', 'SEBI has floated a regulated platform for pre-IPO shares and a ''when-listed'' window to replace grey-market trading. In November 2026 it set up a panel to review IPO rules.', 'SEBI''s chairman suggested in August 2025 that a regulated venue could let pre-IPO companies'' shares trade with proper disclosures, potentially replacing the grey market. A whole-time member asked openly whether the grey market for unlisted shares could be regulated within the law.

Separately, SEBI has discussed a ''when-listed'' platform for the days between IPO allotment and listing, when grey-market premiums currently run unchecked.

On 16 November 2026, SEBI announced a panel headed by NSE''s CEO to review IPO pricing, promoter lock-ins and allotment rules.

None of this is live yet. But if a regulated venue arrives, pricing in the unlisted market could become far more transparent, and that would change how dealers and investors operate.', 'https://www.outlookbusiness.com/markets/sebi-eyes-framework-to-bring-unlisted-share-trades-under-its-watch', 'Outlook Business', false, 'Reform', now() - interval '18 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('insight', 'global-secondaries-record', 'Around the world: private-company shares go mainstream', 'Global secondary-market volume hit a record in 2025 and set a new first-half high in 2026, as companies stay private longer and investors look for liquidity.', 'India''s unlisted market is part of a global trend. Lazard estimates that private-market secondary deals reached about $124 billion in the first half of 2026, a first-half record, and roughly $260 billion over the trailing twelve months.

In the US, startups increasingly use tender offers to give employees and early investors cash without an IPO. Carta reports that the first half of 2026 saw 71 tender offers worth about $3 billion on its platform, the highest in at least six years.

Even mega-IPOs carry risk: SpaceX''s shares jumped about 19% on their first day of trading, then drifted lower over the following months.

The lesson travels well: companies are staying private for longer, so more of the value is created before the IPO, and the price you pay before listing matters more than ever.', 'https://lazard.com/media/mbcj4xsi/lazard-interim-2026-secondary-market-report.pdf', 'Lazard', true, '$260 bn', now() - interval '21 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('case_study', 'info-edge-zomato-early-investor', 'Info Edge and Zomato: how an early ₹4.7 crore bet grew more than 1,000 times', 'Info Edge backed Zomato when it was a small restaurant-listing startup. By the time Zomato listed in July 2021, that early stake had grown into one of the biggest wins in Indian startup investing.', 'Info Edge, the company behind Naukri.com, was one of Zomato''s first institutional backers. Its first investment was about ₹4.7 crore, made when Zomato was still a small restaurant-discovery site.

Info Edge kept investing across later rounds, putting in roughly ₹144 crore in total, and stayed the largest shareholder going into the IPO with about 18.5% of the company.

Zomato''s IPO was priced at ₹76 per share in July 2021. At that price, Info Edge''s holding was valued at around ₹9,455 crore. The stock then opened at ₹116 on listing day, and Info Edge''s founder noted that the first ₹4.7 crore cheque had grown more than 1,000 times.

What this story teaches: early private investments can create extraordinary value, but they need a long holding period, patience through tough years, and acceptance that most early bets do not turn out like Zomato.', 'https://yourstory.com/2021/07/early-backers-info-edge-sequoia-to-make-big-return', 'YourStory', false, '1,000×', now() - interval '3 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('case_study', 'nsdl-unlisted-to-listed', 'NSDL: unlisted buyers who got in early gained; those who chased the peak did not', 'NSDL''s unlisted shares traded around ₹800–850 in April 2025, spiked to about ₹1,275 in June, and the IPO came at ₹800. The stock listed at ₹880 and later rallied past ₹1,400.', 'National Securities Depository Ltd (NSDL), India''s largest depository, was one of the most-watched names in the unlisted market in 2025.

In early April 2025 its unlisted shares were changing hands at around ₹800–850. As IPO excitement built, the unlisted price climbed to a peak of about ₹1,275 in June, then cooled to around ₹1,025 before the IPO was announced.

The IPO was priced at ₹800 and the shares listed on 6 August 2025 at ₹880. In the weeks after listing the stock rallied further, touching about ₹1,425, roughly 78% above the issue price.

What this story teaches: investors who bought at ₹800–850 and held through the lock-in did well. Investors who bought near the ₹1,275 peak depended on the post-listing rally to recover. The price you pay matters as much as the company you pick.', 'https://www.angelone.in/news/nsdl-ipo-price-band-set-at-760-800-faces-22-discount-to-unlisted-value', 'Angel One', false, '+78%', now() - interval '2 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;
insert into public.posts (type, slug, title, summary, body, source_url, source_name, is_premium, highlight, published_at) values ('case_study', 'hdb-financial-unlisted-reality-check', 'HDB Financial: a reality check for unlisted-share buyers', 'Thousands of investors bought HDB Financial''s unlisted shares at ₹1,200–1,350 or more. The IPO was priced at ₹740, wiping out a large part of their paper value before the stock even listed.', 'HDB Financial Services, the lending arm of HDFC Bank, was a favourite in the unlisted market because of its parent''s reputation. Unlisted shares traded at ₹1,200–1,350 in the months before the IPO, and some buyers paid even more.

In June 2025 the company set its IPO price band at ₹700–740 per share: a notional loss of roughly 38–48% for those buyers before listing day. Filings showed nearly 50,000 individual shareholders at the time.

The shares listed at ₹835, about 13% above the IPO price, which was good news for IPO applicants but still far below what many unlisted buyers had paid.

What this story teaches: a strong brand does not guarantee a profit. Always compare the unlisted price with the company''s financials and listed peers before buying.', 'https://www.niftytrader.in/content/hdb-financial-ipo-pricing-jolts-50000-early-investors-with-up-to-48-notional-loss', 'NiftyTrader', false, '−48%', now() - interval '1 days') on conflict (slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, highlight = excluded.highlight, source_url = excluded.source_url, source_name = excluded.source_name;

-- Learn Academy: courses, video lessons
insert into public.courses (slug, title, description, color, sort, level, cover_url) values ('unlisted-shares-basics', 'What are unlisted & pre-IPO shares?', 'How the unlisted market works, who sells, who buys and why prices differ from IPO prices.', '#0B1B2B', 0, 'Beginner', 'https://i.ytimg.com/vi/zllbZXZfTnE/hqdefault.jpg') on conflict (slug) do update set level = excluded.level, cover_url = excluded.cover_url, description = excluded.description;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'introduction', 'Introduction: the market before the stock market', 'https://www.youtube.com/watch?v=zllbZXZfTnE', 'Unlisted shares are shares of companies that are not traded on NSE or BSE. They are usually held by founders, employees (through ESOPs), early investors and funds.

When some of these holders want to sell before an IPO, the shares change hands privately through dealers and platforms. Buyers hope the company will list at a higher value later; sellers want cash now.

In this course you will learn who the buyers and sellers are, how prices are formed without an exchange, and why the unlisted price is often different from the IPO price.', true, 0, 10 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'who-sells', 'Buying shares before the IPO: how it really works', 'https://www.youtube.com/watch?v=q-5kaqb2jPM', 'Most supply comes from employees selling ESOP shares, early angel investors taking profits, and funds reaching the end of their life. Understanding the seller helps you judge how much supply exists and why the price may move.', false, 1, 14 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'how-prices-form', 'Valuation & pricing: why unlisted prices are so ambiguous', 'https://www.youtube.com/watch?v=5pEAZH2-2pY', 'There is no order book. Dealers quote prices based on recent deals, demand and IPO news. Prices can run far ahead of fair value when a company is popular, as HDB Financial showed in 2025.', false, 2, 16 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'the-sceptics-view', 'The sceptic''s view: are investors overpaying before IPOs?', 'https://www.youtube.com/watch?v=WBRd28cdkpg', 'A veteran investor''s case for caution. Listen to the counter-argument before you invest, and compare it with the success stories on this site.', false, 3, 12 from public.courses where slug = 'unlisted-shares-basics' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.courses (slug, title, description, color, sort, level, cover_url) values ('demat-transfer', 'How a demat transfer works', 'Client Master List, deal notes, off-market transfers and checking your credit.', '#1E4E8C', 1, 'Beginner', 'https://i.ytimg.com/vi/85bnbwOUiHE/hqdefault.jpg') on conflict (slug) do update set level = excluded.level, cover_url = excluded.cover_url, description = excluded.description;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'the-documents', 'Unlisted shares in your demat account', 'https://www.youtube.com/watch?v=85bnbwOUiHE', 'To buy unlisted shares you need a demat account, your PAN, your Client Master List (CML) from your broker, and bank proof. The seller sends a deal note with the ISIN, quantity, price and the seller''s bank details.

Payment should always go to the account named on the deal note, and the name should match the company or person selling. Never pay into an unrelated personal account.', true, 0, 6 from public.courses where slug = 'demat-transfer' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'off-market-transfer', 'Off-market transfer step by step (CDSL)', 'https://www.youtube.com/watch?v=hotgNzpR9qg', 'After payment, the seller instructs their depository participant to transfer the shares to the DP ID and client ID on your CML. The shares usually appear in your demat within one to three working days.', false, 1, 9 from public.courses where slug = 'demat-transfer' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'selling-unlisted-shares', 'How to sell your unlisted shares (NSDL & CDSL)', 'https://www.youtube.com/watch?v=-ajBTXe-PK4', 'Selling is the same process in reverse: agree a price with the buyer, receive their CML, transfer from your demat, and receive payment. Keep the deal note and transfer confirmation for your tax records.', false, 2, 10 from public.courses where slug = 'demat-transfer' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.courses (slug, title, description, color, sort, level, cover_url) values ('reading-a-drhp', 'Reading a DRHP', 'Find the numbers that matter in an IPO draft document in 20 minutes.', '#0E7A55', 2, 'Intermediate', 'https://i.ytimg.com/vi/xNWCdrdzsBA/hqdefault.jpg') on conflict (slug) do update set level = excluded.level, cover_url = excluded.cover_url, description = excluded.description;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'where-to-start', 'DRHP explained in plain language', 'https://www.youtube.com/watch?v=xNWCdrdzsBA', 'A Draft Red Herring Prospectus (DRHP) is the document a company files with SEBI before its IPO. Start with four sections: the offer structure (how much is fresh issue vs offer for sale), risk factors, the summary of financials, and the list of selling shareholders.

These four sections tell you who is getting money from the IPO, how the business is doing, and what could go wrong.', true, 0, 8 from public.courses where slug = 'reading-a-drhp' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'valuation-check', 'How to read an RHP: the 5 sections that matter', 'https://www.youtube.com/watch?v=dZ2f5bv1JpY', 'Compare the price you are paying with the company''s earnings and book value, and with the same ratios for listed competitors. If the unlisted price implies a much higher multiple than peers, ask why.', false, 1, 15 from public.courses where slug = 'reading-a-drhp' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.courses (slug, title, description, color, sort, level, cover_url) values ('lock-in-rules', 'Lock-in rules after IPO', 'Why pre-IPO shareholders usually wait six months, and what that means for you.', '#7A5A00', 3, 'Beginner', 'https://i.ytimg.com/vi/zr0YThgNAlw/hqdefault.jpg') on conflict (slug) do update set level = excluded.level, cover_url = excluded.cover_url, description = excluded.description;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'six-month-lock-in', 'IPO lock-in periods explained', 'https://www.youtube.com/watch?v=zr0YThgNAlw', 'Under SEBI''s ICDR rules, most pre-IPO shareholders cannot sell their shares for six months from the IPO allotment date. If you buy unlisted shares just before an IPO, you will not be able to sell on listing day.

When NSE listed in 2026, around 70,000 retail investors who bought in the unlisted market were locked in until March 2027. Plan for the price to move during the lock-in.', true, 0, 11 from public.courses where slug = 'lock-in-rules' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'grey-market-premium', 'Grey market premium (GMP): signal or trap?', 'https://www.youtube.com/watch?v=58vglOnbQHY', 'GMP is the unofficial premium at which IPO shares trade before listing. It is unregulated, offers no investor protection, and has often been wrong. Treat it as gossip, not data.', false, 1, 9 from public.courses where slug = 'lock-in-rules' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.courses (slug, title, description, color, sort, level, cover_url) values ('tax-on-unlisted-shares', 'Tax on unlisted shares', 'Holding periods, capital gains and what changes after listing.', '#5B2A86', 4, 'Intermediate', 'https://i.ytimg.com/vi/1lWgIQRR3Bo/hqdefault.jpg') on conflict (slug) do update set level = excluded.level, cover_url = excluded.cover_url, description = excluded.description;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'basics', 'Taxation on unlisted shares, explained', 'https://www.youtube.com/watch?v=1lWgIQRR3Bo', 'Tax treatment depends on how long you hold the shares and whether they are listed when you sell. Rules change with each Budget, so confirm the current holding periods and rates with a chartered accountant before you invest.', true, 0, 12 from public.courses where slug = 'tax-on-unlisted-shares' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'reporting-in-itr', 'Declaring unlisted shares in your ITR', 'https://www.youtube.com/watch?v=ACXEqM9rKi0', 'Unlisted shareholdings and sales must be reported in your income tax return. Keep deal notes, transfer statements and bank records for every purchase and sale.', false, 1, 5 from public.courses where slug = 'tax-on-unlisted-shares' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.courses (slug, title, description, color, sort, level, cover_url) values ('spotting-red-flags', 'Spotting red flags', 'Assured-return promises, personal bank accounts and other warning signs.', '#9B1C1C', 5, 'Essential', 'https://i.ytimg.com/vi/rQrtlKz1ToM/hqdefault.jpg') on conflict (slug) do update set level = excluded.level, cover_url = excluded.cover_url, description = excluded.description;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'warning-signs', 'How to avoid fraud in the unlisted market', 'https://www.youtube.com/watch?v=rQrtlKz1ToM', 'Walk away if someone promises guaranteed returns, asks you to pay a personal account, pushes you to pay the same day, will not share a deal note, cannot give the ISIN, offers prices far below every other dealer, or says the deal is SEBI-approved.

SEBI has repeatedly warned investors about unauthorised platforms dealing in unlisted securities.', true, 0, 18 from public.courses where slug = 'spotting-red-flags' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
insert into public.lessons (course_id, slug, title, video_url, body, is_free, sort, minutes) select id, 'dont-chase-hype', 'Why you shouldn''t chase pre-IPO hype', 'https://www.youtube.com/watch?v=KwwQRPs4iXE', 'The promise of massive listing gains is what makes the unlisted market dangerous. Size every investment as money you can afford to lock away for years, or lose.', false, 1, 13 from public.courses where slug = 'spotting-red-flags' on conflict (course_id, slug) do update set title = excluded.title, video_url = excluded.video_url, body = excluded.body, is_free = excluded.is_free, sort = excluded.sort, minutes = excluded.minutes;
-- PreIPOStakes update 3: full company profiles + company alerts.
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

-- Company profiles
update public.companies set about = 'Oravel Stays, the company behind OYO, runs a technology platform for budget and premium hotels, vacation homes and co-working spaces. In September 2025 the parent rebranded as PRISM. It now spans more than 40 brands across 35+ countries, including Motel 6 in the US.', business_model = 'Earns a share of each booking from partner hotels and homes, plus revenue from owned or leased properties abroad (G6 Hospitality), premium brands, and software sold to property owners.', founded = '2012', headquarters = 'Gurugram, Haryana', website = 'oyorooms.com', key_metrics = '[{"label":"Revenue FY26","value":"₹9,358 Cr","note":"+49.7% YoY"},{"label":"Net profit FY26","value":"₹994 Cr","note":"about 4× FY25"},{"label":"EBITDA FY26","value":"₹2,594 Cr","note":"up from ₹1,084 Cr"},{"label":"Revenue Q1 FY27","value":"₹2,814 Cr","note":"+35% YoY"},{"label":"Profit Q1 FY27","value":"₹353 Cr","note":"+17% YoY"},{"label":"Funding raised","value":"~$3.7 bn","note":"since 2012"}]'::jsonb, strengths = array['Now solidly profitable, with profit growing faster than revenue.', 'Diversified internationally, so it does not depend on India alone.', 'Well-known backers including SoftBank, Microsoft and Airbnb.', 'The IPO is entirely new money: no existing investor is selling.']::text[], risks = array['Most of the IPO money (about ₹4,988 Cr) is earmarked to repay debt, so leverage remains the key question.', 'Has filed for an IPO several times before; the timing is still not fixed.', 'Past valuation swings were sharp, and the IPO price may come in below the unlisted price.']::text[], profile_sources = '[{"name":"YourStory: FY26 results","url":"https://yourstory.com/2026/08/oyos-parent-firm-prism-reports-net-profit-of-rs-994-cr-for-fy26"},{"name":"Inc42: Q1 FY27","url":"https://inc42.com/buzz/oyo-parent-prisms-profit-jumps-17-yoy-to-₹353-cr-in-q1/"},{"name":"Outlook Business: updated DRHP","url":"https://www.outlookbusiness.com/markets/oyo-parent-prism-files-updated-ipo-papers-plans-6650-cr-fresh-issue"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE561T01021', ipo_status = 'Updated DRHP filed', valuation_text = 'IPO plan: ₹6,650 Cr fresh issue' where slug = 'oravel-stays-oyo';
delete from public.company_people where company_id = (select id from public.companies where slug = 'oravel-stays-oyo');
insert into public.company_people (company_id, name, role, sort) select id, 'Ritesh Agarwal', 'Founder & Group CEO', 0 from public.companies where slug = 'oravel-stays-oyo';
update public.companies set about = 'Zepto (Kiranakart Technologies) delivers groceries and daily essentials in about 10 minutes from a network of dark stores in Indian cities. It competes with Blinkit and Swiggy Instamart.', business_model = 'Earns a margin on products sold, delivery and handling fees, and fast-growing advertising from brands that want visibility in the app. Also runs Zepto Café.', founded = '2021', headquarters = null, website = 'zeptonow.com', key_metrics = '[{"label":"Revenue FY26","value":"₹22,624 Cr","note":"about 2× FY25"},{"label":"Net loss FY26","value":"₹5,905 Cr","note":"+26% YoY"},{"label":"Ad revenue FY26","value":"₹1,636 Cr","note":"up from ₹651 Cr"},{"label":"Dark stores","value":"1,139","note":"31 Mar 2026"},{"label":"Yearly users","value":"~48 mn","note":"transacting, FY26"},{"label":"Loss per order","value":"₹78.75","note":"adj. EBITDA, down from ₹136"}]'::jsonb, strengths = array['One of the fastest revenue-growth stories in Indian consumer tech.', 'Losses per order are narrowing, and Q4 FY26 loss shrank year on year.', 'Advertising is becoming a high-margin second engine.']::text[], risks = array['Still loss-making: the FY26 net loss was close to ₹6,000 Cr.', 'The updated DRHP discloses Enforcement Directorate summons (FEMA) to both founders.', 'Intense price war with Blinkit (Eternal) and Instamart (Swiggy).', 'Early investors are selling part of their stake in the IPO.']::text[], profile_sources = '[{"name":"Inc42: FY26","url":"https://inc42.com/buzz/zepto-fy26-loss-jumps-26-yoy-to-₹5905-cr-revenue-doubles/"},{"name":"Business Today: UDRHP & ED summons","url":"https://www.businesstoday.in/markets/ipo-corner/story/zepto-files-udrhp-for-ipo-ed-summons-to-promoters-disclosed-key-details-you-should-know-535685-2026-06-09"},{"name":"Kotak Neo: key numbers","url":"https://www.kotakneo.com/news/market-news/zepto-ipo-updated-drhp-sebi-8010-crore-fresh-issue-july-2026/"}]'::jsonb, profile_updated_at = '2026-11-29', ipo_status = 'Updated DRHP filed', valuation_text = 'IPO plan: ₹8,010 Cr fresh issue + OFS' where slug = 'zepto';
delete from public.company_people where company_id = (select id from public.companies where slug = 'zepto');
insert into public.company_people (company_id, name, role, sort) select id, 'Aadit Palicha', 'Co-founder & CEO', 0 from public.companies where slug = 'zepto';
insert into public.company_people (company_id, name, role, sort) select id, 'Kaivalya Vohra', 'Co-founder', 1 from public.companies where slug = 'zepto';
update public.companies set about = 'API Holdings is the parent of PharmEasy (online pharmacy), Thyrocare (diagnostic labs, majority-owned), Ascent (B2B medicine distribution) and Aknamed (hospital supplies).', business_model = 'Sells medicines and health products to consumers and to retailers, and runs diagnostic tests through Thyrocare. Margin gains come from private-label brands and lower discounts.', founded = '2015', headquarters = 'Mumbai, Maharashtra', website = 'pharmeasy.in', key_metrics = '[{"label":"Revenue FY26","value":"₹6,619 Cr","note":"+12.7% YoY"},{"label":"Net loss FY26","value":"₹520 Cr","note":"down 67% from ₹1,572 Cr"},{"label":"EBITDA FY26","value":"₹63 Cr","note":"turned positive"},{"label":"Term debt repaid","value":"₹1,050 Cr","note":"by Aug 2026"},{"label":"Thyrocare stake","value":"51.02%","note":"after selling 9.9%"}]'::jsonb, strengths = array['Clear turnaround: losses down two-thirds and EBITDA positive.', 'Term debt cleared, which makes an IPO more realistic.', 'Thyrocare is a profitable, listed asset inside the group.']::text[], risks = array['Still reports a net loss.', 'Strong rivals: Tata 1mg, Netmeds (Reliance) and Apollo 24/7.', 'Its valuation fell sharply from the 2021 peak, and earlier shareholders took deep cuts.']::text[], profile_sources = '[{"name":"Inc42: FY26 annual report","url":"https://inc42.com/buzz/pharmeasy-parent-api-holdings-fy26-loss-declines-67-yoy-to-₹520-cr/"},{"name":"Precize: debt repayment","url":"https://www.precize.in/blogs/api-holdings-fy26-results"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'api-holdings-pharmeasy';
delete from public.company_people where company_id = (select id from public.companies where slug = 'api-holdings-pharmeasy');
insert into public.company_people (company_id, name, role, sort) select id, 'Rahul Guha', 'MD & CEO', 0 from public.companies where slug = 'api-holdings-pharmeasy';
update public.companies set about = 'Sunday Proptech (often called OYO Assets) is the asset-owning arm of the OYO/PRISM ecosystem. It buys, upgrades and runs hotels in India and abroad, kept separate from OYO''s asset-light platform.', business_model = 'Owns hotel properties and earns from room revenue and asset appreciation, using OYO''s brands and technology. Grows by acquiring hotels, including in the US.', founded = null, headquarters = null, website = null, key_metrics = '[{"label":"Bonus issue","value":"3 : 1","note":"record date 17 Apr 2026"},{"label":"Fundraise","value":"₹200 Cr","note":"private placement, 2026"},{"label":"US hotels bought","value":"38","note":"in one year (to Aug 2026)"},{"label":"Face value","value":"₹1"}]'::jsonb, strengths = array['Backed by the OYO/PRISM ecosystem and its distribution.', 'Owning hotels gives a hard-asset base.']::text[], risks = array['Owning hotels needs heavy capital: it is not asset-light like OYO.', 'After the 3:1 bonus, per-share prices are not comparable with older quotes.', 'Limited public financial disclosure.']::text[], profile_sources = '[{"name":"UnlistedZone: ₹200 Cr raise & bonus","url":"https://unlistedzone.com/sunday-proptech-oyo-the-200-crore-fundraise-decoded-do-you-get-bonus-shares-before-or-after-private-placement"},{"name":"UnlistedZone: 38 US hotels","url":"https://unlistedzone.com/sunday-proptech-oyo-hotel-spinoff-explained"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE1DBV01024' where slug = 'sunday-proptech';
update public.companies set about = 'Metropolitan Stock Exchange of India (MSE, formerly MCX-SX) is a SEBI-recognised stock exchange. After years of near-zero activity, it restarted live equity trading in January 2026.', business_model = 'Earns transaction fees, listing fees and data income from trading in equities, derivatives, currency and debt. It must win volumes from NSE and BSE, so it uses incentive schemes and market makers.', founded = '2008', headquarters = 'Mumbai, Maharashtra', website = 'mseindia.com', key_metrics = '[{"label":"Fresh capital","value":"₹1,200 Cr+","note":"raised for the revival"},{"label":"Equity relaunch","value":"27 Jan 2026"},{"label":"Lot size","value":"10,000 shares"},{"label":"Face value","value":"₹1"}]'::jsonb, strengths = array['Holds a full exchange licence, which is very hard to get in India.', 'Well-funded revival with a new trading engine and new brand.', 'Any meaningful market share would be a big change from today.']::text[], risks = array['NSE and BSE dominate; volumes on MSE are still tiny.', 'No meaningful profit, and capital raises dilute existing holders.', 'Its unlisted price fell more than 50% in 2026.']::text[], profile_sources = '[{"name":"Business Standard: equity relaunch","url":"https://www.business-standard.com/markets/capital-market-news/mse-launches-trading-in-equity-cash-segment-126012700494_1.html"},{"name":"MSE press release: new brand","url":"https://www.msei.in/SX-Content/Press-Release/2026/April/PR-ENGLISH-06-APR-2026-MSE-REINFORCES-IDENTITY-WITH-NEW-BRAND-EXPRESSION-AND-DIGITAL-TRANSFORMATION-MSE-REINFORCES-IDENTITY-WITH-NEW-BRAND-EXPRESSION-AND-DIGITAL-TRANSFORMATION.pdf"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'metropolitan-stock-exchange';
delete from public.company_people where company_id = (select id from public.companies where slug = 'metropolitan-stock-exchange');
insert into public.company_people (company_id, name, role, sort) select id, 'Latika S. Kundu', 'MD & CEO', 0 from public.companies where slug = 'metropolitan-stock-exchange';
update public.companies set about = 'NeRL was set up by NCDEX in 2017 as India''s commodity repository. It issues and records electronic negotiable warehouse receipts (eNWRs) for farm commodities, which farmers and traders can pledge for loans.', business_model = 'Earns fees for creating, transferring and pledging electronic warehouse receipts, and from services to banks that lend against them.', founded = '2017', headquarters = 'Mumbai, Maharashtra', website = 'nerlindia.com', key_metrics = '[{"label":"Revenue FY25","value":"~₹9.7 Cr","note":"operating, +13% YoY"},{"label":"Net loss FY25","value":"₹4.1 Cr","note":"narrowed from ₹5.1 Cr"},{"label":"EPS FY25","value":"−₹0.49"},{"label":"Shares","value":"8.1 Cr","note":"face value ₹10"}]'::jsonb, strengths = array['A regulated near-monopoly in a niche that the government wants to grow (agri credit).', 'No debt.']::text[], risks = array['Small revenue and still loss-making.', 'In FY25 NCDEX sold a 16.22% stake at about ₹20.5 a share, well below today''s unlisted quotes.', 'Valuation is roughly 10× book value.']::text[], profile_sources = '[{"name":"Planify: FY25 results","url":"https://www.planify.in/planify-feed/nerl-narrows-fy25-losses-as-revenue-grows-10-yoy/"},{"name":"UnlistedZone: NCDEX stake sale","url":"https://unlistedzone.com/ncdex-fy25-results-exceptional-gains-mask-core-business-weakness"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE878X01013' where slug = 'national-e-repository-nerl';
update public.companies set about = 'Motilal Oswal Home Finance is a wholly owned housing-finance subsidiary of Motilal Oswal Financial Services. It gives affordable home loans, mostly to first-time buyers in smaller towns.', business_model = 'Earns the gap between its loan interest and its cost of borrowing on a retail home-loan book.', founded = '2013', headquarters = 'Mumbai, Maharashtra', website = 'motilaloswalhf.com', key_metrics = '[{"label":"Loan book FY26","value":"~₹6,100 Cr","note":"+~25% YoY"},{"label":"Gross NPA","value":"0.9%","note":"FY26"},{"label":"Profit Q1 FY27","value":"₹32.5 Cr","note":"+35.9% YoY"},{"label":"Credit rating","value":"AA+","note":"upgraded in FY26"},{"label":"P/E (approx.)","value":"~56×","note":"at ~₹11.8"}]'::jsonb, strengths = array['Strong parent group with a well-known brand.', 'Asset quality has improved a lot since the 2018–19 clean-up.', 'A rating upgrade lowers its borrowing cost.']::text[], risks = array['The valuation is rich relative to profit.', 'The loan book is concentrated in a few states.', 'A competitive affordable-housing market.']::text[], profile_sources = '[{"name":"IPO Central: FY26 results","url":"https://ipocentral.in/motilal-oswal-home-finance-q4-fy26-results/"},{"name":"JM Financial: Q1 FY27","url":"https://www.jmfinancialservices.in/market-news-and-insights/1715952"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE658R01011' where slug = 'motilal-oswal-home-finance';
update public.companies set about = 'ICL Fincorp is a Kerala-based NBFC focused mainly on gold loans, with business and other secured loans. It raises money through public NCD issues.', business_model = 'Lends against gold and other collateral and earns the interest spread over its borrowing cost.', founded = null, headquarters = 'Kerala', website = 'iclfincorp.com', key_metrics = '[{"label":"Loan book FY26","value":"~₹960–973 Cr","note":"+46–48% YoY"},{"label":"Gross Stage 3","value":"0.56%","note":"FY26"},{"label":"Q4 FY26 profit","value":"+135%","note":"YoY"},{"label":"Q4 FY26 revenue","value":"₹74.3 Cr","note":"+36.8% YoY"}]'::jsonb, strengths = array['Gold loans are booming across India, which helps volumes.', 'Low bad loans for an NBFC of its size.']::text[], risks = array['Small relative to Muthoot and Manappuram.', 'Profits are sensitive to gold prices and RBI rules on gold lending.', 'Depends on raising money through NCDs.']::text[], profile_sources = '[{"name":"Planify: FY26 review","url":"https://www.planify.in/article/icl-fincorp-fy26-performance-review/"},{"name":"JM Financial: Q4 FY26","url":"https://www.jmfinancialservices.in/market-news-and-insights/1705319"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'icl-fincorp';
update public.companies set about = 'Ticker Limited (formerly TickerPlant) is a Mumbai financial-data company that is majority-owned by 63 moons technologies. In March 2024 it moved its operating data business into a subsidiary, Ticker Data Ltd.', business_model = 'Through subsidiaries, sells market data feeds, news and analytics to brokers, institutions and investors.', founded = '2005', headquarters = 'Mumbai, Maharashtra', website = null, key_metrics = '[{"label":"Promoter (63 moons)","value":"67.5%"},{"label":"Standalone sales FY25","value":"~₹0.7 Cr","note":"after the business transfer"},{"label":"Implied market cap","value":"~₹5,000 Cr","note":"at ~₹28"},{"label":"Face value","value":"₹1"}]'::jsonb, strengths = array['Backed by 63 moons, which has been buying more shares.']::text[], risks = array['Very high valuation compared with actual revenue.', 'Standalone revenue is now tiny because the business sits in a subsidiary.', 'Thin trading, so exiting can be hard.']::text[], profile_sources = '[{"name":"UnlistedZone: 63 moons stake increase","url":"https://unlistedzone.com/63-moons-ticker-limited-stake-increase-in-ticker"},{"name":"UnlistedZone: annual report analysis","url":"https://unlistedzone.com/ticker-limited-annual-report-analysis"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE0JS401010', indicative_price = 27.75, min_lot = 1000 where slug = 'ticker-limited';
update public.companies set about = 'India Gold Metaverse (IGM) builds technology for India''s gold and jewellery trade. This includes the IBJA-IGM gold benchmark price, GoldSense purity-testing centres, RamMudra gold coins and IGM Academy courses.', business_model = 'Plans to earn from gold-related technology services, testing, products and training. It is at an early stage.', founded = '2023', headquarters = null, website = null, key_metrics = '[{"label":"Implied market cap","value":"~₹2,600 Cr","note":"at ~₹25.5"},{"label":"Shares allotted May 2026","value":"9.57 Cr"},{"label":"Face value","value":"₹1"}]'::jsonb, strengths = array['India is one of the world''s largest gold markets, and trade bodies (IBJA, GJC) are involved.']::text[], risks = array['A very young company priced at a large valuation for a business plan.', 'Reported funding headlines and the filed allotment numbers differ.', 'Little public financial history.']::text[], profile_sources = '[{"name":"Planify: funding vs filings","url":"https://www.planify.in/article/india-gold-metaverse-the-300-cr-headline-vs-the-200-cr-paper-trail-and-why-the-price-gap-matters-more-than-the-round-size/"},{"name":"IPO Guru: profile","url":"https://www.ipoguru.in/pre-ipo-shares/india-gold-metaverse"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE0TC001022', indicative_price = 25.5 where slug = 'india-gold-metaverse';
delete from public.company_people where company_id = (select id from public.companies where slug = 'india-gold-metaverse');
insert into public.company_people (company_id, name, role, sort) select id, 'Jignesh Shah', 'Mentor & coach (as stated by the company)', 0 from public.companies where slug = 'india-gold-metaverse';
update public.companies set about = 'HPX is India''s third power exchange and started trading in July 2022. Its promoters include BSE, PTC India and ICICI Bank. It competes with IEX and PXIL.', business_model = 'Earns a fee on every unit of electricity traded on its day-ahead, real-time and term-ahead markets.', founded = '2022 (trading start)', headquarters = 'Mumbai, Maharashtra', website = 'hpxindia.com', key_metrics = '[{"label":"Total income Q3 FY26","value":"₹8.6 Cr","note":"vs ₹8.2 Cr"},{"label":"PTC India stake","value":"~22.6%"},{"label":"Exchange market FY26","value":"168.6 BU","note":"all three exchanges"},{"label":"IEX volume FY26","value":"141 BU","note":"the market leader"}]'::jsonb, strengths = array['Power-exchange volumes are growing quickly in India.', 'Strong institutional promoters.']::text[], risks = array['IEX handles the large majority of volume; HPX''s share is small.', 'Shareholding must comply with CERC rules, and a compliance petition was heard in 2026.', 'Revenue is still small.']::text[], profile_sources = '[{"name":"Planify: Q3 FY26 update","url":"https://www.planify.in/article/hindustan-power-exchange-limited-q3-fy25-update/"},{"name":"CEA: FY26 market report","url":"https://cea.nic.in/api/dashboardReports/view-pdf/hi/cdfceb38-7a46-41be-8237-45f540bb1308"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'hindustan-power-exchange';
delete from public.company_people where company_id = (select id from public.companies where slug = 'hindustan-power-exchange');
insert into public.company_people (company_id, name, role, sort) select id, 'Harish Saran', 'Managing Director', 0 from public.companies where slug = 'hindustan-power-exchange';
update public.companies set about = 'Apollo Green Energy (originally Apollo International, set up in 1994) builds solar and other renewable projects on an EPC basis. It is moving into battery storage, green hydrogen and EV infrastructure.', business_model = 'Earns contract revenue for designing and building renewable-energy projects, and is adding its own power assets.', founded = '1994', headquarters = 'Gurugram, Haryana', website = null, key_metrics = '[{"label":"Revenue FY25","value":"₹726 Cr"},{"label":"Net profit FY25","value":"₹44.4 Cr","note":"up from ₹29.6 Cr"},{"label":"Order book","value":"₹3,000 Cr+","note":"as stated in 2025"},{"label":"Price from peak","value":"about −80%","note":"₹510 high"}]'::jsonb, strengths = array['Profitable EPC player with a large order book.', 'Paid a 15% dividend for FY25.']::text[], risks = array['News reports flagged payment delays and a credit-rating downgrade of its debt facilities.', 'The unlisted price has fallen about 80% from its high.', 'EPC margins are thin and depend on working capital.']::text[], profile_sources = '[{"name":"Business Standard: FY25 results","url":"https://www.business-standard.com/companies/news/apollo-green-energy-posts-44-36-cr-profit-recommends-15-dividend-125060501031_1.html"},{"name":"Precize: rating downgrade report","url":"https://www.precize.in/unlistedsharesnews/ipo-bound-apollo-green-energy-faces-payment-delays-credit-ratings-downgrade-debt-facilities"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'apollo-green-energy';
delete from public.company_people where company_id = (select id from public.companies where slug = 'apollo-green-energy');
insert into public.company_people (company_id, name, role, sort) select id, 'Raaja Kanwar', 'Chairman & Managing Director', 0 from public.companies where slug = 'apollo-green-energy';
update public.companies set about = 'Onix Renewable is a Gujarat-based company that builds solar, wind and hybrid projects and is adding manufacturing. It is a promoter of the listed company Onix Solar Energy.', business_model = 'Earns from EPC contracts for renewable projects, plus manufacturing and project development.', founded = null, headquarters = null, website = null, key_metrics = '[{"label":"Revenue FY25","value":"~₹1,001 Cr","note":"about 2.9× FY24"},{"label":"Net profit FY25","value":"₹115–153 Cr","note":"sources differ"},{"label":"Rights issue","value":"~₹557 Cr","note":"2025-26"},{"label":"Onix Solar shares pledged","value":"24.87%","note":"Oct 2026"}]'::jsonb, strengths = array['Very fast revenue growth on the back of solar EPC orders.']::text[], risks = array['The unlisted price crashed more than 90% from earlier highs.', 'Pledging of shares in its listed arm went up in October 2026.', 'Revenue at listed Onix Solar fell sharply in Q2 FY27.', 'Reported profit figures differ between sources.']::text[], profile_sources = '[{"name":"Tribune: FY25 results","url":"https://www.tribuneindia.com/news/business/onix-renewable-limited-announces-strong-financial-performance-for-fy-2024-25/amp"},{"name":"UnlistedZone: rights issue","url":"https://unlistedzone.com/onix-renewable-limited-rights-issue-2025-26-everything-you-need-to-know"},{"name":"Screener: Onix Solar filings","url":"https://www.screener.in/company/ONIXSOLAR/consolidated/"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'onix-renewable';
delete from public.company_people where company_id = (select id from public.companies where slug = 'onix-renewable');
insert into public.company_people (company_id, name, role, sort) select id, 'Divyesh Savaliya', 'Chairman & Managing Director', 0 from public.companies where slug = 'onix-renewable';
update public.companies set about = 'Matrix Gas & Renewables is an Ahmedabad company that sources and sells natural gas and LNG, with green-hydrogen pilots. Since February 2026 it has been under a corporate insolvency resolution process (CIRP).', business_model = 'Bought and sold natural gas to industrial customers. The company is now run by an insolvency professional while lenders look for a resolution plan.', founded = null, headquarters = 'Ahmedabad, Gujarat', website = 'matrixgas.in', key_metrics = '[{"label":"CIRP started","value":"11 Feb 2026","note":"on ICICI Bank''s application"},{"label":"Claims admitted","value":"~₹212 Cr","note":"list dated 15 Jul 2026"},{"label":"Price from peak","value":"−99%","note":"per dealer charts"}]'::jsonb, strengths = array[]::text[], risks = array['Under insolvency: in most resolutions, equity shareholders recover little or nothing.', 'Resolution applicants were invited again (Form G re-issued).', 'Shares are very hard to sell, and any quote may not be achievable.']::text[], profile_sources = '[{"name":"IBBI: CIRP record","url":"https://ibbi.gov.in/claims/inner-process/U74999GJ2018PLC101075"},{"name":"IBBI: Form G","url":"https://ibbi.gov.in//uploads/resolution_plan/f2c568f1b7205cafb58b181e3e8a3f61.pdf"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE0PO201010', ipo_status = 'Under insolvency (CIRP)' where slug = 'matrix-gas-renewables';
delete from public.company_people where company_id = (select id from public.companies where slug = 'matrix-gas-renewables');
insert into public.company_people (company_id, name, role, sort) select id, 'Navneet Kumar Gupta (Minerva Resolutions LLP)', 'Insolvency professional', 0 from public.companies where slug = 'matrix-gas-renewables';
update public.companies set about = 'GFCL EV Products is a 96.89% subsidiary of Gujarat Fluorochemicals (INOXGFL group). It is building an integrated battery-materials business in India: electrolyte salts and solutions, binders and LFP cathode material.', business_model = 'Will sell battery chemicals to cell makers in India and abroad. Customer approvals take 12–24 months per product, so revenue ramps slowly.', founded = null, headquarters = null, website = null, key_metrics = '[{"label":"Revenue FY26","value":"₹33.2 Cr","note":"up from ₹9.4 Cr"},{"label":"Net loss FY26","value":"₹104 Cr","note":"up from ₹27 Cr"},{"label":"Capital raised","value":"₹2,246 Cr+"},{"label":"Parent stake","value":"96.89%"}]'::jsonb, strengths = array['Backward-integrated into fluorine chemistry through its parent, which is rare outside China.', 'A ''China-plus-one'' opportunity in battery materials.']::text[], risks = array['Losses are growing during the build-out.', 'Slow customer qualification can delay revenue.', 'Very little free float, because the parent owns almost everything.']::text[], profile_sources = '[{"name":"Planify: FY26 results","url":"https://www.planify.in/article/gfcl-ev-fy26-results-deep-capex-drives-a-98-crore-loss-on-33-crore-revenue/"},{"name":"UnlistedZone: FY26 story","url":"https://unlistedzone.com/gfcl-ev-products-fy2026-results"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = 'gfcl-ev-products';
update public.companies set about = 'Polymatech Electronics, set up in 2007, describes itself as India''s first opto-semiconductor chip maker. It designs and packages LED and other opto chips, and is expanding into power electronics and PCBs in several countries.', business_model = 'Makes and sells opto-semiconductor chips and related electronics to manufacturers in India and abroad.', founded = '2007', headquarters = 'Chennai, Tamil Nadu', website = null, key_metrics = '[{"label":"Revenue FY25","value":"₹1,903 Cr","note":"up from ₹649 Cr"},{"label":"Net profit FY25","value":"~₹375 Cr"},{"label":"Revenue FY22","value":"₹45 Cr","note":"for comparison"}]'::jsonb, strengths = array['Fits India''s semiconductor push.', 'Reports high profitability.']::text[], risks = array['Revenue grew from ₹45 Cr to ₹1,903 Cr in three years; check the audited accounts carefully.', 'Listing plans (India or US) are not confirmed.']::text[], profile_sources = '[{"name":"RR Finance: one-pager","url":"https://www.rrfinance.com/Unlisted-Shares/One_Pager/INE0OLN01029.pdf"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE0OLN01029' where slug = 'polymatech-electronics';
update public.companies set about = '63SATS Cybertech is the cybersecurity subsidiary of 63 moons technologies, set up in 2023. It sells AI-led security products to businesses, government and consumers (the CYBX platform).', business_model = 'Earns from security software, managed security operations (SOC) and threat-intelligence contracts.', founded = '2023', headquarters = 'Mumbai, Maharashtra', website = '63sats.com', key_metrics = '[{"label":"Revenue FY26","value":"₹87 Cr","note":"24× FY25"},{"label":"EBITDA FY26","value":"−₹4 Cr"},{"label":"Q1 FY27 order book","value":"₹288 Cr"},{"label":"FY27 target","value":"₹350 Cr revenue"},{"label":"Series B (Feb 2026)","value":"₹245 Cr","note":"at ₹1,161 Cr valuation"}]'::jsonb, strengths = array['Rapid growth and a large order book.', 'The chairman is a former National Cyber Security Coordinator.']::text[], risks = array['Still EBITDA-negative.', 'FY27 targets are management guidance, not results.', 'Very competitive security market.']::text[], profile_sources = '[{"name":"ScanX: FY26 update","url":"https://scanx.trade/stock-market-news/companies/63-moons-technologies-subsidiary-63sats-reports-24x-revenue-growth-to-87-crores-in-fy26/37819376"},{"name":"Whalesbook: funding & targets","url":"https://www.whalesbook.com/corporate-news/English/tech/63-Moons-63SATS-Sees-24x-Revenue-Jump-to-indian-rupee87-Cr-on-IP-Led-Strategy/69dfb63f498f7e9bcb022e7d"}]'::jsonb, profile_updated_at = '2026-11-29' where slug = '63sats-cybertech';
delete from public.company_people where company_id = (select id from public.companies where slug = '63sats-cybertech');
insert into public.company_people (company_id, name, role, sort) select id, 'Lt Gen M. U. Nair (Retd.)', 'Chairman', 0 from public.companies where slug = '63sats-cybertech';
insert into public.company_people (company_id, name, role, sort) select id, 'Neehar Pathare', 'MD, CEO & CIO', 1 from public.companies where slug = '63sats-cybertech';
update public.companies set about = 'Garuda Aerospace is a Chennai drone maker for agriculture, defence, surveillance and logistics. It also offers drone services and pilot training. MS Dhoni is an investor.', business_model = 'Sells drones and earns from drone-as-a-service contracts and training.', founded = '2015', headquarters = 'Chennai, Tamil Nadu', website = 'garudaaerospace.com', key_metrics = '[{"label":"Revenue FY26","value":"₹206 Cr","note":"+66.8% YoY"},{"label":"Net profit FY26","value":"₹25.9 Cr","note":"+41% YoY"},{"label":"Stock split","value":"₹10 → ₹2","note":"face value"},{"label":"IPO size (planned)","value":"~₹1,000 Cr","note":"incl. OFS"}]'::jsonb, strengths = array['Profitable and growing.', 'SEBI has cleared the IPO.', 'Defence and agri demand for drones is rising.']::text[], risks = array['Check whether a price quote is from before or after the 1:5 split.', 'Lumpy government orders.', 'The IPO price may differ from unlisted quotes.']::text[], profile_sources = '[{"name":"Inc42: SEBI nod","url":"https://inc42.com/buzz/dronetech-startup-garuda-aerospace-gets-sebi-nod-for-₹750-cr-ipo/"},{"name":"Inc42: FY26 results","url":"https://inc42.com/buzz/ipo-bound-garuda-aerospaces-fy26-profit-jumps-41-to-₹25-9-cr/"},{"name":"Outlook Business: DRHP & split","url":"https://www.outlookbusiness.com/corporate/garuda-aerospace-moves-closer-to-ipo-pre-files-drhp-announces-stock-split"}]'::jsonb, profile_updated_at = '2026-11-29', ipo_status = 'SEBI approval received', valuation_text = 'IPO plan: ₹750 Cr fresh + OFS' where slug = 'garuda-aerospace';
delete from public.company_people where company_id = (select id from public.companies where slug = 'garuda-aerospace');
insert into public.company_people (company_id, name, role, sort) select id, 'Agnishwar Jayaprakash', 'Founder & CEO', 0 from public.companies where slug = 'garuda-aerospace';
insert into public.company_people (company_id, name, role, sort) select id, 'Rithika Mohan', 'Co-founder', 1 from public.companies where slug = 'garuda-aerospace';
update public.companies set about = 'Goodluck Defence & Aerospace is a subsidiary of the listed Goodluck India. It forges and machines artillery shells (including 155 mm) and other defence parts at a plant in Sikandrabad, UP, which started production in October 2025.', business_model = 'Makes empty shell bodies and defence forgings for Indian and export customers under an Arms Act licence.', founded = null, headquarters = null, website = null, key_metrics = '[{"label":"Parent stake","value":"69.08%","note":"after the ₹276 Cr raise"},{"label":"Raise price","value":"₹375 / share","note":"₹276 Cr raised"},{"label":"First export order","value":"$6 mn","note":"155 mm shells"}]'::jsonb, strengths = array['Was the sole technically qualified bidder for 155 mm shells for Munitions India (Oct 2026).', 'Already exporting.']::text[], risks = array['The board has approved, in principle, merging it into listed Goodluck India. Unlisted holders would get Goodluck India shares at a swap ratio that is not yet known.', 'Defence orders are lumpy and need approvals.']::text[], profile_sources = '[{"name":"Free Press Journal: sole qualified bidder","url":"https://www.freepressjournal.in/business/goodluck-india-subsidiary-sole-qualified-bidder-for-155mm-artillery-shells"},{"name":"Zerodha: merger & allotment","url":"https://zerodha.com/markets/stocks/BSE/GOODLUCK/"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE0S7401019', ipo_status = 'Merger into Goodluck India proposed' where slug = 'goodluck-defence-aerospace';
delete from public.company_people where company_id = (select id from public.companies where slug = 'goodluck-defence-aerospace');
insert into public.company_people (company_id, name, role, sort) select id, 'Mahesh Chandra Garg', 'Chairman, Goodluck India', 0 from public.companies where slug = 'goodluck-defence-aerospace';
update public.companies set about = 'Krasny Defence Technologies, active since 1995 and run by retired naval officers, maintains and refits Russian-origin equipment on Indian Navy and Coast Guard ships. It was the first private company to refit Coast Guard ships.', business_model = 'Earns from refit, repair, spares and lifecycle-support contracts, and from joint ventures with Paras Defence, Vimal Fire and Keltron.', founded = '1995', headquarters = 'Navi Mumbai, Maharashtra', website = null, key_metrics = '[{"label":"Revenue FY25","value":"₹107 Cr","note":"up from ₹45.5 Cr"},{"label":"Net profit FY25","value":"₹27 Cr","note":"about 3× FY24"},{"label":"Implied market cap","value":"~₹1,314 Cr","note":"at ₹112"},{"label":"P/E (approx.)","value":"~49×"}]'::jsonb, strengths = array['Niche expertise that is hard to replace.', 'Revenue and profit jumped in FY25.']::text[], risks = array['Depends on the Navy''s Russian-origin fleet and on its budgets.', 'The valuation is about 49 times last year''s profit.']::text[], profile_sources = '[{"name":"UnlistedZone: business & valuation","url":"https://unlistedzone.com/krasny-defence-technologies-business-model-valuation"},{"name":"Company website","url":"https://krasnydefencetechnologies.com/"}]'::jsonb, profile_updated_at = '2026-11-29', indicative_price = 112, min_lot = 1000 where slug = 'krasny-defence';
delete from public.company_people where company_id = (select id from public.companies where slug = 'krasny-defence');
insert into public.company_people (company_id, name, role, sort) select id, 'Cdr. (Dr.) V. G. Jayaprakasan, IN (Retd.)', 'Chairman & Managing Director', 0 from public.companies where slug = 'krasny-defence';
update public.companies set about = 'Gamma Rotors, a Noida drone maker founded in 2018, supplies surveillance and logistics drones and remote-controlled weapon systems to the Army, paramilitary and state police forces.', business_model = 'Sells drones and weapon systems, and earns from maintenance and training.', founded = '2018', headquarters = 'Noida, Uttar Pradesh', website = null, key_metrics = '[{"label":"Drones sold","value":"500+","note":"company claim"},{"label":"Implied market cap","value":"~₹165 Cr","note":"at ~₹128"},{"label":"Shares","value":"1.29 Cr","note":"face value ₹2"}]'::jsonb, strengths = array['Stayed profitable in FY25 when many drone peers made losses.', 'Launched the Nighthawk drone, which is built to keep flying when GPS or radio is jammed (Nov 2026).']::text[], risks = array['Small company that depends on government orders.', 'Little public financial data.']::text[], profile_sources = '[{"name":"TimesTech: Nighthawk launch","url":"https://timestech.in/?p=413969"},{"name":"UnlistedZone: research note","url":"https://unlistedzone.com/research-report/gamma-rotors"}]'::jsonb, profile_updated_at = '2026-11-29', isin = 'INE1VD201014' where slug = 'gamma-rotors';
delete from public.company_people where company_id = (select id from public.companies where slug = 'gamma-rotors');
insert into public.company_people (company_id, name, role, sort) select id, 'Arpan Ghosh', 'Founder', 0 from public.companies where slug = 'gamma-rotors';

-- Alerts
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'matrix-gas-renewables'), 'regulatory', 'critical', 'Company admitted to insolvency (CIRP)', 'A corporate insolvency resolution process started on 11 Feb 2026 on ICICI Bank''s application, and an interim resolution professional now runs the company. Equity holders usually recover little in such cases.', '2026-02-11', 'IBBI', 'https://ibbi.gov.in/claims/inner-process/U74999GJ2018PLC101075', 'matrix-gas-renewables|2026-02-11|Company admitted to insolvency (CIRP)') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'matrix-gas-renewables'), 'regulatory', 'critical', 'About ₹212 Cr of creditor claims admitted', 'The updated list of creditors shows about ₹212 Cr of admitted claims from financial and operational creditors. Resolution applicants were invited again.', '2026-07-15', 'IBBI', 'https://ibbi.gov.in/uploads/claims/generate/CLAIMS1784117609_26033.pdf', 'matrix-gas-renewables|2026-07-15|About ₹212 Cr of creditor claims admitted') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'goodluck-defence-aerospace'), 'corporate_action', 'critical', 'Merger into listed Goodluck India approved in principle', 'Goodluck India''s board plans to merge Goodluck Defence & Aerospace (and Goodluck Green Energy) into the listed parent. If approved, unlisted holders would receive Goodluck India shares at a swap ratio that has not been announced.', '2026-10-31', 'Goodluck India (NSE filing)', 'https://nsearchives.nseindia.com/corporate/GOODLUCK_04112026160342_GoodluckIndia_Transcript_Oct31_2026.pdf', 'goodluck-defence-aerospace|2026-10-31|Merger into listed Goodluck India approved in principle') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'zepto'), 'regulatory', 'warning', 'ED summons to founders disclosed in IPO papers', 'The updated DRHP discloses Enforcement Directorate summons dated 8 Apr 2026 to both co-founders under FEMA, listed as a risk factor.', '2026-06-09', 'Business Today', 'https://www.businesstoday.in/markets/ipo-corner/story/zepto-files-udrhp-for-ipo-ed-summons-to-promoters-disclosed-key-details-you-should-know-535685-2026-06-09', 'zepto|2026-06-09|ED summons to founders disclosed in IPO papers') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values (null, 'market', 'warning', 'Unlisted market volumes drop sharply', 'Trading volumes in unlisted shares fell as investors turned cautious. MSE and Matrix Gas each lost more than 50%, and Apollo Green Energy fell about 44%.', '2026-07-03', 'Moneycontrol (via CB Insights)', 'https://www.cbinsights.com/company/metropolitan-stock-exchange', 'market|2026-07-03|Unlisted market volumes drop sharply') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'metropolitan-stock-exchange'), 'price', 'warning', 'Unlisted price down more than 50%', 'Despite the relaunch, MSE''s unlisted price fell by more than half as market sentiment cooled.', '2026-07-03', 'Moneycontrol (via CB Insights)', 'https://www.cbinsights.com/company/metropolitan-stock-exchange', 'metropolitan-stock-exchange|2026-07-03|Unlisted price down more than 50%') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'apollo-green-energy'), 'price', 'warning', 'Price about 80% below its high', 'Dealer charts show the unlisted price near ₹80 at the end of July against a high of ₹510. Reports also flagged payment delays and a credit-rating downgrade.', '2026-07-31', 'Planify', 'https://www.planify.in/research-report/apollo-green-energy-limited/', 'apollo-green-energy|2026-07-31|Price about 80% below its high') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'onix-renewable'), 'corporate_action', 'warning', 'More Onix Solar shares pledged', 'Onix Renewable pledged 3.75 lakh shares of listed Onix Solar Energy, which took encumbrance to 24.87%.', '2026-10-13', 'Screener (BSE filings)', 'https://www.screener.in/company/ONIXSOLAR/consolidated/', 'onix-renewable|2026-10-13|More Onix Solar shares pledged') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'gfcl-ev-products'), 'results', 'warning', 'FY26: revenue ₹33 Cr, loss widens to ₹104 Cr', 'Revenue more than tripled, but losses grew during the plant build-out and customer qualification phase.', '2026-06-09', 'Planify', 'https://www.planify.in/planify-feed/gfcl-ev-fy26-results-deep-capex-drives-a-98-crore-loss-on-33-crore-revenue/', 'gfcl-ev-products|2026-06-09|FY26: revenue ₹33 Cr, loss widens to ₹104 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'garuda-aerospace'), 'ipo', 'positive', 'SEBI clears the IPO', 'SEBI issued its final observation on the ₹750 Cr fresh issue plus OFS, and listing is targeted for late 2026.', '2026-08-05', 'Inc42', 'https://inc42.com/buzz/dronetech-startup-garuda-aerospace-gets-sebi-nod-for-₹750-cr-ipo/', 'garuda-aerospace|2026-08-05|SEBI clears the IPO') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'garuda-aerospace'), 'corporate_action', 'info', 'DRHP filed and 1:5 stock split', 'Draft IPO papers were filed through the confidential route, and face value was split from ₹10 to ₹2. Check whether any quote is pre- or post-split.', '2026-04-07', 'Outlook Business', 'https://www.outlookbusiness.com/corporate/garuda-aerospace-moves-closer-to-ipo-pre-files-drhp-announces-stock-split', 'garuda-aerospace|2026-04-07|DRHP filed and 1:5 stock split') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'zepto'), 'ipo', 'info', 'Updated DRHP filed for ₹8,010 Cr fresh issue', 'SEBI''s observations came in May 2026. Early investors will also sell shares through an OFS.', '2026-06-08', 'Outlook Business', 'https://www.outlookbusiness.com/amp/story/corporate/zepto-files-updated-drhp-for-8010-cr-fresh-issue-investors-eye-partial-exit', 'zepto|2026-06-08|Updated DRHP filed for ₹8,010 Cr fresh issue') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'oravel-stays-oyo'), 'ipo', 'info', 'Updated DRHP for ₹6,650 Cr IPO', 'The IPO is an entirely fresh issue with no OFS, and most of the money goes to debt repayment.', '2026-06-30', 'Entrepreneur India', 'https://india.entrepreneur.com/business-news/oyo-files-updated-drhp-to-raise-inr-6650-cr-key-things-to-know', 'oravel-stays-oyo|2026-06-30|Updated DRHP for ₹6,650 Cr IPO') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'oravel-stays-oyo'), 'results', 'positive', 'Q1 FY27: revenue +35%, profit ₹353 Cr', 'Revenue rose to ₹2,814 Cr and profit after tax grew 17%. Gross booking value was up about 30%.', '2026-11-10', 'YourStory', 'https://yourstory.com/2026/11/oyo-parent-prisms-revenue-rises-35-to-rs-2814-cr-in-q1-fy27', 'oravel-stays-oyo|2026-11-10|Q1 FY27: revenue +35%, profit ₹353 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'oravel-stays-oyo'), 'results', 'positive', 'FY26 profit jumps 4× to ₹994 Cr', 'Revenue rose 49.7% to ₹9,358 Cr and EBITDA more than doubled.', '2026-08-27', 'YourStory', 'https://yourstory.com/2026/08/oyos-parent-firm-prism-reports-net-profit-of-rs-994-cr-for-fy26', 'oravel-stays-oyo|2026-08-27|FY26 profit jumps 4× to ₹994 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'zepto'), 'results', 'info', 'FY26: revenue doubles, loss ₹5,905 Cr', 'Revenue reached ₹22,624 Cr. The Q4 loss narrowed 9% from the previous quarter.', '2026-06-09', 'Inc42', 'https://inc42.com/buzz/zepto-fy26-loss-jumps-26-yoy-to-₹5905-cr-revenue-doubles/', 'zepto|2026-06-09|FY26: revenue doubles, loss ₹5,905 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'api-holdings-pharmeasy'), 'results', 'positive', 'FY26 loss cut 67% to ₹520 Cr', 'Revenue grew 12.7% to ₹6,619 Cr while expenses fell slightly.', '2026-10-13', 'Inc42', 'https://inc42.com/buzz/pharmeasy-parent-api-holdings-fy26-loss-declines-67-yoy-to-₹520-cr/', 'api-holdings-pharmeasy|2026-10-13|FY26 loss cut 67% to ₹520 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'api-holdings-pharmeasy'), 'corporate_action', 'positive', 'All term debt repaid (₹1,050 Cr)', 'The repayment used internal cash and the sale of a 9.9% stake in Thyrocare, which cut the group''s stake to 51.02%.', '2026-08-15', 'Planify', 'https://www.planify.in/article/pharmeasy-fy26-performance-and-ipo-update-from-heavy-losses-to-a-cleaner-balance-sheet/', 'api-holdings-pharmeasy|2026-08-15|All term debt repaid (₹1,050 Cr)') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'sunday-proptech'), 'business', 'info', '38 US hotels acquired in a year', 'The OYO asset arm has been buying hotels in the US at a fast pace.', '2026-08-23', 'UnlistedZone', 'https://unlistedzone.com/sunday-proptech-oyo-hotel-spinoff-explained', 'sunday-proptech|2026-08-23|38 US hotels acquired in a year') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'sunday-proptech'), 'corporate_action', 'info', '3:1 bonus issue (record date 17 Apr)', 'Holders got 3 extra shares for each share held. That is why per-share prices after April are about a quarter of earlier quotes.', '2026-04-17', 'UnlistedZone', 'https://unlistedzone.com/sunday-proptech-oyo-the-200-crore-fundraise-decoded-do-you-get-bonus-shares-before-or-after-private-placement', 'sunday-proptech|2026-04-17|3:1 bonus issue (record date 17 Apr)') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'sunday-proptech'), 'funding', 'info', '₹200 Cr private placement announced', 'The fundraise was announced at an EGM alongside the bonus issue, to fund hotel acquisitions.', '2026-03-14', 'UnlistedZone', 'https://unlistedzone.com/sunday-proptech-200-cr-raise', 'sunday-proptech|2026-03-14|₹200 Cr private placement announced') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'metropolitan-stock-exchange'), 'business', 'info', 'New brand and domain mseindia.com', 'MSE refreshed its brand as part of its revival plan.', '2026-04-06', 'MSE', 'https://www.msei.in/SX-Content/Press-Release/2026/April/PR-ENGLISH-06-APR-2026-MSE-REINFORCES-IDENTITY-WITH-NEW-BRAND-EXPRESSION-AND-DIGITAL-TRANSFORMATION-MSE-REINFORCES-IDENTITY-WITH-NEW-BRAND-EXPRESSION-AND-DIGITAL-TRANSFORMATION.pdf', 'metropolitan-stock-exchange|2026-04-06|New brand and domain mseindia.com') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'metropolitan-stock-exchange'), 'business', 'positive', 'Equity trading restarts', 'Live equity cash trading resumed on an upgraded trading engine, after fresh funding of more than ₹1,200 Cr.', '2026-01-27', 'Business Standard', 'https://www.business-standard.com/markets/capital-market-news/mse-launches-trading-in-equity-cash-segment-126012700494_1.html', 'metropolitan-stock-exchange|2026-01-27|Equity trading restarts') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'national-e-repository-nerl'), 'results', 'info', 'FY25: loss narrows, revenue up ~10%', 'EPS improved to −₹0.49 from −₹0.62.', '2025-08-25', 'Planify', 'https://www.planify.in/planify-feed/nerl-narrows-fy25-losses-as-revenue-grows-10-yoy/', 'national-e-repository-nerl|2025-08-25|FY25: loss narrows, revenue up ~10%') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'motilal-oswal-home-finance'), 'results', 'positive', 'Q1 FY27 profit up 36%', 'Net profit was ₹32.5 Cr against ₹23.9 Cr a year earlier.', '2026-08-03', 'JM Financial (Capital Market)', 'https://www.jmfinancialservices.in/market-news-and-insights/1715952', 'motilal-oswal-home-finance|2026-08-03|Q1 FY27 profit up 36%') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'motilal-oswal-home-finance'), 'results', 'positive', 'FY26: loan book +25%, GNPA 0.9%', 'The loan book grew to about ₹6,100 Cr with stable asset quality.', '2026-04-28', 'IPO Central', 'https://ipocentral.in/motilal-oswal-home-finance-q4-fy26-results/', 'motilal-oswal-home-finance|2026-04-28|FY26: loan book +25%, GNPA 0.9%') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'motilal-oswal-home-finance'), 'regulatory', 'positive', 'Credit rating upgraded to AA+', 'The upgrade came with its Q3 FY26 results.', '2026-01-28', 'IPO Central', 'https://ipocentral.in/motilal-oswal-home-finance-q3-fy26-results/?rand=4674', 'motilal-oswal-home-finance|2026-01-28|Credit rating upgraded to AA+') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'icl-fincorp'), 'results', 'positive', 'Q4 FY26 profit up 135%', 'Revenue rose 36.8% to ₹74.3 Cr, and the loan book grew about 46% in FY26.', '2026-06-12', 'JM Financial (Capital Market)', 'https://www.jmfinancialservices.in/market-news-and-insights/1705319', 'icl-fincorp|2026-06-12|Q4 FY26 profit up 135%') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'ticker-limited'), 'corporate_action', 'info', '63 moons buys 0.45% more', 'The promoter bought 79.58 lakh shares for ₹21.49 Cr, about ₹27 a share.', '2026-07-13', 'UnlistedZone', 'https://unlistedzone.com/63-moons-ticker-limited-stake-increase-in-ticker', 'ticker-limited|2026-07-13|63 moons buys 0.45% more') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'india-gold-metaverse'), 'funding', 'info', '9.57 Cr new shares allotted', 'Filed allotment numbers are smaller than the ₹300 Cr funding headline. Check the filings rather than the headlines.', '2026-05-02', 'Planify', 'https://www.planify.in/article/india-gold-metaverse-the-300-cr-headline-vs-the-200-cr-paper-trail-and-why-the-price-gap-matters-more-than-the-round-size/', 'india-gold-metaverse|2026-05-02|9.57 Cr new shares allotted') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'hindustan-power-exchange'), 'regulatory', 'info', 'CERC hears shareholding-compliance petition', 'HPX has sought time to meet CERC''s shareholding rules for power exchanges.', '2026-03-03', 'CERC', 'https://cercind.gov.in/2026/ROP/910-MP-2025_030326.pdf', 'hindustan-power-exchange|2026-03-03|CERC hears shareholding-compliance petition') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'hindustan-power-exchange'), 'results', 'info', 'Q3 FY26 income steady at ₹8.6 Cr', 'Total income was ₹8.64 Cr against ₹8.22 Cr a year earlier, according to PTC India''s earnings call.', '2026-03-30', 'Planify', 'https://www.planify.in/planify-feed/hindustan-power-exchange-limited-q3-fy25-update/', 'hindustan-power-exchange|2026-03-30|Q3 FY26 income steady at ₹8.6 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'onix-renewable'), 'funding', 'info', 'Rights issue of about ₹557 Cr', 'New shares were offered to existing shareholders in proportion to their holdings.', '2026-03-25', 'UnlistedZone', 'https://unlistedzone.com/onix-renewable-limited-rights-issue-2025-26-everything-you-need-to-know', 'onix-renewable|2026-03-25|Rights issue of about ₹557 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = '63sats-cybertech'), 'business', 'positive', 'Q1 FY27 order book ₹288 Cr', 'That is about 3.3× its entire FY26 revenue, and ₹100 Cr has already been billed.', '2026-08-12', 'Sahi', 'https://www.sahi.com/news/63-moons-technologies-reports-q1-fy27-standalone-financial-results-1890-PE1_COR', '63sats-cybertech|2026-08-12|Q1 FY27 order book ₹288 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = '63sats-cybertech'), 'results', 'positive', 'FY26 revenue up 24× to ₹87 Cr', 'EBITDA was −₹4 Cr. Management targets ₹350 Cr revenue in FY27.', '2026-04-15', 'ScanX', 'https://scanx.trade/stock-market-news/companies/63-moons-technologies-subsidiary-63sats-reports-24x-revenue-growth-to-87-crores-in-fy26/37819376', '63sats-cybertech|2026-04-15|FY26 revenue up 24× to ₹87 Cr') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = '63sats-cybertech'), 'funding', 'info', '₹245 Cr Series B', 'The round valued the company at about ₹1,161 Cr.', '2026-02-20', 'Whalesbook', 'https://www.whalesbook.com/corporate-news/English/tech/63-Moons-63SATS-Sees-24x-Revenue-Jump-to-indian-rupee87-Cr-on-IP-Led-Strategy/69dfb63f498f7e9bcb022e7d', '63sats-cybertech|2026-02-20|₹245 Cr Series B') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'goodluck-defence-aerospace'), 'business', 'positive', 'Sole qualified bidder for 155 mm shells', 'It was selected as the only technically qualified bidder to supply 155 mm HE M1A4 shells to Munitions India.', '2026-10-12', 'Free Press Journal', 'https://www.freepressjournal.in/business/goodluck-india-subsidiary-sole-qualified-bidder-for-155mm-artillery-shells', 'goodluck-defence-aerospace|2026-10-12|Sole qualified bidder for 155 mm shells') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'goodluck-defence-aerospace'), 'business', 'info', 'Commercial production starts', 'The Sikandrabad, UP defence plant began commercial production.', '2025-10-08', 'Angel One', 'https://www.angelone.in/news/market-updates/goodluck-india-subsidiary-goodluck-defence-and-aerospace-begins-commercial-production-at-sikandrabad-plant', 'goodluck-defence-aerospace|2025-10-08|Commercial production starts') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'krasny-defence'), 'business', 'info', 'Investor presentation released', 'FY25 revenue was ₹107 Cr and profit ₹27 Cr, about 3× the year before.', '2026-07-01', 'UnlistedZone', 'https://www.unlistedzone.com/shares/krasny-defence-technologies-limited', 'krasny-defence|2026-07-01|Investor presentation released') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
insert into public.company_alerts (company_id, kind, severity, title, body, alert_date, source_name, source_url, dedupe_key) values ((select id from public.companies where slug = 'gamma-rotors'), 'business', 'positive', 'Launches jam-resistant Nighthawk drone', 'The surveillance drone is built to keep flying when GPS is jammed or radio links are cut. It was field-tested in simulated contested conditions.', '2026-11-18', 'TimesTech', 'https://timestech.in/?p=413969', 'gamma-rotors|2026-11-18|Launches jam-resistant Nighthawk drone') on conflict (dedupe_key) do update set severity = excluded.severity, title = excluded.title, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url;
