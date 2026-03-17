-- ================================================================
-- Job Hunt App — Supabase Schema
-- Run this in the Supabase SQL editor once after project creation
-- ================================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ─── profiles ────────────────────────────────────────────────────
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  full_name       text,
  avatar_url      text,
  email_notify    boolean not null default true,
  push_notify     boolean not null default false,
  push_subscription jsonb,                 -- stores PushSubscription JSON
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- ─── resumes ─────────────────────────────────────────────────────
create table if not exists public.resumes (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  file_name       text not null,
  parsed_text     text,
  skills          text[]  not null default '{}',
  job_titles      text[]  not null default '{}',
  experience_yrs  int,
  education       text[],
  raw_keywords    text[]  not null default '{}',
  created_at      timestamptz not null default now()
);

alter table public.resumes enable row level security;

create policy "Users manage own resumes"
  on public.resumes for all using (auth.uid() = user_id);

-- ─── jobs ────────────────────────────────────────────────────────
create table if not exists public.jobs (
  id              uuid primary key default uuid_generate_v4(),
  external_id     text not null,
  source          text not null check (source in ('adzuna', 'jsearch')),
  title           text not null,
  company         text,
  location        text,
  description     text,
  salary_min      numeric,
  salary_max      numeric,
  salary_currency text default 'INR',
  apply_url       text not null,
  posted_at       timestamptz,
  fetched_at      timestamptz not null default now(),
  unique (external_id, source)
);

-- Jobs are global (all users see the same pool) — no RLS needed
-- But we only let server-side (service_role) insert jobs

-- ─── user_jobs ───────────────────────────────────────────────────
create type job_status as enum ('new', 'saved', 'applied', 'dismissed');

create table if not exists public.user_jobs (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  job_id      uuid not null references public.jobs(id) on delete cascade,
  status      job_status not null default 'new',
  match_score int,           -- 0-100, calculated from keyword overlap
  notified    boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (user_id, job_id)
);

alter table public.user_jobs enable row level security;

create policy "Users manage own job interactions"
  on public.user_jobs for all using (auth.uid() = user_id);

-- ─── Trigger: auto-create profile on signup ───────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── Indexes ──────────────────────────────────────────────────────
create index if not exists jobs_posted_at_idx   on public.jobs(posted_at desc);
create index if not exists jobs_location_idx    on public.jobs(location);
create index if not exists user_jobs_user_idx   on public.user_jobs(user_id);
create index if not exists user_jobs_status_idx on public.user_jobs(status);
