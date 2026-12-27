-- DAR LUGHA: profiles and per-account progress
create extension if not exists pgcrypto;

create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_normalized text generated always as (lower(trim(username))) stored,
  recovery_email text,
  created_at timestamptz not null default now(),
  constraint student_profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,24}$')
);

create unique index if not exists student_profiles_username_normalized_key
  on public.student_profiles (username_normalized);

create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;
alter table public.student_progress enable row level security;

-- Explicit table privileges (RLS policies still restrict each student to their own rows).
grant select on public.student_profiles to authenticated, service_role;
grant select, insert, update on public.student_progress to authenticated;


drop policy if exists "Students can read their own profile" on public.student_profiles;
create policy "Students can read their own profile"
  on public.student_profiles for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Students can read their own progress" on public.student_progress;
create policy "Students can read their own progress"
  on public.student_progress for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Students can insert their own progress" on public.student_progress;
create policy "Students can insert their own progress"
  on public.student_progress for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Students can update their own progress" on public.student_progress;
create policy "Students can update their own progress"
  on public.student_progress for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.handle_new_student()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := coalesce(new.raw_user_meta_data ->> 'username', '');
  if requested_username !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'Invalid username';
  end if;

  insert into public.student_profiles (user_id, username)
  values (new.id, requested_username);

  insert into public.student_progress (user_id, progress)
  values (new.id, '{}'::jsonb);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_dar_lugha on auth.users;
create trigger on_auth_user_created_dar_lugha
  after insert on auth.users
  for each row execute procedure public.handle_new_student();
