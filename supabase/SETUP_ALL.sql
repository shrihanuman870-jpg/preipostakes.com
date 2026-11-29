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
