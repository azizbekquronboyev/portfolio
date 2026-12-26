create extension if not exists "pgcrypto";

create type public.user_role as enum ('jobseeker', 'employer', 'admin');
create type public.job_status as enum ('draft', 'pending', 'published', 'rejected', 'closed');
create type public.application_status as enum ('new', 'viewed', 'accepted', 'rejected');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role public.user_role not null default 'jobseeker',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null,
  location text not null,
  salary text,
  status public.job_status not null default 'pending',
  source text not null default 'website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  message text,
  status public.application_status not null default 'new',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Foydalanuvchi'),
    new.phone,
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'jobseeker')
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

create policy "Profiles are readable by owner"
on public.profiles for select
using (auth.uid() = id);

create policy "Profiles can be updated by owner"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Published jobs are public"
on public.jobs for select
using (status = 'published');

create policy "Employers can create jobs"
on public.jobs for insert
to authenticated
with check (
  owner_id = auth.uid()
  and exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('employer', 'admin')
  )
);

create policy "Employers can update own jobs"
on public.jobs for update
to authenticated
using (
  owner_id = auth.uid()
  or exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

create policy "Applicants can create applications"
on public.applications for insert
to authenticated
with check (applicant_id = auth.uid());

create policy "Applicants can view own applications"
on public.applications for select
to authenticated
using (applicant_id = auth.uid());

create policy "Employers can view applications for own jobs"
on public.applications for select
to authenticated
using (
  exists (
    select 1 from public.jobs
    where public.jobs.id = applications.job_id
      and public.jobs.owner_id = auth.uid()
  )
);

create policy "Employers can update applications for own jobs"
on public.applications for update
to authenticated
using (
  exists (
    select 1 from public.jobs
    where public.jobs.id = applications.job_id
      and public.jobs.owner_id = auth.uid()
  )
);
