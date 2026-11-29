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
